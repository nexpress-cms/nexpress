"use client";

import * as React from "react";
import {
  npIsShopReturnInventoryEvidence,
  npIsShopReturnInventoryResult,
  npIsShopReturnInventoryReview,
  npParseShopReturnInventoryKey,
  npShopReturnInventoryActions,
  npShopReturnReviewLimits,
  type NpShopReturnInventoryReview,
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
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { Textarea } from "../ui/textarea.js";
import { useShopStaffReview } from "./shop-staff-review.js";

function reconciliationEvidence(form: HTMLFormElement, review: NpShopReturnInventoryReview) {
  const fields = new FormData(form);
  const reason = fields.get("reason");
  const lines = [];
  for (const [index, line] of review.lines.entries()) {
    const raw = fields.get(`quantity-${index}`);
    if (typeof raw !== "string" || !/^\d+$/u.test(raw) || Number(raw) !== line.quantity)
      return null;
    lines.push({ lineKey: line.lineKey, quantity: line.quantity });
  }
  const evidence = { lines, reason: typeof reason === "string" ? reason.trim() : "" };
  return npIsShopReturnInventoryEvidence(evidence) ? evidence : null;
}

export function ShopReturnInventory({ siteId, itemKey }: { siteId: string; itemKey: string }) {
  const [recordedAt, setRecordedAt] = React.useState<string | null>(null);
  const [ready, setReady] = React.useState(false);
  const formId = React.useId();
  const { open, changeOpen, review, pending, error, submit } = useShopStaffReview({
    siteId,
    itemKey,
    reviewAction: npShopReturnInventoryActions.review,
    isReview: npIsShopReturnInventoryReview,
    disabled: recordedAt !== null,
    reviewError:
      "Could not load this return for reconciliation. Run Check now to refresh its status.",
    submitError: "Could not confirm reconciliation. Run Check now to see whether it was recorded.",
  });
  const target = npParseShopReturnInventoryKey(itemKey);
  if (!target) return null;
  const submitting = pending === "submit";

  function onOpenChange(next: boolean) {
    if (submitting) return;
    setReady(false);
    changeOpen(next);
  }

  function complete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || submitting) return;
    const evidence = reconciliationEvidence(event.currentTarget, review);
    if (!evidence) return;
    submit(
      npShopReturnInventoryActions.complete,
      { siteId, key: itemKey, revision: review.revision, ...evidence },
      (data) => {
        if (
          !npIsShopReturnInventoryResult(data) ||
          data.siteId !== siteId ||
          data.key !== itemKey ||
          data.revision !== review.revision
        )
          throw new Error("Invalid return inventory reconciliation");
        setRecordedAt(data.recordedAt);
      },
    );
  }

  return (
    <div className="space-y-1">
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-disabled={recordedAt !== null}
            aria-label={`${recordedAt ? "Reconciliation recorded for" : "Review inventory reconciliation for"} return ${target.returnId} on order ${target.orderId}`}
          >
            {recordedAt ? "Reconciliation recorded" : "Review inventory reconciliation"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record inventory reconciliation</DialogTitle>
            <DialogDescription>
              Compare each tracked return line with your stock records. After accounting for every
              requested unit, enter the quantities and how you reconciled them. Recording this check
              leaves catalog stock unchanged.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid gap-2 text-sm">
            <div>
              <dt>Order</dt>
              <dd className="break-all">{target.orderId}</dd>
            </div>
            <div>
              <dt>Return</dt>
              <dd className="break-all">{target.returnId}</dd>
            </div>
          </dl>
          <form
            className="min-w-0 space-y-3"
            onSubmit={complete}
            onChange={(event) =>
              setReady(
                review !== null && reconciliationEvidence(event.currentTarget, review) !== null,
              )
            }
          >
            {review && (
              <>
                {review.lines.map((line, index) => (
                  <fieldset
                    key={line.lineKey}
                    disabled={submitting}
                    className="min-w-0 space-y-1.5 border-t pt-1 text-sm"
                  >
                    <legend className="max-w-full pr-2 font-medium wrap-anywhere">
                      {line.productName}
                      {line.variantName && ` · ${line.variantName}`}
                      {line.variantSku && ` · SKU ${line.variantSku}`}
                    </legend>
                    <p className="text-xs text-muted-foreground wrap-anywhere">
                      Order line {line.lineKey}
                    </p>
                    <p>Requested quantity: {line.quantity}</p>
                    <Label htmlFor={`${formId}-quantity-${index}`}>Reconciled quantity</Label>
                    <Input
                      id={`${formId}-quantity-${index}`}
                      name={`quantity-${index}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={line.quantity}
                      step={1}
                      required
                      className="max-w-36"
                    />
                  </fieldset>
                ))}
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-reason`}>Reconciliation reason</Label>
                  <Textarea
                    id={`${formId}-reason`}
                    name="reason"
                    required
                    maxLength={npShopReturnReviewLimits.operatorNoteLength}
                    disabled={submitting}
                    aria-describedby={`${formId}-reason-help`}
                  />
                  <p id={`${formId}-reason-help`} className="text-xs text-muted-foreground">
                    Describe the stock records you checked and any adjustment already made. Omit
                    personal information.
                  </p>
                </div>
              </>
            )}
            <p role="status" className="text-sm empty:hidden">
              {pending === "review"
                ? "Reading tracked return items…"
                : submitting
                  ? "Recording reconciliation…"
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
                <Button type="submit" disabled={!ready} aria-disabled={!ready || submitting}>
                  Record reconciliation
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <p role="status" className="text-sm empty:hidden">
        {recordedAt && (
          <>
            Reconciliation recorded at{" "}
            <time dateTime={recordedAt}>{new Date(recordedAt).toLocaleString()}</time>. Run Check
            now to refresh this item.
          </>
        )}
      </p>
    </div>
  );
}
