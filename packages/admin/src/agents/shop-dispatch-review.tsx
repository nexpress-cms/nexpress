"use client";

import * as React from "react";
import {
  npIsShopDispatchReview,
  npIsShopDispatchShipmentReview,
  npShopDispatchReviewActions,
  npShopDispatchShipmentActions,
  type NpShopDispatchReview,
} from "@nexpress/core/agent-contract";
import { Button } from "../ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog.js";
import { useShopStaffReview } from "./shop-staff-review.js";
import { ShopDispatchShipment } from "./shop-dispatch-shipment.js";

const statusNames: Record<NpShopDispatchReview["status"], string> = {
  awaiting: "Awaiting fulfillment",
  processing: "Processing for shipment",
  shipped: "Shipped",
  cancelled: "Cancelled",
};

export function ShopDispatchReview({
  siteId,
  itemKey,
  orderId,
  href,
  canPrepare,
  shipment,
}: {
  siteId: string;
  itemKey: string;
  orderId: string;
  href: string;
  canPrepare: boolean;
  shipment?: { manual: boolean };
}) {
  const [resultMessage, setResultMessage] = React.useState("");
  const { open, changeOpen, review, pending, error, submit } =
    useShopStaffReview<NpShopDispatchReview>({
      siteId,
      itemKey,
      reviewAction: shipment
        ? npShopDispatchShipmentActions.review
        : npShopDispatchReviewActions.review,
      isReview: shipment ? npIsShopDispatchShipmentReview : npIsShopDispatchReview,
      disabled: false,
      reviewError: "Could not read the current fulfillment status for this order.",
      submitError: "Could not confirm the update to this order. Reload the order status.",
    });
  const details = shipment && npIsShopDispatchShipmentReview(review) ? review : null;

  function update(fields?: { carrier: string; trackingNumber: string; confirmed: true }) {
    if (!review || pending) return;
    if (fields && (!shipment?.manual || details?.nextStep !== "manual-shipment")) return;
    if (!fields && (!review.canStart || !canPrepare)) return;
    const status = fields ? "shipped" : "processing";
    submit(
      status === "processing"
        ? npShopDispatchReviewActions.start
        : npShopDispatchShipmentActions.ship,
      { siteId, key: itemKey, revision: review.revision, ...fields },
      (result) => {
        if (
          !npIsShopDispatchReview(result) ||
          result.siteId !== siteId ||
          result.key !== itemKey ||
          result.status !== status ||
          result.revision !== review.revision + 1
        )
          throw new Error("Invalid fulfillment transition");
        setResultMessage(
          status === "processing"
            ? "Preparation started. Run Check now to update the report."
            : "Shipment recorded. Run Check now to update the report.",
        );
      },
    );
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) setResultMessage("");
          changeOpen(next);
        }}
      >
        <h5 className="font-semibold">
          <DialogTrigger asChild>
            <button
              type="button"
              className="text-left underline wrap-anywhere"
              aria-label={`Review dispatch for order ${orderId}`}
            >
              Order {orderId}
            </button>
          </DialogTrigger>
        </h5>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review dispatch</DialogTitle>
            <DialogDescription className="wrap-anywhere">Order {orderId}</DialogDescription>
          </DialogHeader>
          <p role="status" className="text-sm">
            {pending === "review"
              ? "Reading current fulfillment status…"
              : pending === "submit"
                ? "Updating fulfillment…"
                : review && `Current status: ${statusNames[review.status]}.`}
          </p>
          {details && (
            <ShopDispatchShipment
              review={details}
              pending={pending !== null}
              onRecord={
                shipment?.manual
                  ? (carrier, trackingNumber) =>
                      update({ carrier, trackingNumber, confirmed: true })
                  : undefined
              }
            />
          )}
          {!details && review?.status === "awaiting" && (
            <p className="text-sm">
              {review.canStart
                ? "Starting preparation moves this order to processing."
                : "Preparation is currently unavailable for this order."}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {pending === null && (
            <a href={href} className="w-fit text-sm underline">
              Open Shop fulfillment list
            </a>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending === "submit"}
              onClick={() => changeOpen(false)}
            >
              Close
            </Button>
            {error && (
              <Button type="button" onClick={() => changeOpen(true)}>
                Reload order status
              </Button>
            )}
            {canPrepare && review?.canStart && (
              <Button type="button" disabled={pending !== null} onClick={() => update()}>
                Start preparation
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p role="status" aria-atomic="true" className="text-sm empty:hidden">
        {resultMessage}
      </p>
    </>
  );
}
