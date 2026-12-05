import {
  npParseShopDispatchKey,
  npShopDisputeReviewReason,
  npShopOperationsRecipe,
  type NpShopCheckReport,
  type NpShopDisputeReview,
} from "@nexpress/core/agent-contract";
import { getDb, npPluginStorage } from "@nexpress/core/db";
import { and, asc, eq, gt, inArray, like, lte, or, sql } from "drizzle-orm";

import type { ShopCheckFact, ShopCheckSources } from "./operations-report.js";
import { readShopOrderBindings } from "./order-bindings.js";
import type { NpShopStoredOrder } from "./order-contract.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";
import {
  npShopPaymentDisputeLimits,
  npShopPaymentDisputeRequiresReview,
  type NpShopStoredPaymentDispute,
} from "./payment-dispute-contract.js";
import {
  npShopPaymentDisputesMatchOrder,
  npShopPaymentDisputesRequireReview,
  readDisputeRowsForOrder,
  requirePaymentDisputeAtKey,
} from "./payment-dispute-service.js";

const discoveryLimit = npShopOperationsRecipe.maxTrackedItemsPerSource + 1;
type OrderHold = NpShopDisputeReview["orderHold"];

export function paymentDisputeFact(
  key: string,
  state: Pick<NpShopStoredPaymentDispute, "status" | "orderId" | "reasonCode" | "updatedAt">,
  orderHold: OrderHold,
): ShopCheckFact {
  const open = npShopPaymentDisputeRequiresReview(state.status);
  const reason = npShopDisputeReviewReason(state.reasonCode);
  const needsResponse =
    state.status === "needs-response" || state.status === "warning-needs-response";
  const decision = open
    ? "This payment dispute blocks fulfillment and refunds."
    : orderHold === "blocked"
      ? "Another dispute still blocks fulfillment and refunds."
      : orderHold === "cleared"
        ? "The order's payment dispute hold is cleared."
        : "The order's other dispute evidence still needs confirmation.";
  let nextAction = "Recheck the order's current eligibility before fulfillment or a refund.";
  if (orderHold === "unknown") nextAction = "Review the order's retained payment dispute evidence.";
  if (orderHold === "blocked") {
    nextAction = needsResponse
      ? "Review the provider response request and reconcile the payment dispute."
      : state.status === "lost"
        ? "Reconcile the provider's loss decision before fulfillment or a refund."
        : "Review the remaining payment dispute with the provider and recheck its status.";
  }
  return {
    key,
    label: `Order ${state.orderId}`,
    href: "/admin/plugins/shop#shop-payment-disputes",
    outcome: open ? "open" : "resolved",
    priority: !open ? "watch" : needsResponse || state.status === "lost" ? "urgent" : "attention",
    evidence: `Payment dispute ${state.status} at ${state.updatedAt}. Reason: ${reason}. ${decision}`,
    nextAction,
  };
}

/** Keep confirmed shipment and cancellation facts independent of payment review availability. */
export function projectDisputeDispatchGuidance(
  fulfillments: ShopCheckSources["fulfillments"],
  holds: ReadonlyMap<string, OrderHold>,
  coverage: ShopCheckSources["disputes"]["coverage"],
): ShopCheckSources["fulfillments"] {
  return {
    ...fulfillments,
    facts: fulfillments.facts.map((fact) => {
      if (fact.outcome !== "open") return fact;
      const target = npParseShopDispatchKey(fact.key);
      const hold = target && holds.get(target.orderId);
      if (hold === "blocked")
        return {
          ...fact,
          nextAction:
            "Fulfillment is blocked by a payment dispute. Review payment reconciliation before dispatch.",
        };
      if (hold === "unknown" || coverage === "unavailable")
        return {
          ...fact,
          nextAction:
            "Payment dispute evidence is unconfirmed. Verify the order's dispute status before dispatch.",
        };
      return fact;
    }),
  };
}

