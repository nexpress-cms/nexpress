import {
  npShopRefundReviewHrefs,
  type NpShopCheckItem,
  type NpShopRefundReview,
  type NpShopRefundSubject,
} from "@nexpress/core/agent-contract";
import { npPluginStorage } from "@nexpress/core/db";
import { and, eq, inArray } from "drizzle-orm";

import { matchesShopCheckObservation, type ShopCheckFact } from "./operations-report.js";
import { readShopOrderBindings } from "./order-bindings.js";
import type { NpShopStoredOrder } from "./order-contract.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";
import {
  fulfillmentMatchesOrder,
  refundMatchesOrder,
  requireStoredFulfillment,
  requireStoredRefundAtKey,
  requireStoredReturnAtKey,
} from "./order-service.js";
import type { NpShopStoredPartialRefund } from "./partial-refund-contract.js";
import {
  matchesOrderAndReturn,
  npDeriveShopPartialRefundAllocation,
  requirePartialRefund,
  requireReturnLogistics,
  settlementMatchesLogistics,
} from "./partial-refund-service.js";
import type { NpShopStoredRefund } from "./refund-contract.js";
import { npShopReturnLogisticsStorageKey } from "./return-logistics-service.js";

type StorageRow = { key: string; value: unknown; expiresAt: Date | null };
type Refund = NpShopStoredRefund | NpShopStoredPartialRefund;
type RefundObservation = NonNullable<NpShopRefundReview["current"]> & {
  key: string;
  orderId: string;
  kind: NpShopRefundSubject["kind"];
};

export function refundStorageKey(target: NpShopRefundSubject): string {
  return `${target.kind === "full" ? "refund" : "partial-refund"}:${target.orderId}`;
}

export function refundFact(state: RefundObservation): ShopCheckFact {
  const noun = state.kind === "full" ? "Full refund" : "Return partial refund";
  const nextActions = {
    pending: "Check whether the refund request has progressed in Shop.",
    "provider-confirmed": "Confirm that Shop finishes recording the refund on the order.",
    "manual-review": "Review the refund in Shop and reconcile its payment status.",
    refunded: "No further payment follow-up for this refund.",
  };
  return {
    key: state.key,
    label: `Order ${state.orderId}`,
    href: npShopRefundReviewHrefs[state.kind],
    outcome: state.status === "refunded" ? "resolved" : "open",
    priority:
      state.status === "manual-review"
        ? "urgent"
        : state.status === "refunded"
          ? "watch"
          : "attention",
    evidence: `${noun} ${state.status} at ${state.updatedAt}.`,
    nextAction: nextActions[state.status],
  };
}

function verifiedObservation(
  refund: Refund,
  order: NpShopStoredOrder | null | undefined,
  related: ReadonlyMap<string, StorageRow>,
  now: Date,
): RefundObservation | null {
  const partial = "returnId" in refund;
  const { orderId, status, updatedAt } = refund;
  if (
    !order ||
    !order.paymentResolvedAt ||
    Date.parse(order.paymentResolvedAt) > now.getTime() ||
    Date.parse(order.updatedAt) > now.getTime() ||
    Date.parse(updatedAt) > now.getTime() ||
    Date.parse(refund.purgeAt) <= now.getTime() ||
    related.has(`${partial ? "refund" : "partial-refund"}:${orderId}`) ||
    (status === "refunded" && order.updatedAt < updatedAt)
  )
    return null;
  const row = related.get(`fulfillment:${orderId}`);
  if (!row) return null;
  const fulfillment = requireStoredFulfillment(row.value, row.expiresAt, row.key);
  // A shipped fulfillment can retain its original privacy state when a full refund redacts the order.
  if (
    (partial || status !== "refunded" || fulfillment.status !== "shipped") &&
    !fulfillmentMatchesOrder(fulfillment, order)
  )
    return null;
  if (
    fulfillment.ownerSegment !== order.ownerSegment ||
    fulfillment.purgeAt !== order.purgeAt ||
    fulfillment.createdAt !== order.paymentResolvedAt ||
    Date.parse(fulfillment.updatedAt) > now.getTime()
  )
    return null;

  if (!partial) {
    if (!refundMatchesOrder(refund, order)) return null;
    if (status === "refunded") {
      const expected = refund.fulfillmentOutcome === "shipped-retained" ? "shipped" : "cancelled";
      if (fulfillment.status !== expected) return null;
    } else if (fulfillment.status === "cancelled") return null;
    return { key: `refund:${orderId}:${refund.id}`, kind: "full", orderId, status, updatedAt };
  }

  const returnRow = related.get(`return:${orderId}`);
  if (!returnRow || fulfillment.status !== "shipped") return null;
  const request = requireStoredReturnAtKey(returnRow.value, returnRow.expiresAt, returnRow.key);
  if (
    !matchesOrderAndReturn(refund, order, request) ||
    request.purgeAt !== order.purgeAt ||
    request.orderRevision > refund.orderRevision ||
    refund.amountMinor >= order.totalMinor ||
    !fulfillment.shippedAt ||
    !request.receivedAt ||
    fulfillment.shippedAt > request.receivedAt ||
    Date.parse(request.receivedAt) > Date.parse(refund.requestedAt) + 999 ||
    Date.parse(request.updatedAt) > now.getTime()
  )
    return null;
  const allocation = npDeriveShopPartialRefundAllocation(order, request, refund.allocation);
  if (
    allocation.itemAmountMinor !== refund.allocation.itemAmountMinor ||
    allocation.lines.length !== refund.allocation.lines.length ||
    allocation.lines.some((line, i) => {
      const stored = refund.allocation.lines[i];
      return (
        !stored ||
        stored.lineKey !== line.lineKey ||
        stored.quantity !== line.quantity ||
        stored.amountMinor !== line.amountMinor
      );
    })
  )
    return null;
  if (refund.postageSettlement) {
    const logisticsRow = related.get(npShopReturnLogisticsStorageKey(orderId));
    if (!logisticsRow) return null;
    const logistics = requireReturnLogistics(
      logisticsRow.value,
      logisticsRow.expiresAt,
      logisticsRow.key,
    );
    if (
      logistics.ownerSegment !== order.ownerSegment ||
      logistics.purgeAt !== order.purgeAt ||
      Date.parse(logistics.updatedAt) > now.getTime() ||
      !settlementMatchesLogistics(refund, order, request, logistics)
    )
      return null;
  }
  return {
    key: `partial-refund:${orderId}:${refund.returnId}:${refund.id}`,
    kind: "partial",
    orderId,
    status,
    updatedAt,
  };
}

