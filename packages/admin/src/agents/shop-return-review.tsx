"use client";

import * as React from "react";
import {
  npIsShopReturnDecisionResult,
  npIsShopReturnReview,
  npParseShopReturnReviewKey,
  npShopReturnReviewActions,
  npShopReturnReviewLimits,
  type NpShopReturnReview,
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
import { Label } from "../ui/label.js";
import { Textarea } from "../ui/textarea.js";
import { useShopStaffReview } from "./shop-staff-review.js";

const reasonNames: Record<NpShopReturnReview["reason"], string> = {
  damaged: "Damaged",
  defective: "Defective",
  "wrong-item": "Wrong item",
  "changed-mind": "Changed mind",
  other: "Other",
};

export function ShopReturnReview({ siteId, itemKey }: { siteId: string; itemKey: string }) {
  const [outcome, setOutcome] = React.useState<"approved" | "rejected" | null>(null);
  const [decision, setDecision] = React.useState<"approve" | "reject" | null>(null);
  const [note, setNote] = React.useState("");
  const noteId = React.useId();
  const { open, changeOpen, review, pending, error, submit } = useShopStaffReview({
    siteId,
    itemKey,
    reviewAction: npShopReturnReviewActions.review,
    isReview: npIsShopReturnReview,
    disabled: outcome !== null,
    reviewError:
      "This return could not be reviewed for this store. Run Check now to refresh its status.",
    submitError:
      "Could not confirm the decision. Run Check now to see the current return status before trying again.",
  });
  const target = npParseShopReturnReviewKey(itemKey);
  if (!target) return null;
  const { orderId, returnId } = target;
  const submitting = pending === "submit";
  const operatorNote = note.trim() || null;
  const ready = decision !== null && (decision !== "reject" || operatorNote !== null);

  function decide(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || !decision || !ready || submitting) return;
    const expected = decision === "approve" ? "approved" : "rejected";
    submit(
      npShopReturnReviewActions.decide,
      { siteId, key: itemKey, revision: review.revision, decision, operatorNote },
      (data) => {
        if (
          !npIsShopReturnDecisionResult(data) ||
          data.siteId !== siteId ||
          data.key !== itemKey ||
          data.revision !== review.revision + 1 ||
          data.status !== expected
        )
          throw new Error("Invalid return decision");
        setOutcome(data.status);
        setNote("");
      },
    );
  }

  function onOpenChange(next: boolean) {
    if (!next && submitting) return;
    setNote("");
    setDecision(null);
    changeOpen(next);
  }

  return (
    <div className="space-y-1">
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-disabled={outcome !== null}
            aria-label={`${outcome ? "Return " + outcome : "Review return"} ${returnId} on order ${orderId}`}
          >
            {outcome ? `Return ${outcome}` : "Review return"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review return request</DialogTitle>
            <DialogDescription>
              Approved returns move to warehouse receipt tracking.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid gap-2 text-sm">
            <div>
              <dt>Order</dt>
              <dd className="break-all">{orderId}</dd>
            </div>
            <div>
              <dt>Return</dt>
              <dd className="break-all">{returnId}</dd>
            </div>
            {review && (
              <>
                <div>
                  <dt>Return reason</dt>
                  <dd>{reasonNames[review.reason]}</dd>
                </div>
                {review.detail && (
                  <div>
                    <dt>Customer’s request detail</dt>
                    <dd className="whitespace-pre-wrap wrap-anywhere">{review.detail}</dd>
                  </div>
                )}
                <div>
                  <dt>Units requested</dt>
                  <dd>{review.units}</dd>
                </div>
              </>
            )}
          </dl>
          <form onSubmit={decide} className="space-y-3">
            {review && (
              <>
                <fieldset disabled={submitting}>
                  <legend className="text-sm font-medium">Decision</legend>
                  <div className="mt-1 flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="decision"
                        checked={decision === "approve"}
                        onChange={() => setDecision("approve")}
                      />
                      Approve return
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="decision"
                        checked={decision === "reject"}
                        onChange={() => setDecision("reject")}
                      />
                      Reject return
                    </label>
                  </div>
                </fieldset>
                {decision && (
                  <div className="grid gap-1">
                    <Label htmlFor={noteId}>
                      {decision === "reject"
                        ? "Reason for rejection (required)"
                        : "Operations note (optional)"}
                    </Label>
                    <Textarea
                      id={noteId}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      maxLength={npShopReturnReviewLimits.operatorNoteLength}
                      required={decision === "reject"}
                      disabled={submitting}
                    />
                  </div>
                )}
              </>
            )}
            <p role="status" className="text-sm empty:hidden">
              {pending === "review"
                ? "Reading current return request…"
                : submitting
                  ? "Recording decision…"
                  : ""}
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                {error ? "Close" : "Cancel"}
              </Button>
              {review && (
                <Button
                  type="submit"
                  variant={decision === "reject" ? "destructive" : "default"}
                  disabled={!ready}
                  aria-disabled={!ready || submitting}
                >
                  {decision === "approve"
                    ? "Confirm approval"
                    : decision === "reject"
                      ? "Confirm rejection"
                      : "Confirm decision"}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <p role="status" aria-atomic="true" className="text-sm">
        {outcome === "approved"
          ? "Return approved. Run Check now to track warehouse receipt."
          : outcome === "rejected"
            ? "Return rejected. Run Check now to see the closed review."
            : ""}
      </p>
    </div>
  );
}
