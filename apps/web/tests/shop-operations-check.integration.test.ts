import { randomUUID } from "node:crypto";
import {
  dispatchPluginAction,
  npSites,
  registerCollection,
  runPluginScheduledTask,
  withCurrentSite,
} from "@nexpress/core";
import { loadPlugins, resetPlugins } from "@nexpress/core/bootstrap";
import {
  npIsShopCheckState,
  npIsShopNotificationRetryReview,
  npShopNotificationRetryActions as recovery,
  npShopOperationsRecipe as recipe,
  npShopReplenishmentPlanAction,
} from "@nexpress/core/agent-contract";
import {
  npAgentProviderCalls,
  npAgentRuns,
  npNotifications,
  npPluginStorage,
} from "@nexpress/core/db";
import { npCreateEmptyRichTextContent } from "@nexpress/core/fields";
import {
  npRequireStoredShopFulfillment,
  npShopFulfillmentLimits,
  shopCollections,
  shopPlugin,
} from "@nexpress/plugin-shop";
import { and, eq, ne } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  shopProductsTable,
  shopProductsVariantsTable,
  shopProductsGalleryTable,
  shopProductsCategoriesTable,
} from "@/db/generated/collections";
import {
  ensureMigrated,
  getTestDb,
  registerTestCollections,
  truncateAll,
  closeTestDb,
  skipIfNoTestDb,
  seedActiveMember,
} from "./harness.js";

const staff = { kind: "staff", userId: randomUUID() } as const;
function action(id: string, payload?: unknown, site = "default") {
  return withCurrentSite(site, async () => {
    const result = await dispatchPluginAction("shop", id, payload, staff);
    if (!result.ok || !npIsShopCheckState(result.data))
      throw new Error(result.error ?? "Invalid Shop check response");
    return result.data;
  });
}

function readSourceRows(db: Awaited<ReturnType<typeof getTestDb>>) {
  return db
    .select()
    .from(npPluginStorage)
    .where(ne(npPluginStorage.key, "operations-check:v1"))
    .orderBy(npPluginStorage.key);
}

function stockProduct(sku: string, stockQuantity: number) {
  return {
    id: randomUUID(),
    sku,
    name: sku,
    slug: sku.toLowerCase(),
    description: npCreateEmptyRichTextContent(),
    status: "published" as const,
    visibility: "public" as const,
    publishedAt: new Date(),
    available: true,
    trackInventory: true,
    stockQuantity,
    inventoryState: stockQuantity > 3 ? "in-stock" : "low-stock",
    lowStockThreshold: 3,
  };
}

function failedOrderEmail(subject: {
  orderId: string;
  id: string;
  ownerSegment: string;
  occurredAt: string;
  purgeAt: string;
}) {
  return {
    ...subject,
    contract: "np.shop-order-notification.v1",
    kind: "payment.succeeded",
    orderRevision: 2,
    status: "attention",
    inboxStatus: "not-applicable",
    emailStatus: "attention",
    notificationId: null,
    attempts: 5,
    claimId: null,
    claimedAt: null,
    leaseExpiresAt: null,
    nextAttemptAt: null,
    lastErrorCode: "email-delivery-failed",
    completedAt: null,
  };
}

