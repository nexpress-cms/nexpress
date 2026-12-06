"use client";

import {
  npIsShopRefundReview,
  npShopRefundReviewActions,
  type NpShopCheckItem,
  type NpShopRefundReview,
  type NpShopRefundSubject,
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
import { ShopObservationComparison } from "./shop-observation-comparison.js";
import { useShopStaffReview } from "./shop-staff-review.js";

const refundStatuses = {
  pending: "Awaiting payment provider confirmation",
  "provider-confirmed": "Provider confirmed · awaiting completion in Shop",
  "manual-review": "Staff review required",
  refunded: "Refund completed in Shop",
} satisfies Record<NonNullable<NpShopRefundReview["current"]>["status"], string>;

export function ShopRefundEvidence({
  item,
  savedStatus,
  current,
  error,
}: {
  item: NpShopCheckItem;
  savedStatus: string;
  current: NpShopRefundReview["current"] | undefined;
  error: string;
}) {
  return (
    <ShopObservationComparison
      item={item}
      savedStatus={savedStatus}
      currentHeading="Current refund status"
      error={error}
    >
      {current && (
        <>
          <p>{refundStatuses[current.status]}</p>
          <p>
            Last updated{" "}
            <time dateTime={current.updatedAt}>{new Date(current.updatedAt).toLocaleString()}</time>
          </p>
        </>
      )}
      {current === null && (
        <p>
          Needs confirmation. The saved refund could not be verified against current Shop records.
        </p>
      )}
      {current === undefined && !error && <p>Reading the refund record…</p>}
    </ShopObservationComparison>
  );
}

export function ShopRefundReview({
  siteId,
  item,
  refund,
  savedStatus,
}: {
  siteId: string;
  item: NpShopCheckItem;
  refund: NpShopRefundSubject;
  savedStatus: string;
}) {
  const { open, changeOpen, review, error } = useShopStaffReview<NpShopRefundReview>({
    siteId,
    itemKey: item.key,
    reviewAction: npShopRefundReviewActions.review,
    isReview: npIsShopRefundReview,
    disabled: false,
    reviewError: "Could not load the current refund record.",
  });
  const title = refund.kind === "full" ? "Full refund" : "Return partial refund";
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <h5 className="font-semibold">
        <DialogTrigger asChild>
          <button type="button" className="text-left wrap-anywhere">
            <span className="sr-only">Review </span>
            <span className="block underline">
              {title} · {item.label}
            </span>{" "}
            <span className="block text-xs font-normal">Refund {refund.refundId}</span>
          </button>
        </DialogTrigger>
      </h5>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {item.label}
            <br />
            {refund.kind === "partial" && (
              <>
                Return {refund.returnId}
                <br />
              </>
            )}
            Refund {refund.refundId}
          </DialogDescription>
        </DialogHeader>
        <ShopRefundEvidence
          item={item}
          savedStatus={savedStatus}
          current={review?.current}
          error={error}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => changeOpen(false)}>
            Close
          </Button>
          {error && (
            <Button type="button" onClick={() => changeOpen(true)}>
              Reload refund record
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