async function readRows(tx: NpShopTransaction, siteId: string, keys: Set<string>) {
  if (!keys.size) return [];
  return tx
    .select({
      key: npPluginStorage.key,
      value: npPluginStorage.value,
      expiresAt: npPluginStorage.expiresAt,
    })
    .from(npPluginStorage)
    .where(
      and(
        eq(npPluginStorage.siteId, siteId),
        eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
        inArray(npPluginStorage.key, [...keys]),
      ),
    );
}

/** A source scan and a Studio read use exactly the same tenant, identity and completion checks. */
export async function verifiedRefundObservations(
  tx: NpShopTransaction,
  siteId: string,
  rows: StorageRow[],
  now: Date,
): Promise<Map<string, RefundObservation>> {
  const candidates = new Map<string, Refund>();
  const relatedKeys = new Set<string>();
  for (const { key, value, expiresAt } of rows) {
    try {
      const refund = key.startsWith("partial-refund:")
        ? requirePartialRefund(value, expiresAt, key)
        : requireStoredRefundAtKey(value, expiresAt, key);
      if (!expiresAt || expiresAt <= now) continue;
      candidates.set(key, refund);
      relatedKeys.add(`fulfillment:${refund.orderId}`);
      if ("returnId" in refund) {
        relatedKeys.add(`refund:${refund.orderId}`);
        relatedKeys.add(`return:${refund.orderId}`);
        if (refund.postageSettlement)
          relatedKeys.add(npShopReturnLogisticsStorageKey(refund.orderId));
      } else relatedKeys.add(`partial-refund:${refund.orderId}`);
    } catch {
      // The caller marks unreadable candidates and carried identities unconfirmed.
    }
  }
  const orders = await readShopOrderBindings(
    tx,
    siteId,
    [...candidates.values()].map((refund) => refund.orderId),
  );
  const related = new Map((await readRows(tx, siteId, relatedKeys)).map((row) => [row.key, row]));
  const observations = new Map<string, RefundObservation>();
  for (const [key, refund] of candidates) {
    try {
      const state = verifiedObservation(refund, orders.get(refund.orderId), related, now);
      if (state) observations.set(key, state);
    } catch {
      // Invalid related evidence affects only this candidate.
    }
  }
  return observations;
}

export async function readCurrentRefundEvidence(
  tx: NpShopTransaction,
  siteId: string,
  target: NpShopRefundSubject,
  item: NpShopCheckItem,
): Promise<NpShopRefundReview["current"]> {
  const key = refundStorageKey(target);
  const rows = await readRows(tx, siteId, new Set([key]));
  const verified = await verifiedRefundObservations(tx, siteId, rows, new Date());
  const state = verified.get(key);
  if (!state || !matchesShopCheckObservation(state, refundFact(state), item)) return null;
  return { status: state.status, updatedAt: state.updatedAt };
}
