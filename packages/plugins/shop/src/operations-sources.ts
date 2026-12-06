import {
  npParseShopDeliverySubject,
  npParseShopRefundKey,
  npShopOperationsRecipe,
  type NpShopCheckReport,
  type NpShopCheckSettings,
  type NpShopCheckSource,
} from "@nexpress/core/agent-contract";
import { getCollectionRegistration } from "@nexpress/core/collections";
import { getDb, npPluginStorage } from "@nexpress/core/db";
import { getSiteById, requireSiteId } from "@nexpress/core/sites";
import type { NpContentItem, NpPluginContext } from "@nexpress/plugin-sdk";
import {
  and,
  asc,
  eq,
  getTableColumns,
  gt,
  inArray,
  like,
  notInArray,
  isNotNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias, type PgTable } from "drizzle-orm/pg-core";

import type { NpShopStoredFulfillment } from "./fulfillment-contract.js";
import {
  deliveryFact,
  deliveryStorageKey,
  verifiedDeliveryObservations,
  type ShopDeliverySource,
} from "./operations-delivery-check.js";
import { refundStorageKey, verifiedRefundObservations, refundFact } from "./operations-refunds.js";
import { readShopCheckDisputes } from "./operations-disputes.js";
import {
  matchesShopCheckObservation,
  type ShopCheckFact,
  type ShopCheckSources,
} from "./operations-report.js";
import { NP_SHOP_PLUGIN_ID } from "./order-draft-service.js";
import {
  npShopOrderNotificationKinds,
  type NpShopOrderNotificationStorage,
} from "./order-notification-contract.js";
import { requireShopOrderNotificationAtKey } from "./order-notification-service.js";
import {
  requireReturnInventoryReconciliationForOrder,
  requireStoredFulfillment,
  requireStoredReturnAtKey,
} from "./order-service.js";
import type { NpShopStoredReturn } from "./return-contract.js";
import {
  hasShopReturnInventoryReconciliation,
  npShopReturnInventoryReconciliationKeyPrefix,
} from "./return-inventory-reconciliation.js";
import {
  normalizeShopVariants,
  npShopCatalogLimits,
  npShopSkuPattern,
  type NpShopRuntime,
} from "./runtime.js";

// Hydrate one extra candidate to distinguish a confirmed urgent omission from an incomplete scan.
const discoveryLimit = npShopOperationsRecipe.maxTrackedItemsPerSource + 1;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
type Source = ShopCheckSources[NpShopCheckSource];

function carryKeys(report: NpShopCheckReport | null, source: NpShopCheckSource): Set<string> {
  return new Set(
    report?.items
      .filter(
        (item) => item.source === source && item.status !== "resolved" && item.status !== "retired",
      )
      .map((item) => item.key),
  );
}

// A carried subject that is absent, expired, or invalid stays unconfirmed in the composer.
function collectFacts<T>(
  rows: T[],
  carried: Set<string>,
  partial: boolean,
  project: (row: T) => ShopCheckFact[],
): Source {
  const facts = new Map<string, ShopCheckFact>();
  for (const row of rows) {
    try {
      for (const fact of project(row)) {
        if (fact.outcome === "open" || carried.has(fact.key)) facts.set(fact.key, fact);
      }
    } catch {
      partial = true;
    }
  }
  if ([...carried].some((key) => !facts.has(key))) partial = true;
  return { coverage: partial ? "partial" : "complete", facts: [...facts.values()] };
}

/** Discover the most constrained products, including options hidden by a healthy product total. */
async function inventoryCandidates(collection: string, siteId: string, carriedIds: Set<string>) {
  const registration = getCollectionRegistration(collection);
  const products = registration.table as PgTable;
  const variants = registration.childTables?.variants as PgTable | undefined;
  if (!variants) throw new Error("Shop variant inventory is unavailable.");
  const product = getTableColumns(products);
  const variant = getTableColumns(variants);
  const minimum = sql`coalesce((select min(${variant.stockQuantity}) from ${variants}
    where ${variant.parentId} = ${product.id} and ${variant.enabled} = true), ${product.stockQuantity})`;
  return getDb()
    .select({ id: sql<string>`${product.id}` })
    .from(products)
    .where(
      and(
        eq(product.siteId, siteId),
        notInArray(product.id, [...carriedIds]),
        eq(product.status, "published"),
        eq(product.visibility, "public"),
        eq(product.trackInventory, true),
        sql`${minimum} <= ${product.lowStockThreshold}`,
      ),
    )
    .orderBy(asc(minimum), asc(product.id))
    .limit(discoveryLimit + 1);
}

