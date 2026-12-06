import { readBoundShipmentEvidence, type ShipmentRow } from "./operations-shipment-bindings.js";
import type { NpShopTransaction } from "./order-draft-service.js";
import type { NpShopStoredTracking } from "./tracking-contract.js";
import {
  bookingMatchesTrackingShipment,
  requireBookingRow,
  requireExchangeBookingRow,
  requireFulfillmentRow,
} from "./tracking-service.js";

export function readVerifiedOutboundTracking(
  tx: NpShopTransaction,
  siteId: string,
  candidates: ShipmentRow[],
  now: Date,
): Promise<Map<string, NpShopStoredTracking>> {
  return readBoundShipmentEvidence(
    tx,
    siteId,
    candidates,
    now,
    "outbound",
    (state, order, rows, checkedAt) => {
      const bookingRow = rows.get(`carrier-booking:${state.orderId}`);
      const fulfillmentRow = rows.get(`fulfillment:${state.orderId}`);
      if (!bookingRow || !fulfillmentRow) return null;
      const replacementRow = rows.get(`exchange-carrier-booking:${state.orderId}`);
      if (
        replacementRow &&
        requireExchangeBookingRow(
          replacementRow.value,
          replacementRow.expiresAt,
          replacementRow.key,
        ).id === state.shipmentId
      )
        return null;
      const booking = requireBookingRow(bookingRow.value, bookingRow.expiresAt, bookingRow.key);
      const fulfillment = requireFulfillmentRow(
        fulfillmentRow.value,
        fulfillmentRow.expiresAt,
        fulfillmentRow.key,
      );
      if (
        !bookingMatchesTrackingShipment(booking, state) ||
        booking.providerId !== state.providerId ||
        booking.purgeAt !== state.purgeAt ||
        booking.updatedAt > checkedAt ||
        fulfillment.status !== "shipped" ||
        fulfillment.privateDataStatus !== "redacted" ||
        fulfillment.ownerSegment !== order.ownerSegment ||
        fulfillment.carrier !== booking.carrier ||
        fulfillment.trackingNumber !== state.trackingNumber ||
        fulfillment.purgeAt !== state.purgeAt ||
        fulfillment.updatedAt > checkedAt ||
        !fulfillment.shippedAt ||
        fulfillment.shippedAt > checkedAt
      )
        return null;
      return state;
    },
  );
}
