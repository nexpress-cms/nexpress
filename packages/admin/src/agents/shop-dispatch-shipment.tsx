"use client";

import * as React from "react";
import type { NpShopDispatchShipmentReview } from "@nexpress/core/agent-contract";
import { Button } from "../ui/button.js";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";

const bookingStatuses: Record<
  NonNullable<NpShopDispatchShipmentReview["booking"]>["status"],
  string
> = {
  pending: "Pending carrier confirmation",
  "provider-confirmed": "Carrier confirmed, awaiting completion in Shop",
  "manual-review": "Requires staff review",
};

const guidance = {
  prepare: "Starting preparation moves this order to processing.",
  "carrier-workflow": "Open the Shop fulfillment list to review carrier booking eligibility.",
  "payment-review": "Review the order’s payment, refund, or dispute in Shop before continuing.",
  "packing-review": "Check the order’s packing work and parcels in Shop before continuing.",
  "carrier-booking": "Review the existing carrier booking for this order before continuing.",
  closed: "Run Check now to update this item in the report.",
} satisfies Record<Exclude<NpShopDispatchShipmentReview["nextStep"], "manual-shipment">, string>;

export function ShopDispatchShipment({
  review,
  onRecord,
  pending,
}: {
  review: NpShopDispatchShipmentReview;
  onRecord?: (carrier: string, trackingNumber: string) => void;
  pending: boolean;
}) {
  const id = React.useId();
  function record(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !onRecord || review.nextStep !== "manual-shipment") return;
    const values = new FormData(event.currentTarget);
    const carrier = values.get("carrier");
    const tracking = values.get("trackingNumber");
    if (
      values.get("confirmed") === "on" &&
      typeof carrier === "string" &&
      typeof tracking === "string" &&
      carrier.trim() &&
      tracking.trim()
    )
      onRecord(carrier.trim(), tracking.trim());
  }
  return (
    <>
      {review.nextStep === "manual-shipment" ? (
        onRecord ? (
          <form className="space-y-3" onSubmit={record}>
            <div className="grid gap-1">
              <Label htmlFor={id + "-carrier"}>Carrier</Label>
              <Input
                id={id + "-carrier"}
                name="carrier"
                maxLength={80}
                required
                pattern=".*\S.*"
                disabled={pending}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor={id + "-tracking"}>Tracking number</Label>
              <Input
                id={id + "-tracking"}
                name="trackingNumber"
                maxLength={120}
                required
                pattern=".*\S.*"
                disabled={pending}
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="confirmed"
                required
                disabled={pending}
                className="mt-1"
              />
              I confirm the goods have shipped. Recording shipment permanently deletes the retained
              customer and shipping details for this order.
            </label>
            <Button type="submit" disabled={pending}>
              Record shipment
            </Button>
          </form>
        ) : (
          <p className="text-sm">Open the Shop fulfillment list to record this shipment.</p>
        )
      ) : (
        <p className="text-sm">{guidance[review.nextStep]}</p>
      )}
      {review.booking && (
        <details className="text-sm">
          <summary className="w-fit cursor-pointer underline">View carrier booking</summary>
          <dl className="mt-2 grid gap-2">
            <div>
              <dt>Shipment ID</dt>
              <dd className="break-all">{review.booking.shipmentId}</dd>
            </div>
            <div>
              <dt>Booking status</dt>
              <dd>{bookingStatuses[review.booking.status]}</dd>
            </div>
          </dl>
        </details>
      )}
    </>
  );
}