describe.skipIf(skipIfNoTestDb())("Shop operations recipe", () => {
  beforeAll(async () => {
    await ensureMigrated();
    registerTestCollections();
    registerCollection("shop-products", shopProductsTable, shopCollections[1], {
      childTables: { gallery: shopProductsGalleryTable, variants: shopProductsVariantsTable },
      joinTables: { categories: shopProductsCategoriesTable },
    });
    resetPlugins();
    await loadPlugins([shopPlugin]);
  });
  beforeEach(truncateAll);
  afterAll(async () => {
    resetPlugins();
    await closeTestDb();
  });

  it("persists site-specific shift evidence, rechecks exact subjects and preserves uncertain outcomes", async () => {
    const db = await getTestDb();
    const productId = randomUUID(),
      orderId = randomUUID(),
      returnId = randomUUID(),
      eventId = randomUUID();
    const createdAt = new Date(Date.now() - 27 * 3_600_000).toISOString();
    const expiresAt = new Date(Date.now() + 7 * 86_400_000);
    const privateDetail = "customer-private@example.invalid";
    const returnKey = "return:" + orderId,
      eventKey = "order-notification:" + orderId + ":payment.succeeded";
    const storedReturn = {
      contract: "np.shop-return-storage.v1",
      id: returnId,
      orderId,
      ownerSegment: "guest:" + "a".repeat(64),
      status: "requested",
      revision: 1,
      orderRevision: 1,
      lines: [{ lineKey: "product:variant", quantity: 1 }],
      reason: "defective",
      detail: privateDetail,
      operatorNote: null,
      inventoryOutcome: "pending",
      requestedAt: createdAt,
      updatedAt: createdAt,
      decidedAt: null,
      receivedAt: null,
      purgeAt: expiresAt.toISOString(),
    };
    const notification = failedOrderEmail({
      orderId,
      id: eventId,
      ownerSegment: storedReturn.ownerSegment,
      occurredAt: createdAt,
      purgeAt: expiresAt.toISOString(),
    });
    await db.insert(npSites).values({ id: "other-shop", name: "Other Shop" });
    const otherId = randomUUID();
    for (const [siteId, id, stock] of [
      ["default", productId, 20],
      ["other-shop", otherId, 1],
    ] as const) {
      await db.insert(shopProductsTable).values({
        id,
        siteId,
        status: "published",
        visibility: "public",
        name: "Blue mug",
        slug: "blue-mug-" + siteId,
        description: npCreateEmptyRichTextContent(),
        currency: "KRW",
        priceMinor: 2500,
        trackInventory: true,
        stockQuantity: stock,
        lowStockThreshold: 3,
        available: true,
        inventoryState: stock > 3 ? "in-stock" : "low-stock",
        skin: "classic",
        publishedAt: new Date(),
      });
    }
    await db.insert(shopProductsVariantsTable).values([
      {
        parentId: productId,
        order: 0,
        name: "Red",
        sku: "MUG-RED",
        stockQuantity: 20,
        enabled: true,
      },
      {
        parentId: productId,
        order: 1,
        name: "Blue",
        sku: "MUG-BLUE",
        stockQuantity: 0,
        enabled: true,
      },
    ]);
    await db.insert(npPluginStorage).values([
      { pluginId: "shop", siteId: "default", key: returnKey, value: storedReturn, expiresAt },
      { pluginId: "shop", siteId: "default", key: eventKey, value: notification, expiresAt },
    ]);
    const before = await readSourceRows(db);
    const catalog = () =>
      Promise.all([
        db.select().from(shopProductsTable).orderBy(shopProductsTable.id),
        db.select().from(shopProductsVariantsTable).orderBy(shopProductsVariantsTable.order),
      ]);
    const beforeCatalog = await catalog();
    const tick = () =>
      withCurrentSite("default", () => runPluginScheduledTask("shop", recipe.schedule));
    const initial = await action(recipe.read);
    expect(initial).toMatchObject({ revision: 0, settings: { enabled: false }, report: null });
    await tick();
    expect(
      await db.select().from(npPluginStorage).where(eq(npPluginStorage.key, "operations-check:v1")),
    ).toHaveLength(0);
    const settings = { ...initial.settings, enabled: true };
    await expect(
      action(recipe.configure, { siteId: "default", revision: 0, settings }, "other-shop"),
    ).rejects.toThrow();
    expect(
      await withCurrentSite("default", () =>
        dispatchPluginAction(
          "shop",
          recipe.configure,
          { siteId: "default", revision: 0, settings },
          { kind: "plugin", pluginId: "other" },
        ),
      ),
    ).toMatchObject({ ok: false });
    const enabled = await action(recipe.configure, {
      siteId: initial.siteId,
      revision: 0,
      settings: { ...initial.settings, enabled: true },
    });
    await tick();
    const first = (await action(recipe.read)).report;
    expect(first?.coverage).toEqual({
      inventory: "complete",
      returns: "complete",
      notifications: "complete",
      fulfillments: "complete",
    });
    expect(first?.items).toHaveLength(3);
    expect(first?.items.every((item) => item.status === "new" && item.priority === "urgent")).toBe(
      true,
    );
    expect(JSON.stringify(first)).not.toContain(otherId);
    expect(JSON.stringify(first)).not.toContain(privateDetail);
    expect(JSON.stringify(first)).not.toContain(storedReturn.ownerSegment);
    expect(await readSourceRows(db)).toEqual(before);
    expect(await catalog()).toEqual(beforeCatalog);
    await tick();
    expect((await action(recipe.read)).report).toEqual(first);
    expect(await action(recipe.read, undefined, "other-shop")).toEqual({
      ...initial,
      siteId: "other-shop",
    });

    // Outside the recipe the store restocks and a staff member approves review. Simulate loss
    // of the delivery receipt. Its absence must retain the last verified failed observation.
    await db
      .update(shopProductsTable)
      .set({ stockQuantity: 29, inventoryState: "in-stock" })
      .where(eq(shopProductsTable.id, productId));
    await db
      .update(shopProductsVariantsTable)
      .set({ stockQuantity: 9 })
      .where(
        and(
          eq(shopProductsVariantsTable.parentId, productId),
          eq(shopProductsVariantsTable.sku, "MUG-BLUE"),
        ),
      );
    const decisionTime = new Date().toISOString();
    await db
      .update(npPluginStorage)
      .set({
        value: {
          ...storedReturn,
          status: "approved",
          decidedAt: decisionTime,
          updatedAt: decisionTime,
          revision: 2,
        },
      })
      .where(eq(npPluginStorage.key, returnKey));
    await db.delete(npPluginStorage).where(eq(npPluginStorage.key, eventKey));
    const changed = await readSourceRows(db);
    const changedCatalog = await catalog();
    const request = { siteId: initial.siteId, revision: enabled.revision, sequence: 1 };
    const [second, replay] = await Promise.all([
      action(recipe.run, request),
      action(recipe.run, request),
    ]);
    expect(replay.report).toEqual(second.report);
    expect(second.report?.sequence).toBe(2);
    expect(second.report?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "inventory", status: "resolved" }),
        expect.objectContaining({ source: "returns", status: "resolved" }),
        expect.objectContaining({ source: "returns", status: "new" }),
        expect.objectContaining({
          source: "notifications",
          status: "unconfirmed",
          observedAt: first?.checkedAt,
        }),
      ]),
    );
    expect(second.report?.items).toHaveLength(4);
    expect(await readSourceRows(db)).toEqual(changed);
    expect(await catalog()).toEqual(changedCatalog);
    await db.insert(npPluginStorage).values({
      pluginId: "shop",
      siteId: "default",
      key: eventKey,
      expiresAt,
      value: {
        ...notification,
        status: "completed",
        emailStatus: "sent",
        lastErrorCode: null,
        completedAt: new Date().toISOString(),
      },
    });
    const recovered = await action(recipe.run, {
      siteId: initial.siteId,
      revision: enabled.revision,
      sequence: 2,
    });
    expect(recovered.report?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "notifications", status: "resolved" }),
        expect.objectContaining({ source: "returns", status: "ongoing" }),
      ]),
    );
    expect(recovered.report?.items).toHaveLength(2);
    expect(await db.$count(npAgentProviderCalls)).toBe(0);
    expect(await db.$count(npAgentRuns)).toBe(0);
    expect(
      await db
        .select()
        .from(npPluginStorage)
        .where(and(eq(npPluginStorage.pluginId, "shop"), eq(npPluginStorage.siteId, "other-shop"))),
    ).toHaveLength(0);
  });

  it("reads a pre-fulfillment report and preserves a store's dispatch target across older settings saves", async () => {
    const db = await getTestDb();
    const siteId = "default";
    const settings = {
      enabled: true,
      intervalMinutes: 60,
      returnReviewHours: 24,
      returnReceiptHours: 168,
    };
    const report = {
      sequence: 3,
      checkedAt: new Date().toISOString(),
      items: [],
      coverage: { inventory: "complete", returns: "complete", notifications: "complete" },
    };
    await db.insert(npPluginStorage).values({
      pluginId: "shop",
      siteId,
      key: "operations-check:v1",
      value: { siteId, revision: 1, settings, report },
    });
    expect((await action(recipe.read)).report).toEqual(report);
    const scanned = await action(recipe.run, { siteId, revision: 1, sequence: report.sequence });
    expect(scanned.report?.coverage.fulfillments).toBe("complete");
    const updated = await action(recipe.configure, {
      siteId,
      revision: scanned.revision,
      settings: { ...settings, fulfillmentHours: 72 },
    });
    const legacySave = {
      siteId,
      revision: updated.revision,
      settings: { ...settings, intervalMinutes: 240 },
    };
    const saved = await action(recipe.configure, legacySave);
    expect(saved.settings).toMatchObject({ intervalMinutes: 240, fulfillmentHours: 72 });
    expect(await action(recipe.configure, legacySave)).toEqual(saved);
  });

  it("follows overdue paid fulfillments from their payment time through shipment, cancellation and unreadable evidence", async () => {
    const db = await getTestDb();
    const siteId = "default";
    const now = Date.now();
    const expiresAt = new Date(now + 60 * 86_400_000);
    const ownerSegment = "guest:" + "a".repeat(64);
    const operatorNote = "Private warehouse note";
    const fulfillment = (ageHours: number, status: "awaiting" | "processing" = "awaiting") => {
      const created = now - ageHours * 3_600_000;
      const value = npRequireStoredShopFulfillment({
        contract: "np.shop-fulfillment-storage.v1",
        orderId: randomUUID(),
        ownerSegment,
        status,
        revision: status === "awaiting" ? 1 : 2,
        privateDataStatus: "retained",
        carrier: null,
        trackingNumber: null,
        operatorNote,
        createdAt: new Date(created).toISOString(),
        updatedAt: new Date(status === "awaiting" ? created : now).toISOString(),
        privateExpiresAt: new Date(
          created + npShopFulfillmentLimits.privateRetentionSeconds * 1_000,
        ).toISOString(),
        shippedAt: null,
        purgeAt: expiresAt.toISOString(),
      });
      return { pluginId: "shop", siteId, key: `fulfillment:${value.orderId}`, value, expiresAt };
    };
    const shipping = fulfillment(25, "processing");
    const cancelling = fulfillment(28);
    const missing = fulfillment(26),
      invalid = fulfillment(27),
      expiring = fulfillment(35 * 24);
    const uncertain = [missing, invalid, expiring];
    const tracked = [shipping, cancelling, ...uncertain];
    const foreign = { ...fulfillment(50), siteId: "other-shop" };
    await db.insert(npSites).values({ id: foreign.siteId, name: "Other shop" });
    await db.insert(npPluginStorage).values([...tracked, fulfillment(2), foreign]);
    const before = await readSourceRows(db);
    const { settings } = await action(recipe.read);
    const enabled = await action(recipe.configure, {
      siteId,
      revision: 0,
      settings: { ...settings, enabled: true },
    });
    const check = (revision: number, sequence: number) =>
      action(recipe.run, { siteId, revision, sequence });
    const { report: first } = await check(enabled.revision, 0);
    expect(first?.items.map((item) => item.key).sort()).toEqual(
      tracked.map((row) => row.key).sort(),
    );
    expect(
      first?.items.every(
        (item) =>
          item.source === "fulfillments" && item.priority === "urgent" && item.status === "new",
      ),
    ).toBe(true);
    expect(first?.items.find((item) => item.key === shipping.key)?.evidence).toMatch(/processing/i);
    expect(JSON.stringify(first)).not.toContain(ownerSegment);
    expect(JSON.stringify(first)).not.toContain(operatorNote);
    expect(await readSourceRows(db)).toEqual(before);

    const raised = await action(recipe.configure, {
      siteId,
      revision: enabled.revision,
      settings: { ...enabled.settings, fulfillmentHours: 72 },
    });
    const { report: carried } = await check(raised.revision, 1);
    expect(carried?.items.map((item) => item.key).sort()).toEqual(
      tracked.map((row) => row.key).sort(),
    );
    expect(carried?.items.find((item) => item.key === shipping.key)).toMatchObject({
      status: "ongoing",
      priority: "watch",
    });

    const inStore = (key: string) =>
      and(
        eq(npPluginStorage.siteId, siteId),
        eq(npPluginStorage.pluginId, "shop"),
        eq(npPluginStorage.key, key),
      );
    const updatedAt = new Date().toISOString();
    const trackingNumber = "PRIVATE-TRACKING-00001";
    for (const [row, update] of [
      [
        shipping,
        { status: "shipped", shippedAt: updatedAt, carrier: "Private carrier", trackingNumber },
      ],
      [cancelling, { status: "cancelled" }],
    ] as const) {
      const value = npRequireStoredShopFulfillment({
        ...row.value,
        ...update,
        updatedAt,
        revision: row.value.revision + 1,
        privateDataStatus: "redacted",
      });
      await db.update(npPluginStorage).set({ value }).where(inStore(row.key));
    }
    await db.delete(npPluginStorage).where(inStore(missing.key));
    await db
      .update(npPluginStorage)
      .set({ value: { ...invalid.value, orderId: randomUUID() } })
      .where(inStore(invalid.key));
    const expiredAt = new Date(now - 1);
    const expired = npRequireStoredShopFulfillment({
      ...expiring.value,
      purgeAt: expiredAt.toISOString(),
    });
    await db
      .update(npPluginStorage)
      .set({ value: expired, expiresAt: expiredAt })
      .where(inStore(expiring.key));
    const terminalRows = await readSourceRows(db);
    const { report: followUp } = await check(raised.revision, 2);
    expect(followUp?.coverage.fulfillments).toBe("partial");
    expect(followUp?.items).toHaveLength(tracked.length);
    for (const [row, status] of [
      [shipping, "resolved"],
      [cancelling, "retired"],
    ] as const) {
      expect(followUp?.items.find((item) => item.key === row.key)).toMatchObject({
        status,
        firstSeenAt: first?.checkedAt,
      });
    }
    for (const row of uncertain) {
      expect(followUp?.items.find((item) => item.key === row.key)).toMatchObject({
        status: "unconfirmed",
        observedAt: carried?.checkedAt,
      });
    }
    expect(JSON.stringify(followUp)).not.toContain(trackingNumber);
    expect(await readSourceRows(db)).toEqual(terminalRows);
    expect(await db.$count(npAgentProviderCalls)).toBe(0);
    expect(await db.$count(npAgentRuns)).toBe(0);
  });

  it("tracks a new stockout through restock while all ordinary inventory slots stay occupied", async () => {
    const db = await getTestDb();
    const lowStock = Array.from({ length: recipe.maxItemsPerSource }, (_, i) =>
      stockProduct(`LOW-${i}`, 2),
    );
    const mug = stockProduct("MUG", 20);
    await db.insert(shopProductsTable).values([...lowStock, mug]);
    const initial = await action(recipe.read);
    const { siteId, revision } = await action(recipe.configure, {
      siteId: initial.siteId,
      revision: initial.revision,
      settings: { ...initial.settings, enabled: true },
    });
    const check = (sequence: number) => action(recipe.run, { siteId, revision, sequence });
    const { report: first } = await check(0);
    const priorKeys = lowStock.map((row) => "product:" + row.id).sort();
    expect(first?.items.map((item) => item.key).sort()).toEqual(priorKeys);

    await db.insert(shopProductsVariantsTable).values([
      { parentId: mug.id, order: 0, name: "Red", sku: "MUG-RED", stockQuantity: 20 },
      { parentId: mug.id, order: 1, name: "Blue", sku: "MUG-BLUE", stockQuantity: 0 },
    ]);
    const stockoutKey = `product:${mug.id}:MUG-BLUE`;
    const { report: second } = await check(1);
    expect(second?.items[0]).toMatchObject({
      key: stockoutKey,
      status: "new",
      priority: "urgent",
      evidence: expect.stringContaining("0 units on hand"),
      href: `/admin/collections/shop-products/${mug.id}`,
    });
    await db
      .update(shopProductsVariantsTable)
      .set({ stockQuantity: 8 })
      .where(
        and(
          eq(shopProductsVariantsTable.parentId, mug.id),
          eq(shopProductsVariantsTable.sku, "MUG-BLUE"),
        ),
      );
    await check(2);
    const { report: third } = await action(recipe.read);
    expect(third?.sequence).toBe(3);
    expect(third?.items.find((item) => item.key === stockoutKey)).toMatchObject({
      status: "resolved",
      firstSeenAt: second?.checkedAt,
      evidence: expect.stringContaining("8 units on hand"),
    });
    for (const report of [second, third]) {
      expect(report?.items).toHaveLength(priorKeys.length + 1);
      const ongoing = report?.items.filter((item) => item.status === "ongoing");
      expect(ongoing?.map((item) => item.key).sort()).toEqual(priorKeys);
      expect(ongoing?.every((item) => item.firstSeenAt === first?.checkedAt)).toBe(true);
    }
  });

  it("hands off one SKU’s replenishment plan and closes it only after stock exceeds its threshold", async () => {
    const db = await getTestDb();
    const product = stockProduct("MUG", 2);
    await db.insert(shopProductsTable).values(product);
    await db.insert(shopProductsVariantsTable).values([
      { parentId: product.id, order: 0, name: "Blue", sku: "MUG-BLUE", stockQuantity: 0 },
      { parentId: product.id, order: 1, name: "Red", sku: "MUG-RED", stockQuantity: 2 },
    ]);
    const key = `product:${product.id}:MUG-BLUE`;
    const selected = and(
      eq(shopProductsVariantsTable.parentId, product.id),
      eq(shopProductsVariantsTable.sku, "MUG-BLUE"),
    );
    const stock = () =>
      db.select().from(shopProductsVariantsTable).orderBy(shopProductsVariantsTable.order);
    const setStock = (stockQuantity: number) =>
      db.update(shopProductsVariantsTable).set({ stockQuantity }).where(selected);
    const beforeStock = await stock();
    const initial = await action(recipe.read);
    const { siteId, revision } = await action(recipe.configure, {
      siteId: initial.siteId,
      revision: initial.revision,
      settings: { ...initial.settings, enabled: true },
    });
    const check = (revision: number, sequence: number) =>
      action(recipe.run, { siteId, revision, sequence });
    const first = await check(revision, 0);
    const target = { siteId, key, revision, sequence: 1 };
    const expectedDate = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
    const requests = [12, 15].map((quantity) => ({ ...target, plan: { quantity, expectedDate } }));
    await db.insert(npSites).values({ id: "other-shop", name: "Other shop" });
    await expect(
      action(npShopReplenishmentPlanAction, requests[0], "other-shop"),
    ).rejects.toThrow();
    expect(
      await withCurrentSite(siteId, () =>
        dispatchPluginAction("shop", npShopReplenishmentPlanAction, requests[0], {
          kind: "plugin",
          pluginId: "other",
        }),
      ),
    ).toMatchObject({ ok: false });
    expect(await action(recipe.read)).toEqual(first);

    // Two staff submissions from the same observation cannot replace one another.
    const attempts = await Promise.allSettled(
      requests.map((body) => action(npShopReplenishmentPlanAction, body)),
    );
    expect(attempts.filter((attempt) => attempt.status === "fulfilled")).toHaveLength(1);
    const winner = requests[attempts.findIndex((attempt) => attempt.status === "fulfilled")];
    const saved = await action(recipe.read);
    expect(saved.revision).toBe(revision + 1);
    expect(saved.report?.sequence).toBe(1);
    expect(saved.report?.items.find((item) => item.key === key)).toMatchObject({
      status: "new",
      replenishmentPlan: winner.plan,
    });
    expect(saved.report?.items.find((item) => item.key.endsWith(":MUG-RED"))).not.toHaveProperty(
      "replenishmentPlan",
    );
    expect(await action(npShopReplenishmentPlanAction, winner)).toEqual(saved);
    expect(await stock()).toEqual(beforeStock);

    await setStock(3);
    const partial = await check(saved.revision, 1);
    expect(partial.report?.items.find((item) => item.key === key)).toMatchObject({
      status: "ongoing",
      firstSeenAt: first.report?.checkedAt,
      replenishmentPlan: winner.plan,
      evidence: expect.stringContaining("3 units on hand"),
      nextAction: expect.stringMatching(/overdue/i),
    });
    await expect(
      action(npShopReplenishmentPlanAction, { ...winner, revision: saved.revision }),
    ).rejects.toThrow();

    const amendedPlan = {
      quantity: 20,
      expectedDate: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10),
    };
    const amended = await action(npShopReplenishmentPlanAction, {
      ...target,
      plan: amendedPlan,
      revision: saved.revision,
      sequence: 2,
    });
    expect(amended.revision).toBe(saved.revision + 1);
    const [missing] = await db.delete(shopProductsVariantsTable).where(selected).returning();
    const uncertain = await check(amended.revision, 2);
    expect(uncertain.report?.items.find((item) => item.key === key)).toMatchObject({
      status: "unconfirmed",
      observedAt: partial.report?.checkedAt,
      replenishmentPlan: amendedPlan,
    });
    await expect(
      action(npShopReplenishmentPlanAction, {
        ...winner,
        revision: amended.revision,
        sequence: 3,
      }),
    ).rejects.toThrow();

    // Four units clear the threshold even though the amended plan anticipated more.
    await db.insert(shopProductsVariantsTable).values({ ...missing, stockQuantity: 4 });
    const resolved = await check(amended.revision, 3);
    expect(resolved.report?.items.find((item) => item.key === key)).toMatchObject({
      status: "resolved",
      evidence: expect.stringContaining("4 units on hand"),
    });
    await expect(
      action(npShopReplenishmentPlanAction, {
        ...winner,
        revision: amended.revision,
        sequence: 4,
      }),
    ).rejects.toThrow();
    await setStock(0);
    const reopened = await check(amended.revision, 4);
    const nextIncident = reopened.report?.items.find((item) => item.key === key);
    expect(nextIncident).toMatchObject({ status: "new", firstSeenAt: reopened.report?.checkedAt });
    expect(nextIncident).not.toHaveProperty("replenishmentPlan");
  });

  it("queues one reviewed notification and closes its finding only after the worker records a delivery", async () => {
    const db = await getTestDb();
    const { memberId } = await seedActiveMember({ handle: "retry-inbox" });
    const siteId = "default";
    const expiresAt = new Date(Date.now() + 86_400_000);
    const selected = {
      ...failedOrderEmail({
        orderId: randomUUID(),
        id: randomUUID(),
        ownerSegment: "member:" + memberId,
        occurredAt: new Date(Date.now() - 3_600_000).toISOString(),
        purgeAt: expiresAt.toISOString(),
      }),
      inboxStatus: "attention",
      emailStatus: "sent",
      lastErrorCode: "delivery-failed",
    };
    const sibling = { ...selected, id: randomUUID(), kind: "order.created" };
    const storageKey = (event: typeof selected) =>
      `order-notification:${event.orderId}:${event.kind}`;
    const checkKey = (event: typeof selected) =>
      `notification:${event.orderId}:${event.kind}:${event.id}:inbox`;
    await db.insert(npPluginStorage).values(
      [selected, sibling].map((event) => ({
        pluginId: "shop",
        siteId,
        key: storageKey(event),
        value: event,
        expiresAt,
      })),
    );
    const eventRow = (event: typeof selected) =>
      and(
        eq(npPluginStorage.pluginId, "shop"),
        eq(npPluginStorage.siteId, siteId),
        eq(npPluginStorage.key, storageKey(event)),
      );
    const readRow = async (event: typeof selected) => {
      const [row] = await db.select().from(npPluginStorage).where(eventRow(event));
      return row;
    };
    const beforeSibling = await readRow(sibling);
    const { settings } = await action(recipe.read);
    const { revision } = await action(recipe.configure, {
      siteId,
      revision: 0,
      settings: { ...settings, enabled: true },
    });
    const check = (sequence: number) => action(recipe.run, { siteId, revision, sequence });
    const { report: first } = await check(0);
    const target = { siteId, key: checkKey(selected) };
    expect(first?.items.map((item) => item.key).sort()).toEqual(
      [target.key, checkKey(sibling)].sort(),
    );
    const dispatch = (
      id: string,
      input: unknown,
      caller: Parameters<typeof dispatchPluginAction>[3] = staff,
    ) => withCurrentSite(siteId, () => dispatchPluginAction("shop", id, input, caller));
    const review = async () => {
      const result = await dispatch(recovery.review, target);
      if (!result.ok || !npIsShopNotificationRetryReview(result.data))
        throw new Error("Expected a valid retry review");
      expect(result.data).toMatchObject({ ...target, channels: ["inbox"], attempts: 5 });
      return { ...target, version: result.data.version };
    };
    const stale = await review();
    // A later attention observation for the same event invalidates the first confirmation.
    await db
      .update(npPluginStorage)
      .set({ value: { ...selected, lastErrorCode: "inbox-delivery-failed" } })
      .where(eventRow(selected));
    expect((await dispatch(recovery.retry, stale)).ok).toBe(false);
    const current = await review();
    await db.insert(npSites).values({ id: "other-shop", name: "Other Shop" });
    expect(await dispatch(recovery.retry, { ...current, siteId: "other-shop" })).toMatchObject({
      ok: false,
    });
    const plugin = { kind: "plugin", pluginId: "other" } as const;
    expect(await dispatch(recovery.review, target, plugin)).toMatchObject({ ok: false });
    expect(await dispatch(recovery.retry, current, plugin)).toMatchObject({ ok: false });
    const confirmations = await Promise.all([
      dispatch(recovery.retry, current),
      dispatch(recovery.retry, current),
    ]);
    expect(confirmations.filter((result) => result.ok).map((result) => result.data)).toEqual([
      { ...target, queued: true },
    ]);
    expect((await readRow(selected)).value).toMatchObject({
      status: "pending",
      inboxStatus: "pending",
      emailStatus: "sent",
      attempts: 0,
    });
    const { report: pending } = await check(1);
    expect(pending?.items.find((item) => item.key === target.key)).toMatchObject({
      status: "ongoing",
      priority: "attention",
    });
    expect(await db.$count(npNotifications)).toBe(0);

    await withCurrentSite(siteId, () =>
      runPluginScheduledTask("shop", "process-order-notifications"),
    );
    const [receipt] = await db.select().from(npNotifications);
    expect(receipt).toMatchObject({
      siteId,
      memberId,
      payload: { eventId: selected.id, orderId: selected.orderId },
    });
    expect((await readRow(selected)).value).toMatchObject({
      status: "completed",
      inboxStatus: "sent",
      emailStatus: "sent",
      notificationId: receipt.id,
    });
    const { report: completed } = await check(2);
    expect(completed?.items).toHaveLength(2);
    expect(completed?.items.find((item) => item.key === target.key)).toMatchObject({
      status: "resolved",
      firstSeenAt: first?.checkedAt,
    });
    expect(completed?.items.find((item) => item.key === checkKey(sibling))).toMatchObject({
      status: "ongoing",
      priority: "urgent",
    });
    expect((await dispatch(recovery.retry, current)).ok).toBe(false);
    expect(await readRow(sibling)).toEqual(beforeSibling);
    expect(await db.$count(npNotifications)).toBe(1);
  });
});
