import { npPluginStorage } from "@nexpress/core/db";
import { and, eq, inArray } from "drizzle-orm";

import { readShopOrderBindings } from "./order-bindings.js";
import type { NpShopStoredOrder } from "./order-contract.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";
import {
  npRequireFreshShopReturnTrackingEvent,
  npShopReturnTrackingReceiptStorageKey,
  npShopReturnTrackingStorageKey,
  type NpShopStoredReturnTracking,
} from "./return-tracking-contract.js";
import {
  logisticsMatchesEvent,
  requireLogisticsRow,
  requireReceiptRow,
  requireReturnRow,
  requireTrackingRow,
} from "./return-tracking-service.js";

type StorageRow = Pick<typeof npPluginStorage.$inferSelect, "key" | "value" | "expiresAt">;
type ReturnDelivery = Pick<
  NpShopStoredReturnTracking,
  "orderId" | "returnId" | "logisticsId" | "status" | "occurredAt" | "updatedAt"
>;

function hasReturnEvidence(
  state: NpShopStoredReturnTracking,
  order: NpShopStoredOrder | null | undefined,
  rows: Map<string, StorageRow>,
  now: string,
): boolean {
  const { orderId, providerId, purgeAt } = state;
  const logisticsRow = rows.get(`return-logistics:${orderId}`);
  const returnRow = rows.get(`return:${orderId}`);
  const receiptRow = rows.get(
    npShopReturnTrackingReceiptStorageKey(providerId, state.latestEventId),
  );
  if (!order || !logisticsRow || !returnRow || !receiptRow) return false;

  const logistics = requireLogisticsRow(
    logisticsRow.value,
    logisticsRow.expiresAt,
    logisticsRow.key,
  );
  const returned = requireReturnRow(returnRow.value, returnRow.expiresAt, returnRow.key);
  const receipt = requireReceiptRow(receiptRow.value, receiptRow.expiresAt, receiptRow.key);
  const event = npRequireFreshShopReturnTrackingEvent(receipt.event, new Date(receipt.processedAt));
  const retainedOrder =
    (order.status === "paid" || order.status === "refunded") &&
    order.privateDataStatus === "redacted" &&
    order.ownerSegment === returned.ownerSegment &&
    order.purgeAt === purgeAt &&
    order.updatedAt <= now;
  const retainedReturn =
    (returned.status === "approved" || returned.status === "received") &&
    returned.id === state.returnId &&
    returned.ownerSegment === logistics.ownerSegment &&
    returned.purgeAt === purgeAt &&
    returned.updatedAt <= now;
  const activeLogistics =
    logisticsMatchesEvent(logistics, event, providerId) &&
    logistics.purgeAt === purgeAt &&
    logistics.updatedAt <= now;
  return (
    retainedOrder &&
    retainedReturn &&
    activeLogistics &&
    purgeAt > now &&
    state.occurredAt <= now &&
    state.updatedAt <= now &&
    receipt.outcome === "advanced" &&
    receipt.providerId === providerId &&
    receipt.trackingStatus === state.status &&
    receipt.processedAt === state.updatedAt &&
    receipt.purgeAt === purgeAt &&
    event.signedAt <= now &&
    event.eventId === state.latestEventId &&
    event.status === state.status &&
    event.occurredAt === state.occurredAt &&
    event.orderId === orderId &&
    event.returnId === state.returnId &&
    event.logisticsId === state.logisticsId &&
    event.returnReference === state.returnReference &&
    event.trackingNumber === state.trackingNumber
  );
}

/** Project only the operational IDs, carrier status and timestamps into the store check. */
export async function readVerifiedReturnDeliveries(
  tx: NpShopTransaction,
  siteId: string,
  candidates: StorageRow[],
  now: Date,
): Promise<Map<string, ReturnDelivery>> {
  const states = candidates.flatMap((row) => {
    try {
      return [requireTrackingRow(row.value, row.expiresAt, row.key)];
    } catch {
      return [];
    }
  });
  const verified = new Map<string, ReturnDelivery>();
  if (!states.length) return verified;
  const keys = states.flatMap((state) => [
    `return-logistics:${state.orderId}`,
    `return:${state.orderId}`,
    npShopReturnTrackingReceiptStorageKey(state.providerId, state.latestEventId),
  ]);
  const rows = await tx
    .select({
      key: npPluginStorage.key,
      value: npPluginStorage.value,
      expiresAt: npPluginStorage.expiresAt,
    })
    .from(npPluginStorage)
    .where(
      and(
        eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
        eq(npPluginStorage.siteId, siteId),
        inArray(npPluginStorage.key, keys),
      ),
    );
  const bindings = new Map(rows.map((row) => [row.key, row]));
  const orders = await readShopOrderBindings(
    tx,
    siteId,
    states.map((state) => state.orderId),
  );
  const checkedAt = now.toISOString();
  for (const state of states) {
    try {
      if (!hasReturnEvidence(state, orders.get(state.orderId), bindings, checkedAt)) continue;
      const { orderId, returnId, logisticsId, status, occurredAt, updatedAt } = state;
      verified.set(npShopReturnTrackingStorageKey(orderId), {
        orderId,
        returnId,
        logisticsId,
        status,
        occurredAt,
        updatedAt,
      });
    } catch {
      // Missing or malformed evidence leaves this return unconfirmed.
    }
  }
  return verified;
}
