"use client";

import * as React from "react";
import {
  npIsShopDisputeReview,
  npShopDisputeReviewActions,
  type NpShopDisputeReview,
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

function displayName(code: string) {
  return code[0].toUpperCase() + code.slice(1).replace(/[-_]/g, " ");
}

const holdDescriptions = {
  blocked: "A payment dispute blocks fulfillment and refunds for this order.",
  cleared: "The payment dispute hold is clear for this order.",
  unknown: "Needs confirmation. Check the order’s dispute evidence before fulfillment or a refund.",
} satisfies Record<NpShopDisputeReview["orderHold"], string>;

export function ShopDisputeEvidence({ review }: { review: NpShopDisputeReview }) {
  const { dispute, orderHold, otherBlockers } = review;
  return (
    <div className="space-y-4 text-sm">
      {dispute ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          <dt className="font-medium">Current status</dt>
          <dd>{displayName(dispute.status)}</dd>
          <dt className="font-medium">Reason</dt>
          <dd>{displayName(dispute.reason)}</dd>
          <dt className="font-medium">Last verified update</dt>
          <dd>
            <time dateTime={dispute.updatedAt}>{new Date(dispute.updatedAt).toLocaleString()}</time>
          </dd>
        </dl>
      ) : (
        <p>Current evidence for this dispute is unavailable.</p>
      )}
      <div>
        <h3 className="font-medium">Order hold</h3>
        <p>{holdDescriptions[orderHold]}</p>
      </div>
      {otherBlockers.length > 0 && (
        <div>
          <h3 className="font-medium">Other disputes holding this order</h3>
          <ul className="list-disc pl-5">
            {otherBlockers.map((blocker, index) => (
              <li key={index}>
                {displayName(blocker.status)} ({displayName(blocker.reason)})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ShopDisputeReview({
  siteId,
  itemKey,
  orderLabel,
  title,
}: {
  siteId: string;
  itemKey: string;
  orderLabel: string;
  title: string;
}) {
  const { open, changeOpen, review, pending, error } = useShopStaffReview<NpShopDisputeReview>({
    siteId,
    itemKey,
    reviewAction: npShopDisputeReviewActions.review,
    isReview: (data): data is NpShopDisputeReview =>
      npIsShopDisputeReview(data) && `Order ${data.orderId}` === orderLabel,
    disabled: false,
    reviewError: "Could not read current evidence for this dispute.",
  });
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <h5 className="font-semibold">
        <DialogTrigger asChild>
          <button type="button" className="text-left underline wrap-anywhere">
            <span className="sr-only">Review </span>
            {title} · {orderLabel}
          </button>
        </DialogTrigger>
      </h5>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{orderLabel}</DialogDescription>
        </DialogHeader>
        <p role="status" className="text-sm empty:hidden">
          {pending && "Reading current dispute evidence…"}
          {review && (
            <span className="sr-only">
              {review.dispute ? "Dispute evidence loaded." : "Dispute evidence needs confirmation."}
            </span>
          )}
        </p>
        {review && <ShopDisputeEvidence review={review} />}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => changeOpen(false)}>
            Close
          </Button>
          {error && (
            <Button type="button" onClick={() => changeOpen(true)}>
              Reload dispute evidence
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