export function inventoryFacts(
  doc: NpContentItem,
  collection: string,
  carried: Set<string>,
): ShopCheckFact[] {
  if (!uuid.test(doc.id)) throw new Error("Invalid product identity.");
  const base = `product:${doc.id}`;
  const href = `/admin/collections/${encodeURIComponent(collection)}/${doc.id}`;
  const productLabel =
    typeof doc.sku === "string" && npShopSkuPattern.test(doc.sku) ? doc.sku : doc.id;
  const retired = (key: string, evidence: string): ShopCheckFact => ({
    key,
    label: key === base ? productLabel : `${productLabel} / ${key.slice(base.length + 1)}`,
    href,
    outcome: "retired",
    priority: "watch",
    evidence,
    nextAction: "No stock follow-up while this item is inactive.",
  });
  if (doc.status !== "published" || doc.visibility !== "public" || doc.trackInventory !== true) {
    let reason: string;
    if (
      typeof doc.status === "string" &&
      ["draft", "scheduled", "archived", "pending"].includes(doc.status)
    ) {
      reason = `Product is ${doc.status} and no longer published for sale.`;
    } else if (doc.status === "published" && doc.visibility === "private") {
      reason = "Product is private and no longer in the public catalog.";
    } else if (
      doc.status === "published" &&
      doc.visibility === "public" &&
      doc.trackInventory === false
    ) {
      reason = "Stock tracking is disabled.";
    } else {
      throw new Error("Unknown product state.");
    }
    return [...carried]
      .filter(
        (key) =>
          key === base ||
          (key.startsWith(`${base}:`) && npShopSkuPattern.test(key.slice(base.length + 1))),
      )
      .map((key) => retired(key, reason));
  }
  const threshold = doc.lowStockThreshold;
  if (
    typeof threshold !== "number" ||
    !Number.isSafeInteger(threshold) ||
    threshold < 0 ||
    threshold > npShopCatalogLimits.maximumStockQuantity
  )
    throw new Error("Invalid stock threshold.");
  const observe = (key: string, label: string, stock: unknown): ShopCheckFact => {
    if (
      typeof stock !== "number" ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > npShopCatalogLimits.maximumStockQuantity
    )
      throw new Error("Invalid stock quantity.");
    return {
      key,
      label,
      href,
      outcome: stock <= threshold ? "open" : "resolved",
      priority: stock === 0 ? "urgent" : stock <= threshold ? "attention" : "watch",
      evidence: `${stock} units on hand. Product low-stock threshold is ${threshold}.`,
      nextAction:
        stock === 0
          ? "Check replenishment for the sold-out item."
          : stock <= threshold
            ? "Review replenishment before stock runs out."
            : "Stock is above the threshold.",
    };
  };
  const variants = normalizeShopVariants(doc.variants);
  const facts = variants.map((variant) => {
    const key = `${base}:${variant.sku}`;
    return variant.enabled
      ? observe(key, `${productLabel} / ${variant.sku}`, variant.stockQuantity)
      : retired(key, "This option was disabled.");
  });
  if (!variants.some((variant) => variant.enabled))
    facts.push(observe(base, productLabel, doc.stockQuantity));
  else if (carried.has(base))
    facts.push(retired(base, "Inventory is now tracked on enabled options."));
  return facts;
}

