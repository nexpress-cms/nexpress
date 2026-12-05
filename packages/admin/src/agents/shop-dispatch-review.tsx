"use client";

import * as React from "react";
import {
  npIsShopDispatchReview,
  npShopDispatchReviewActions,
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
}: {
  siteId: string;
  itemKey: string;
  orderId: string;
  href: string;
}) {
  const [started, setStarted] = React.useState(false);
  const { open, changeOpen, review, pending, error, submit } = useShopStaffReview({
    siteId,
    itemKey,
    reviewAction: npShopDispatchReviewActions.review,
    isReview: npIsShopDispatchReview,
    disabled: false,
    reviewError: "Could not read the current fulfillment status for this order.",
    submitError: "Could not confirm whether preparation started. Reload the order status.",
  });

  function start() {
    if (!review?.canStart || pending) return;
    submit(
      npShopDispatchReviewActions.start,
      { siteId, key: itemKey, revision: review.revision },
      (result) => {
        if (
          !npIsShopDispatchReview(result) ||
          result.siteId !== siteId ||
          result.key !== itemKey ||
          result.status !== "processing" ||
          result.revision !== review.revision + 1
        )
          throw new Error("Invalid fulfillment transition");
        setStarted(true);
      },
    );
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) setStarted(false);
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
                ? "Starting preparation…"
                : review && `Current status: ${statusNames[review.status]}.`}
          </p>
          {review?.status === "awaiting" && (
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
            {review?.canStart && (
              <Button type="button" disabled={pending !== null} onClick={start}>
                Start preparation
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p role="status" aria-atomic="true" className="text-sm empty:hidden">
        {started && "Preparation started. Run Check now to update the report."}
      </p>
    </>
  );
}
