import { npPluginStorage } from "@nexpress/core/db";
import { and, eq, inArray } from "drizzle-orm";

import { readShopOrderBindings } from "./order-bindings.js";
import type { NpShopStoredOrder } from "./order-contract.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";
import {
  npRequireFreshShopTrackingEvent,
  npShopTrackingReceiptStorageKey,
  type NpShopStoredTracking,
} from "./tracking-contract.js";
import { requireReceiptRow, requireTrackingRow } from "./tracking-service.js";

export type ShipmentRow = Pick<typeof npPluginStorage.$inferSelect, "key" | "value" | "expiresAt">;

function hasAdvancedReceipt(row: ShipmentRow, state: NpShopStoredTracking, now: string): boolean {
  const receipt = requireReceiptRow(row.value, row.expiresAt, row.key);
  const event = npRequireFreshShopTrackingEvent(receipt.event, new Date(receipt.processedAt));
  return (
    receipt.outcome === "advanced" &&
    receipt.providerId === state.providerId &&
    receipt.trackingStatus === state.status &&
    receipt.processedAt === state.updatedAt &&
    receipt.purgeAt === state.purgeAt &&
    event.eventId === state.latestEventId &&
    event.status === state.status &&
    event.occurredAt === state.occurredAt &&
    event.signedAt <= now &&
    event.orderId === state.orderId &&
    event.shipmentId === state.shipmentId &&
    event.bookingReference === state.bookingReference &&
    event.trackingNumber === state.trackingNumber
  );
}

/** Read the two possible booking owners, commercial record and exact immutable receipt in one snapshot. */
export async function readBoundShipmentEvidence<T>(
  tx: NpShopTransaction,
  siteId: string,
  candidates: ShipmentRow[],
  now: Date,
  kind: "outbound" | "exchange",
  project: (
    state: NpShopStoredTracking,
    order: NpShopStoredOrder,
    rows: Map<string, ShipmentRow>,
    checkedAt: string,
  ) => T | null,
): Promise<Map<string, T>> {
  const checkedAt = now.toISOString();
  const verified = new Map<string, T>();
  const states = candidates.flatMap((row) => {
    try {
      const state = requireTrackingRow(row.value, row.expiresAt, row.key, kind);
      if (state.purgeAt <= checkedAt || state.occurredAt > checkedAt || state.updatedAt > checkedAt)
        return [];
      return [{ key: row.key, state }];
    } catch {
      return [];
    }
  });
  if (!states.length) return verified;
  const keys = states.flatMap(({ state }) => [
    `carrier-booking:${state.orderId}`,
    `exchange-carrier-booking:${state.orderId}`,
    `${kind === "exchange" ? "exchange" : "fulfillment"}:${state.orderId}`,
    npShopTrackingReceiptStorageKey(state.providerId, state.latestEventId),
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
    states.map(({ state }) => state.orderId),
  );
  for (const { key, state } of states) {
    const order = orders.get(state.orderId);
    const receipt = bindings.get(
      npShopTrackingReceiptStorageKey(state.providerId, state.latestEventId),
    );
    if (
      !receipt ||
      !order ||
      (order.status !== "paid" && order.status !== "refunded") ||
      order.privateDataStatus !== "redacted" ||
      order.purgeAt !== state.purgeAt ||
      order.updatedAt > checkedAt
    )
      continue;
    try {
      if (!hasAdvancedReceipt(receipt, state, checkedAt)) continue;
      const value = project(state, order, bindings, checkedAt);
      if (value !== null) verified.set(key, value);
    } catch {
      // Missing or malformed ownership evidence leaves only this shipment unconfirmed.
    }
  }
  return verified;
}
