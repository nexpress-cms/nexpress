import type { NpShopCheckItem, NpShopDeliveryReview } from "@nexpress/core/agent-contract";
import { npPluginStorage } from "@nexpress/core/db";
import { and, eq, gt, inArray } from "drizzle-orm";

import type { ShopCheckFact } from "./operations-report.js";
import { readShopOrderBindings } from "./order-bindings.js";
import type { NpShopStoredOrder } from "./order-contract.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";
import {
  npRequireFreshShopTrackingEvent,
  npShopTrackingReceiptStorageKey,
  npShopTrackingStorageKey,
  type NpShopStoredTracking,
} from "./tracking-contract.js";
import {
  bookingMatchesTrackingShipment,
  requireBookingRow,
  requireExchangeBookingRow,
  requireFulfillmentRow,
  requireReceiptRow,
  requireTrackingRow,
} from "./tracking-service.js";

type StorageRow = Pick<typeof npPluginStorage.$inferSelect, "key" | "value" | "expiresAt">;

function hasOutboundEvidence(
  state: NpShopStoredTracking,
  order: NpShopStoredOrder | null | undefined,
  rows: Map<string, StorageRow>,
  now: string,
): boolean {
  const { orderId, shipmentId, providerId, trackingNumber, purgeAt } = state;
  const bookingRow = rows.get(`carrier-booking:${orderId}`);
  const fulfillmentRow = rows.get(`fulfillment:${orderId}`);
  const receiptRow = rows.get(npShopTrackingReceiptStorageKey(providerId, state.latestEventId));
  if (!order || !bookingRow || !fulfillmentRow || !receiptRow) return false;
  const booking = requireBookingRow(bookingRow.value, bookingRow.expiresAt, bookingRow.key);
  const fulfillment = requireFulfillmentRow(
    fulfillmentRow.value,
    fulfillmentRow.expiresAt,
    fulfillmentRow.key,
  );
  const receipt = requireReceiptRow(receiptRow.value, receiptRow.expiresAt, receiptRow.key);
  const replacementRow = rows.get(`exchange-carrier-booking:${orderId}`);
  if (replacementRow) {
    const replacement = requireExchangeBookingRow(
      replacementRow.value,
      replacementRow.expiresAt,
      replacementRow.key,
    );
    if (replacement.id === shipmentId) return false;
  }
  const event = npRequireFreshShopTrackingEvent(receipt.event, new Date(receipt.processedAt));
  const validOrder =
    (order.status === "paid" || order.status === "refunded") &&
    order.privateDataStatus === "redacted" &&
    order.purgeAt === purgeAt &&
    order.updatedAt <= now;
  const validBooking =
    bookingMatchesTrackingShipment(booking, state) &&
    booking.providerId === providerId &&
    booking.purgeAt === purgeAt &&
    booking.updatedAt <= now;
  const shipped =
    fulfillment.status === "shipped" &&
    fulfillment.privateDataStatus === "redacted" &&
    fulfillment.ownerSegment === order.ownerSegment &&
    fulfillment.carrier === booking.carrier &&
    fulfillment.trackingNumber === trackingNumber &&
    fulfillment.purgeAt === purgeAt &&
    fulfillment.updatedAt <= now &&
    fulfillment.shippedAt !== null &&
    fulfillment.shippedAt <= now;
  return (
    validOrder &&
    validBooking &&
    shipped &&
    purgeAt > now &&
    state.occurredAt <= now &&
    state.updatedAt <= now &&
    receipt.outcome === "advanced" &&
    receipt.providerId === providerId &&
    receipt.trackingStatus === state.status &&
    receipt.processedAt === state.updatedAt &&
    receipt.purgeAt === purgeAt &&
    event.eventId === state.latestEventId &&
    event.status === state.status &&
    event.occurredAt === state.occurredAt &&
    event.signedAt <= now &&
    event.orderId === orderId &&
    event.shipmentId === shipmentId &&
    event.bookingReference === state.bookingReference &&
    event.trackingNumber === trackingNumber
  );
}

/** Check bounded state and its exact receipt, shipment and order owners in the caller's snapshot. */
export async function readVerifiedOutboundTracking(
  tx: NpShopTransaction,
  siteId: string,
  candidates: StorageRow[],
  now: Date,
): Promise<Map<string, NpShopStoredTracking>> {
  const states = candidates.flatMap((row) => {
    try {
      return [requireTrackingRow(row.value, row.expiresAt, row.key)];
    } catch {
      return [];
    }
  });
  if (!states.length) return new Map();
  const keys = states.flatMap((state) => [
    `carrier-booking:${state.orderId}`,
    `exchange-carrier-booking:${state.orderId}`,
    `fulfillment:${state.orderId}`,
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
    states.map((state) => state.orderId),
  );
  const verified = new Map<string, NpShopStoredTracking>();
  const checkedAt = now.toISOString();
  for (const state of states) {
    try {
      if (hasOutboundEvidence(state, orders.get(state.orderId), bindings, checkedAt))
        verified.set(npShopTrackingStorageKey(state.orderId), state);
    } catch {
      // A corrupt binding makes only this candidate unconfirmed.
    }
  }
  return verified;
}

export function deliveryFact(
  state: Pick<
    NpShopStoredTracking,
    "orderId" | "shipmentId" | "status" | "occurredAt" | "updatedAt"
  >,
  previousObservation?: string,
): ShopCheckFact {
  const open = state.status === "exception";
  if (!open && previousObservation && state.updatedAt < previousObservation)
    throw new Error("The tracking recovery predates the previously observed delivery exception.");
  const delivered = state.status === "delivered";
  const evidence = open
    ? `Carrier reported an outbound delivery exception at ${state.occurredAt}.`
    : delivered
      ? `Carrier confirmed the outbound shipment was delivered at ${state.occurredAt}.`
      : `Outbound shipment resumed movement (${state.status}) at ${state.occurredAt}.`;
  return {
    key: `tracking:${state.orderId}:${state.shipmentId}`,
    label: `Order ${state.orderId}`,
    href: "/admin/plugins/shop#shop-tracking-events",
    outcome: open ? "open" : "resolved",
    priority: open ? "urgent" : "watch",
    evidence,
    nextAction: open
      ? "Review the outbound shipment exception and recheck for a carrier update."
      : delivered
        ? "Delivery is complete."
        : "Continue tracking this shipment until delivery.",
  };
}

export async function readCurrentDeliveryEvidence(
  tx: NpShopTransaction,
  siteId: string,
  target: { orderId: string; shipmentId: string },
  observation: NpShopCheckItem,
): Promise<NpShopDeliveryReview["current"]> {
  const now = new Date();
  const storageKey = npShopTrackingStorageKey(target.orderId);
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
        eq(npPluginStorage.key, storageKey),
        gt(npPluginStorage.expiresAt, now),
      ),
    );
  const verified = await readVerifiedOutboundTracking(tx, siteId, rows, now);
  const state = verified.get(storageKey);
  if (!state || state.shipmentId !== target.shipmentId) return null;
  // An unchanged receipt normally predates the check. An older, conflicting receipt
  // cannot replace what staff saw at the last successful observation.
  if (
    state.updatedAt < observation.observedAt &&
    deliveryFact(state).evidence !== observation.evidence
  )
    return null;
  return { status: state.status, occurredAt: state.occurredAt };
}
