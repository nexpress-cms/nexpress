import { readBoundShipmentEvidence, type ShipmentRow } from "./operations-shipment-bindings.js";
import type { NpShopTransaction } from "./order-draft-service.js";
import { exchangeTrackingMatchesBooking } from "./order-service.js";
import type { NpShopStoredTracking } from "./tracking-contract.js";
import {
  requireBookingRow,
  requireExchangeBookingRow,
  requireExchangeRow,
} from "./tracking-service.js";

type ExchangeDelivery = Pick<
  NpShopStoredTracking,
  "orderId" | "shipmentId" | "status" | "occurredAt" | "updatedAt"
> & { exchangeId: string };

export function readVerifiedExchangeDeliveries(
  tx: NpShopTransaction,
  siteId: string,
  candidates: ShipmentRow[],
  now: Date,
): Promise<Map<string, ExchangeDelivery>> {
  return readBoundShipmentEvidence(
    tx,
    siteId,
    candidates,
    now,
    "exchange",
    (state, order, rows, checkedAt) => {
      const bookingRow = rows.get(`exchange-carrier-booking:${state.orderId}`);
      const exchangeRow = rows.get(`exchange:${state.orderId}`);
      if (!bookingRow || !exchangeRow) return null;
      const outboundRow = rows.get(`carrier-booking:${state.orderId}`);
      if (
        outboundRow &&
        requireBookingRow(outboundRow.value, outboundRow.expiresAt, outboundRow.key).id ===
          state.shipmentId
      )
        return null;
      const booking = requireExchangeBookingRow(
        bookingRow.value,
        bookingRow.expiresAt,
        bookingRow.key,
      );
      const exchange = requireExchangeRow(
        exchangeRow.value,
        exchangeRow.expiresAt,
        exchangeRow.key,
      );
      if (
        !exchangeTrackingMatchesBooking(state, booking, exchange) ||
        booking.confirmedAt === null ||
        booking.confirmedAt > booking.updatedAt ||
        booking.updatedAt > checkedAt ||
        exchange.destinationRevision !== booking.destinationRevision ||
        exchange.orderRevision > order.revision ||
        exchange.ownerSegment !== order.ownerSegment ||
        exchange.updatedAt > checkedAt
      )
        return null;
      return {
        orderId: state.orderId,
        exchangeId: exchange.id,
        shipmentId: state.shipmentId,
        status: state.status,
        occurredAt: state.occurredAt,
        updatedAt: state.updatedAt,
      };
    },
  );
}
