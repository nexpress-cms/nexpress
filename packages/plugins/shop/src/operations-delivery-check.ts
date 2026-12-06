import {
  npShopDeliveryReviewHrefs,
  type NpShopCheckItem,
  type NpShopDeliveryReview,
  type NpShopDeliverySubject,
} from "@nexpress/core/agent-contract";
import { npPluginStorage } from "@nexpress/core/db";
import { and, eq, gt } from "drizzle-orm";
import { readVerifiedOutboundTracking } from "./operations-deliveries.js";
import { readVerifiedExchangeDeliveries } from "./operations-exchange-deliveries.js";
import { readVerifiedReturnDeliveries } from "./operations-return-deliveries.js";
import type { ShopCheckFact } from "./operations-report.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";
import { npShopReturnTrackingStorageKey } from "./return-tracking-contract.js";
import {
  npShopTrackingStorageKey,
  npShopExchangeTrackingStorageKey,
  type NpShopTrackingStatus,
} from "./tracking-contract.js";

export type ShopDeliverySource = NpShopDeliverySubject["source"];
type StorageRow = Pick<typeof npPluginStorage.$inferSelect, "key" | "value" | "expiresAt">;
type DeliveryObservation = NpShopDeliverySubject & {
  status: NpShopTrackingStatus;
  occurredAt: string;
  updatedAt: string;
};

export function deliveryStorageKey(subject: NpShopDeliverySubject) {
  switch (subject.source) {
    case "deliveries":
      return npShopTrackingStorageKey(subject.orderId);
    case "returnDeliveries":
      return npShopReturnTrackingStorageKey(subject.orderId);
    case "exchangeDeliveries":
      return npShopExchangeTrackingStorageKey(subject.orderId);
  }
}

export async function verifiedDeliveryObservations(
  tx: NpShopTransaction,
  siteId: string,
  source: ShopDeliverySource,
  rows: StorageRow[],
  now: Date,
): Promise<Map<string, DeliveryObservation>> {
  switch (source) {
    case "deliveries": {
      const states = await readVerifiedOutboundTracking(tx, siteId, rows, now);
      return new Map([...states].map(([key, state]) => [key, { ...state, source }]));
    }
    case "exchangeDeliveries": {
      const states = await readVerifiedExchangeDeliveries(tx, siteId, rows, now);
      return new Map([...states].map(([key, state]) => [key, { ...state, source }]));
    }
    case "returnDeliveries": {
      const states = await readVerifiedReturnDeliveries(tx, siteId, rows, now);
      return new Map([...states].map(([key, state]) => [key, { ...state, source }]));
    }
  }
}

function deliveryIdentity(subject: NpShopDeliverySubject) {
  switch (subject.source) {
    case "deliveries":
      return {
        key: `tracking:${subject.orderId}:${subject.shipmentId}`,
        name: "Outbound shipment",
      };
    case "returnDeliveries":
      return {
        key: `return-tracking:${subject.orderId}:${subject.returnId}:${subject.logisticsId}`,
        name: "Return shipment",
      };
    case "exchangeDeliveries":
      return {
        key: `exchange-tracking:${subject.orderId}:${subject.exchangeId}:${subject.shipmentId}`,
        name: "Replacement shipment",
      };
  }
}

export function deliveryFact(state: DeliveryObservation): ShopCheckFact {
  const { key, name } = deliveryIdentity(state);
  const shipment = name.toLowerCase();
  const exception = state.status === "exception";
  const delivered = state.status === "delivered";
  // Preserve evidence text from previously saved outbound observations.
  const evidence = exception
    ? state.source === "deliveries"
      ? `Carrier reported an outbound delivery exception at ${state.occurredAt}.`
      : `Carrier reported a ${shipment} exception at ${state.occurredAt}.`
    : delivered
      ? `Carrier confirmed the ${shipment} was delivered at ${state.occurredAt}.`
      : `${name} resumed movement (${state.status}) at ${state.occurredAt}.`;
  const nextAction = exception
    ? `Review the ${shipment} exception and recheck for a carrier update.`
    : delivered
      ? state.source === "returnDeliveries"
        ? "Check the separate warehouse receipt for this return."
        : "Delivery is complete."
      : "Continue tracking this shipment until delivery.";
  return {
    key,
    label: `Order ${state.orderId}`,
    href: npShopDeliveryReviewHrefs[state.source],
    outcome: exception ? "open" : "resolved",
    priority: exception ? "urgent" : "watch",
    evidence,
    nextAction,
  };
}

// Repeated reads of the same observation can predate the last check. An older
// but different observation cannot establish a recovery or replace current evidence.
export function matchesDeliveryObservation(
  state: DeliveryObservation,
  fact: ShopCheckFact,
  previous: NpShopCheckItem | undefined,
): boolean {
  return (
    !previous ||
    (fact.key === previous.key &&
      (state.updatedAt >= previous.observedAt || fact.evidence === previous.evidence))
  );
}

export async function readCurrentDeliveryEvidence(
  tx: NpShopTransaction,
  siteId: string,
  target: NpShopDeliverySubject,
  observation: NpShopCheckItem,
): Promise<NpShopDeliveryReview["current"]> {
  const now = new Date();
  const storageKey = deliveryStorageKey(target);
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
  const verified = await verifiedDeliveryObservations(tx, siteId, target.source, rows, now);
  const state = verified.get(storageKey);
  if (!state || !matchesDeliveryObservation(state, deliveryFact(state), observation)) return null;
  return { status: state.status, occurredAt: state.occurredAt };
}