function verifiedDisputes(
  rows: readonly { key: string; value: unknown; expiresAt: Date | null }[],
  order: NpShopStoredOrder | null | undefined,
  now: Date,
) {
  const states = new Map<string, NpShopStoredPaymentDispute>();
  if (
    !order ||
    (order.status !== "paid" && order.status !== "refunded") ||
    !order.paymentResolvedAt ||
    Date.parse(order.paymentResolvedAt) > now.getTime() ||
    Date.parse(order.purgeAt) <= now.getTime()
  )
    return states;
  for (const row of rows) {
    try {
      const state = requirePaymentDisputeAtKey(row);
      if (
        npShopPaymentDisputesMatchOrder([state], order) &&
        Date.parse(state.updatedAt) <= now.getTime()
      )
        states.set(row.key, state);
    } catch {
      // An invalid row cannot supply a status or establish that all holds cleared.
    }
  }
  return states;
}

export async function readDisputeReview(
  tx: NpShopTransaction,
  siteId: string,
  key: string,
  orderId: string,
  report: NpShopCheckReport,
): Promise<NpShopDisputeReview> {
  const orders = await readShopOrderBindings(tx, siteId, [orderId]);
  const rows = await readDisputeRowsForOrder(tx, siteId, orderId, key);
  const limit = npShopPaymentDisputeLimits.maximumPerOrder;
  // The requested key sorts first; the extra row only detects an over-limit group.
  const states = verifiedDisputes(rows.slice(0, limit), orders.get(orderId), new Date());
  const selected = states.get(key);
  if (!selected)
    return { siteId, key, orderId, dispute: null, orderHold: "unknown", otherBlockers: [] };

  const otherBlockers: NpShopDisputeReview["otherBlockers"] = [];
  for (const [siblingKey, sibling] of states) {
    if (siblingKey !== key && npShopPaymentDisputeRequiresReview(sibling.status))
      otherBlockers.push({
        status: sibling.status,
        reason: npShopDisputeReviewReason(sibling.reasonCode),
      });
  }
  const complete =
    rows.length === states.size &&
    report.items.every(
      (item) =>
        item.source !== "disputes" || item.label !== `Order ${orderId}` || states.has(item.key),
    );
  return {
    siteId,
    key,
    orderId,
    dispute: {
      status: selected.status,
      reason: npShopDisputeReviewReason(selected.reasonCode),
      updatedAt: selected.updatedAt,
    },
    orderHold:
      npShopPaymentDisputeRequiresReview(selected.status) || otherBlockers.length
        ? "blocked"
        : complete
          ? "cleared"
          : "unknown",
    otherBlockers,
  };
}