/** Compare date-only arrivals against the store's Gregorian calendar day, including DST. */
export function inventoryCheckDay(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

async function readInventory(
  siteId: string,
  collection: string,
  ctx: Pick<NpPluginContext, "content">,
  previous: NpShopCheckReport | null,
  now: Date,
): Promise<Source> {
  const carried = carryKeys(previous, "inventory");
  const ids = new Set<string>();
  for (const key of carried) {
    const [prefix, productId] = key.split(":");
    if (prefix === "product" && productId && uuid.test(productId)) ids.add(productId);
  }
  const candidates = await inventoryCandidates(collection, siteId, ids);
  for (const row of candidates.slice(0, discoveryLimit)) ids.add(row.id);
  const rows = ids.size
    ? (
        await ctx.content.find(collection, {
          where: { id: [...ids], siteId },
          limit: ids.size,
        })
      ).docs
    : [];
  const byId = new Map(
    rows.filter((row) => row.siteId === siteId && ids.has(row.id)).map((row) => [row.id, row]),
  );
  const readable = [...ids].flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
  const result = collectFacts(
    readable,
    carried,
    candidates.length > discoveryLimit || byId.size !== ids.size,
    (row) => inventoryFacts(row, collection, carried),
  );
  const expectedDates = new Map<string, string>();
  for (const item of previous?.items ?? []) {
    if (item.replenishmentPlan && carried.has(item.key))
      expectedDates.set(item.key, item.replenishmentPlan.expectedDate);
  }
  if (!expectedDates.size) return result;
  const pending = result.facts.flatMap((fact) => {
    const expectedDate = expectedDates.get(fact.key);
    return fact.outcome === "open" && expectedDate ? [{ fact, expectedDate }] : [];
  });
  if (pending.length) {
    const site = await getSiteById(siteId);
    if (!site) throw new Error("Cannot determine store time zone.");
    const today = inventoryCheckDay(now, site.settings.timezone ?? "UTC");
    for (const { fact, expectedDate } of pending) {
      fact.nextAction =
        expectedDate < today
          ? "Follow up on the overdue replenishment plan. Confirm receipt and recheck stock."
          : "Recheck stock against the threshold after the expected arrival.";
    }
  }
  return result;
}

const storageFields = {
  key: npPluginStorage.key,
  value: npPluginStorage.value,
  expiresAt: npPluginStorage.expiresAt,
};

type StoredSource = "refunds" | "returns" | "notifications" | "fulfillments" | ShopDeliverySource;

function exactStorageKeys(source: StoredSource, carried: Set<string>) {
  const keys = new Set<string>();
  for (const key of carried) {
    if (source === "refunds") {
      const target = npParseShopRefundKey(key);
      if (target) keys.add(refundStorageKey(target));
      continue;
    }
    if (
      source === "deliveries" ||
      source === "returnDeliveries" ||
      source === "exchangeDeliveries"
    ) {
      const identity = npParseShopDeliverySubject(key);
      if (identity?.source === source) keys.add(deliveryStorageKey(identity));
      continue;
    }
    const [prefix, orderId, third] = key.split(":");
    if (!orderId || !uuid.test(orderId)) continue;
    if (source === "fulfillments" && prefix === "fulfillment" && third === undefined) keys.add(key);
    if (source === "returns" && prefix === "return") keys.add(`return:${orderId}`);
    if (
      source === "notifications" &&
      prefix === "notification" &&
      npShopOrderNotificationKinds.some((kind) => kind === third)
    )
      keys.add(`order-notification:${orderId}:${third}`);
  }
  return [...keys];
}

function storedScan(
  siteId: string,
  now: Date,
  carried: Set<string>,
  source: StoredSource,
  discovery: SQL,
  ordering: SQL[],
) {
  const keys = exactStorageKeys(source, carried);
  const exact = inArray(npPluginStorage.key, keys);
  // Carried identities sort first even after they leave the active discovery filter.
  return {
    bound: discoveryLimit + keys.length,
    where: and(
      eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
      eq(npPluginStorage.siteId, siteId),
      gt(npPluginStorage.expiresAt, now),
      or(exact, discovery),
    ),
    orderBy: [sql`case when ${exact} then 0 else 1 end`, ...ordering, asc(npPluginStorage.key)],
  };
}

async function readRefunds(
  siteId: string,
  now: Date,
  previous: NpShopCheckReport | null,
): Promise<Source> {
  const carried = carryKeys(previous, "refunds");
  const observations = new Map(
    previous?.items
      .filter((item) => item.source === "refunds" && carried.has(item.key))
      .map((item) => [item.key, item]),
  );
  const status = sql`${npPluginStorage.value}->>'status'`;
  const scan = storedScan(
    siteId,
    now,
    carried,
    "refunds",
    sql`(${like(npPluginStorage.key, "refund:%")} or ${like(npPluginStorage.key, "partial-refund:%")}) and ${status} is distinct from 'refunded'`,
    [
      sql`case when ${status} = 'manual-review' then 0 else 1 end`,
      asc(sql`${npPluginStorage.value}->>'updatedAt'`),
    ],
  );
  return getDb().transaction(
    async (tx) => {
      const rows = await tx
        .select(storageFields)
        .from(npPluginStorage)
        .where(scan.where)
        .orderBy(...scan.orderBy)
        .limit(scan.bound + 1);
      const candidates = rows.slice(0, scan.bound);
      const verified = await verifiedRefundObservations(tx, siteId, candidates, now);
      return collectFacts(candidates, carried, rows.length > scan.bound, (row) => {
        const state = verified.get(row.key);
        if (!state) throw new Error("Refund evidence is unavailable.");
        const fact = refundFact(state);
        if (!matchesShopCheckObservation(state, fact, observations.get(fact.key)))
          throw new Error("Refund evidence predates the saved observation.");
        return [fact];
      });
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

async function readDeliveries(
  siteId: string,
  now: Date,
  previous: NpShopCheckReport | null,
  source: ShopDeliverySource,
): Promise<Source> {
  const carried = carryKeys(previous, source);
  const observations = new Map(
    previous?.items
      .filter((item) => item.source === source && carried.has(item.key))
      .map((item) => [item.key, item]),
  );
  const prefix = {
    deliveries: "tracking:",
    returnDeliveries: "return-tracking:",
    exchangeDeliveries: "exchange-tracking:",
  }[source];
  const scan = storedScan(
    siteId,
    now,
    carried,
    source,
    sql`${like(npPluginStorage.key, prefix + "%")} and ${npPluginStorage.value}->>'status' = 'exception'`,
    [asc(sql`${npPluginStorage.value}->>'occurredAt'`)],
  );
  return getDb().transaction(
    async (tx) => {
      const rows = await tx
        .select(storageFields)
        .from(npPluginStorage)
        .where(scan.where)
        .orderBy(...scan.orderBy)
        .limit(scan.bound + 1);
      const candidates = rows.slice(0, scan.bound);
      const verified = await verifiedDeliveryObservations(tx, siteId, source, candidates, now);
      return collectFacts(candidates, carried, rows.length > scan.bound, (row) => {
        const state = verified.get(row.key);
        if (!state) throw new Error("Delivery evidence is unavailable.");
        const fact = deliveryFact(state);
        if (!matchesShopCheckObservation(state, fact, observations.get(fact.key)))
          throw new Error("Delivery evidence predates the saved observation.");
        return [fact];
      });
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export function fulfillmentFact(
  fulfillment: Pick<
    NpShopStoredFulfillment,
    "orderId" | "status" | "createdAt" | "updatedAt" | "shippedAt"
  >,
  targetHours: number,
  now: Date,
): ShopCheckFact {
  if (Date.parse(fulfillment.updatedAt) > now.getTime())
    throw new Error("Fulfillment observation predates the latest change.");
  const common = {
    key: `fulfillment:${fulfillment.orderId}`,
    label: `Order ${fulfillment.orderId}`,
    href: "/admin/plugins/shop#shop-fulfillments",
  };
  if (fulfillment.status === "shipped")
    return {
      ...common,
      outcome: "resolved",
      priority: "watch",
      evidence: `Shop recorded shipment at ${fulfillment.shippedAt}.`,
      nextAction: "Dispatch is complete.",
    };
  if (fulfillment.status === "cancelled")
    return {
      ...common,
      outcome: "retired",
      priority: "watch",
      evidence: `Fulfillment cancelled. Last updated at ${fulfillment.updatedAt}.`,
      nextAction: "Dispatch is no longer required.",
    };
  const hours = Math.floor((now.getTime() - Date.parse(fulfillment.createdAt)) / 3_600_000);
  const stage =
    fulfillment.status === "awaiting" ? "Awaiting fulfillment" : "Processing for shipment";
  return {
    ...common,
    outcome: "open",
    priority: hours >= targetHours ? "urgent" : "watch",
    evidence: `${stage}. Paid at ${fulfillment.createdAt} (${hours}h ago). Store dispatch target is ${targetHours}h.`,
    nextAction:
      fulfillment.status === "awaiting"
        ? "Review payment holds and order readiness before starting preparation."
        : "Review payment holds and confirm packing or shipment status.",
  };
}

async function readFulfillments(
  siteId: string,
  now: Date,
  settings: NpShopCheckSettings,
  carried: Set<string>,
): Promise<Source> {
  const targetHours = settings.fulfillmentHours ?? npShopOperationsRecipe.defaultFulfillmentHours;
  // Payment creates the fulfillment. Entering processing keeps that original dispatch clock.
  const createdAt = sql`${npPluginStorage.value}->>'createdAt'`;
  const cutoff = new Date(now.getTime() - targetHours * 3_600_000).toISOString();
  const scan = storedScan(
    siteId,
    now,
    carried,
    "fulfillments",
    sql`${like(npPluginStorage.key, "fulfillment:%")} and
      ${npPluginStorage.value}->>'status' in ('awaiting', 'processing') and ${createdAt} <= ${cutoff}`,
    [asc(createdAt)],
  );
  const rows = await getDb()
    .select(storageFields)
    .from(npPluginStorage)
    .where(scan.where)
    .orderBy(...scan.orderBy)
    .limit(scan.bound + 1);
  return collectFacts(rows.slice(0, scan.bound), carried, rows.length > scan.bound, (row) => [
    fulfillmentFact(requireStoredFulfillment(row.value, row.expiresAt, row.key), targetHours, now),
  ]);
}

export function returnFacts(
  request: Pick<
    NpShopStoredReturn,
    | "id"
    | "orderId"
    | "status"
    | "requestedAt"
    | "decidedAt"
    | "receivedAt"
    | "updatedAt"
    | "inventoryOutcome"
  >,
  settings: NpShopCheckSettings,
  now: Date,
  reconciledAt?: string,
): ShopCheckFact[] {
  if (
    (reconciledAt && Date.parse(reconciledAt) > now.getTime()) ||
    Date.parse(request.updatedAt) > now.getTime()
  )
    throw new Error("Return observation predates the latest change.");
  const facts: ShopCheckFact[] = [];
  const href = "/admin/plugins/shop#shop-returns";
  for (const stage of ["review", "receipt"] as const) {
    const key = `return:${request.orderId}:${request.id}:${stage}`;
    const label = `Return ${request.id} · ${stage === "review" ? "staff review" : "warehouse receipt"}`;
    const start = stage === "review" ? request.requestedAt : request.decidedAt;
    if (!start || (stage === "receipt" && !["approved", "received"].includes(request.status)))
      continue;
    const open =
      stage === "review" ? request.status === "requested" : request.status === "approved";
    if (open) {
      const elapsed = now.getTime() - Date.parse(start);
      if (elapsed < 0) throw new Error("Return observation predates its stage.");
      const hours = Math.floor(elapsed / 3_600_000);
      const deadline =
        stage === "review" ? settings.returnReviewHours : settings.returnReceiptHours;
      facts.push({
        key,
        label,
        href,
        outcome: "open",
        priority: hours >= deadline ? "urgent" : "watch",
        evidence: `Waiting since ${start} (${hours}h). Store target is ${deadline}h.`,
        nextAction:
          stage === "review"
            ? "Review the return request."
            : "Check warehouse receipt for the approved return.",
      });
    } else {
      const inventoryEvidence = {
        restocked: "Shop restored the tracked units.",
        "not-required": "No units required stock restoration.",
        "manual-required": reconciledAt
          ? "Staff completed inventory reconciliation."
          : "Stock requires manual reconciliation.",
        pending: "",
      };
      const evidence =
        stage === "receipt"
          ? `Warehouse receipt recorded at ${request.receivedAt}. ${inventoryEvidence[request.inventoryOutcome]}`
          : `${request.status === "received" ? "Approved" : request.status} at ${request.decidedAt}.`;
      facts.push({
        key,
        label,
        href,
        outcome: request.status === "cancelled" ? "retired" : "resolved",
        priority: "watch",
        evidence,
        nextAction:
          stage === "review" && request.status === "approved"
            ? "Track warehouse receipt separately."
            : stage === "receipt" && request.inventoryOutcome === "manual-required" && !reconciledAt
              ? "Review the separate inventory reconciliation item."
              : "No further follow-up for this stage.",
      });
    }
  }
  if (request.status === "received" && request.inventoryOutcome === "manual-required") {
    facts.push({
      key: `return:${request.orderId}:${request.id}:inventory`,
      label: `Return ${request.id} · inventory reconciliation`,
      href,
      outcome: reconciledAt ? "resolved" : "open",
      priority: reconciledAt ? "watch" : "urgent",
      evidence: reconciledAt
        ? `Staff recorded inventory reconciliation at ${reconciledAt}.`
        : `Warehouse receipt recorded at ${request.receivedAt}. Shop could not restore the tracked stock.`,
      nextAction: reconciledAt
        ? "Inventory reconciliation is complete."
        : "Reconcile the received quantities against catalog stock and record the result.",
    });
  }
  return facts;
}

async function readReturns(
  siteId: string,
  now: Date,
  settings: NpShopCheckSettings,
  carried: Set<string>,
): Promise<Source> {
  const value = npPluginStorage.value;
  const reviewBefore = new Date(
    now.getTime() - settings.returnReviewHours * 3_600_000,
  ).toISOString();
  const receiptBefore = new Date(
    now.getTime() - settings.returnReceiptHours * 3_600_000,
  ).toISOString();
  const manualInventory = sql`(${value}->>'status' = 'received' and ${value}->>'inventoryOutcome' = 'manual-required')`;
  const scan = storedScan(
    siteId,
    now,
    carried,
    "returns",
    sql`${like(npPluginStorage.key, "return:%")} and (${value}->>'status' in ('requested','approved') or (${manualInventory} and not ${hasShopReturnInventoryReconciliation()}))`,
    [
      sql`case when ${manualInventory} or (${value}->>'status' = 'requested' and ${value}->>'requestedAt' <= ${reviewBefore})
          or (${value}->>'status' = 'approved' and ${value}->>'decidedAt' <= ${receiptBefore}) then 0 else 1 end`,
      sql`coalesce(${value}->>'decidedAt', ${value}->>'requestedAt')`,
    ],
  );
  const evidence = alias(npPluginStorage, "inventory_evidence");
  const order = alias(npPluginStorage, "inventory_order");
  const rows = await getDb()
    .select({
      ...storageFields,
      evidence: { key: evidence.key, value: evidence.value, expiresAt: evidence.expiresAt },
      order: { key: order.key, value: order.value, expiresAt: order.expiresAt },
    })
    .from(npPluginStorage)
    .leftJoin(
      evidence,
      and(
        eq(evidence.siteId, npPluginStorage.siteId),
        eq(evidence.pluginId, npPluginStorage.pluginId),
        eq(
          evidence.key,
          sql`${npShopReturnInventoryReconciliationKeyPrefix} || (${value}->>'orderId')`,
        ),
      ),
    )
    .leftJoin(
      order,
      and(
        isNotNull(evidence.key),
        eq(order.siteId, npPluginStorage.siteId),
        eq(order.pluginId, npPluginStorage.pluginId),
        eq(
          order.key,
          sql`'order:' || (${value}->>'ownerSegment') || ':' || (${value}->>'orderId')`,
        ),
      ),
    )
    .where(scan.where)
    .orderBy(...scan.orderBy)
    .limit(scan.bound + 1);
  return collectFacts(rows.slice(0, scan.bound), carried, rows.length > scan.bound, (row) => {
    const request = requireStoredReturnAtKey(row.value, row.expiresAt, row.key);
    const record = row.evidence
      ? requireReturnInventoryReconciliationForOrder(row.evidence, request, row.order)
      : undefined;
    return returnFacts(request, settings, now, record?.recordedAt);
  });
}

export function notificationFacts(
  event: Pick<
    NpShopOrderNotificationStorage,
    "orderId" | "kind" | "id" | "inboxStatus" | "emailStatus" | "attempts" | "nextAttemptAt"
  >,
): ShopCheckFact[] {
  return (["inbox", "email"] as const).map((channel) => {
    const key = `notification:${event.orderId}:${event.kind}:${event.id}:${channel}`;
    const state = channel === "inbox" ? event.inboxStatus : event.emailStatus;
    const common = {
      key,
      label: `${event.kind} · ${channel} · ${event.orderId}`,
      href: "/admin/plugins/shop#shop-order-notifications",
    };
    if (state === "attention")
      return {
        ...common,
        outcome: "open",
        priority: "urgent",
        evidence: `Staff attention required after ${event.attempts} failed delivery attempts for this event.`,
        nextAction: "Inspect the channel and check prior delivery before a staff retry.",
      };
    if (state === "sent")
      return {
        ...common,
        outcome: "resolved",
        priority: "watch",
        evidence: "Shop recorded a send for this channel.",
        nextAction: "No further dispatch follow-up.",
      };
    if (state === "suppressed" || state === "not-applicable")
      return {
        ...common,
        outcome: "retired",
        priority: "watch",
        evidence: `Channel dispatch was ${state === "suppressed" ? "suppressed" : "not applicable"}.`,
        nextAction: "No send is expected for this channel.",
      };
    return {
      ...common,
      outcome: "open",
      priority: "attention",
      evidence: `Channel pending. The event has ${event.attempts} recorded failed attempts.${event.nextAttemptAt ? ` Retry scheduled for ${event.nextAttemptAt}.` : ""}`,
      nextAction: "Recheck after the delivery worker processes the event.",
    };
  });
}

async function readNotifications(siteId: string, now: Date, carried: Set<string>): Promise<Source> {
  const value = npPluginStorage.value;
  const scan = storedScan(
    siteId,
    now,
    carried,
    "notifications",
    sql`${like(npPluginStorage.key, "order-notification:%")} and
      (${value}->>'status' = 'attention' or (${value}->>'status' in ('pending','claimed') and ${value}->>'lastErrorCode' is not null))`,
    [
      sql`case when ${value}->>'status' = 'attention' then 0 else 1 end`,
      asc(npPluginStorage.updatedAt),
    ],
  );
  const rows = await getDb()
    .select(storageFields)
    .from(npPluginStorage)
    .where(scan.where)
    .orderBy(...scan.orderBy)
    .limit(scan.bound + 1);
  return collectFacts(rows.slice(0, scan.bound), carried, rows.length > scan.bound, (row) => {
    const event = requireShopOrderNotificationAtKey(row);
    if (
      [event.occurredAt, event.claimedAt, event.completedAt].some(
        (time) => time && Date.parse(time) > now.getTime(),
      )
    )
      throw new Error("Notification observation predates its latest change.");
    return notificationFacts(event).filter(
      (fact) => carried.has(fact.key) || event.status === "attention" || event.attempts > 0,
    );
  });
}

async function readSource(read: () => Promise<Source>): Promise<Source> {
  try {
    return await read();
  } catch {
    return { coverage: "unavailable", facts: [] };
  }
}

export async function readShopCheckSources(
  runtime: NpShopRuntime,
  ctx: Pick<NpPluginContext, "content">,
  settings: NpShopCheckSettings,
  previous: NpShopCheckReport | null,
  now: Date,
): Promise<ShopCheckSources> {
  const siteId = await requireSiteId();
  const [
    inventory,
    returns,
    notifications,
    fulfillments,
    deliveries,
    returnDeliveries,
    exchangeDeliveries,
    refunds,
  ] = await Promise.all([
    readSource(() => readInventory(siteId, runtime.collections.products, ctx, previous, now)),
    readSource(() => readReturns(siteId, now, settings, carryKeys(previous, "returns"))),
    readSource(() => readNotifications(siteId, now, carryKeys(previous, "notifications"))),
    readSource(() => readFulfillments(siteId, now, settings, carryKeys(previous, "fulfillments"))),
    readSource(() => readDeliveries(siteId, now, previous, "deliveries")),
    readSource(() => readDeliveries(siteId, now, previous, "returnDeliveries")),
    readSource(() => readDeliveries(siteId, now, previous, "exchangeDeliveries")),
    readSource(() => readRefunds(siteId, now, previous)),
  ]);
  const payment = await readShopCheckDisputes(siteId, now, previous, fulfillments);
  return {
    inventory,
    returns,
    notifications,
    deliveries,
    returnDeliveries,
    exchangeDeliveries,
    refunds,
    ...payment,
  };
}