export async function readShopCheckDisputes(
  siteId: string,
  now: Date,
  previous: NpShopCheckReport | null,
  fulfillments: ShopCheckSources["fulfillments"],
) {
  const prior =
    previous?.items.filter(
      (item) =>
        item.source === "disputes" && item.status !== "resolved" && item.status !== "retired",
    ) ?? [];
  const carried = new Map(prior.map((item) => [item.key, item]));
  const activeDispatches = fulfillments.facts.filter((fact) => fact.outcome === "open");
  const dispatchOrders = activeDispatches.map((fact) => fact.key.slice("fulfillment:".length));
  const scope = and(
    eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
    eq(npPluginStorage.siteId, siteId),
    like(npPluginStorage.key, "payment-dispute:%"),
  );
  const status = sql`${npPluginStorage.value}->>'status'`;
  const orderId = sql<string>`${npPluginStorage.value}->>'orderId'`;
  const exact = inArray(npPluginStorage.key, [...carried.keys()]);
  const limit = discoveryLimit + carried.size;

  const { source, holds } = await getDb()
    .transaction(
      async (tx) => {
        const candidates = await tx
          .select({ key: npPluginStorage.key, orderId })
          .from(npPluginStorage)
          .where(
            and(
              scope,
              gt(npPluginStorage.expiresAt, now),
              or(exact, sql`coalesce(${status}, '') not in ('won', 'warning-closed', 'prevented')`),
            ),
          )
          .orderBy(
            sql`case when ${exact} then 0 else 1 end`,
            sql`case when ${status} in ('needs-response', 'warning-needs-response', 'lost') then 0 else 1 end`,
            asc(npPluginStorage.updatedAt),
            asc(npPluginStorage.key),
          )
          .limit(limit + 1);
        const selected = candidates.slice(0, limit);
        const ids = new Set(dispatchOrders);
        for (const row of selected) {
          if (npParseShopDispatchKey(`fulfillment:${row.orderId}`)) ids.add(row.orderId);
        }
        // Read all siblings of each selected order, including a sentinel for a corrupt over-limit group.
        // A page of discovered disputes alone cannot prove that an order's last hold cleared.
        const perOrder = tx
          .select({
            key: npPluginStorage.key,
            value: npPluginStorage.value,
            expiresAt: npPluginStorage.expiresAt,
            orderId: orderId.as("order_id"),
            ordinal:
              sql<number>`row_number() over(partition by ${orderId} order by ${npPluginStorage.key})`.as(
                "ordinal",
              ),
          })
          .from(npPluginStorage)
          .where(and(scope, inArray(orderId, [...ids])))
          .as("order_disputes");
        const rows = ids.size
          ? await tx
              .select()
              .from(perOrder)
              .where(lte(perOrder.ordinal, npShopPaymentDisputeLimits.maximumPerOrder + 1))
          : [];
        const byOrder = new Map<string, typeof rows>();
        for (const row of rows) {
          const group = byOrder.get(row.orderId);
          if (group) group.push(row);
          else byOrder.set(row.orderId, [row]);
        }
        const orders = await readShopOrderBindings(tx, siteId, [...byOrder.keys()]);
        const holds = new Map<string, OrderHold>();
        const states = new Map<string, NpShopStoredPaymentDispute>();
        let partial = candidates.length > limit;
        for (const [id, group] of byOrder) {
          const siblings = verifiedDisputes(group, orders.get(id), now);
          if (
            group.length > npShopPaymentDisputeLimits.maximumPerOrder ||
            siblings.size !== group.length
          ) {
            partial = true;
            holds.set(id, "unknown");
            continue;
          }
          holds.set(
            id,
            npShopPaymentDisputesRequireReview([...siblings.values()]) ? "blocked" : "cleared",
          );
          for (const [key, state] of siblings) states.set(key, state);
        }
        // A previously observed subject can disappear independently of a sibling's terminal event.
        // Its last order label may withhold a clearance claim, but cannot establish resolution.
        const unknownOrders = new Set(
          prior
            .filter((item) => {
              const seen = states.get(item.key);
              return !seen || item.label !== `Order ${seen.orderId}`;
            })
            .map((item) => item.label),
        );
        if (unknownOrders.size) partial = true;
        for (const id of ids) {
          if (unknownOrders.has(`Order ${id}`) && holds.get(id) !== "blocked")
            holds.set(id, "unknown");
        }
        const facts: ShopCheckFact[] = [];
        for (const { key, orderId: id } of selected) {
          const state = states.get(key);
          const previousItem = carried.get(key);
          if (!state || (previousItem && previousItem.label !== `Order ${id}`)) {
            partial = true;
            continue;
          }
          facts.push(paymentDisputeFact(key, state, holds.get(id) ?? "unknown"));
        }
        const source: ShopCheckSources["disputes"] = {
          coverage: partial ? "partial" : "complete",
          facts,
        };
        return { source, holds };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
    .catch(() => ({
      source: { coverage: "unavailable", facts: [] } satisfies ShopCheckSources["disputes"],
      holds: new Map<string, OrderHold>(),
    }));
  return {
    disputes: source,
    fulfillments: projectDisputeDispatchGuidance(fulfillments, holds, source.coverage),
  };
}
