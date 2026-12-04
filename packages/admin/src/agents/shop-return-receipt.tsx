"use client";

import * as React from "react";
import {
  npIsShopReturnReceiptResult,
  npIsShopReturnReceiptReview,
  npParseShopReturnReceiptKey,
  npShopReturnReceiptActions,
  npShopReturnReviewLimits,
  type NpShopReturnReceiptResult,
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

const inventoryMessages: Record<NpShopReturnReceiptResult["inventoryOutcome"], string> = {
  restocked: "Shop restored the tracked units to inventory.",
  "not-required": "These units did not require a stock adjustment.",
  "manual-required":
    "Shop could not restore inventory. Run Check now to track the manual stock check.",
};

export function ShopReturnReceipt({ siteId, itemKey }: { siteId: string; itemKey: string }) {
  const [outcome, setOutcome] = React.useState<
    NpShopReturnReceiptResult["inventoryOutcome"] | null
  >(null);
  const [allUnitsReceived, setAllUnitsReceived] = React.useState(false);
  const noteId = React.useId();
  const { open, changeOpen, review, pending, error, submit } = useShopStaffReview({
    siteId,
    itemKey,
    reviewAction: npShopReturnReceiptActions.review,
    isReview: npIsShopReturnReceiptReview,
    disabled: outcome !== null,
    reviewError:
      "Could not load the approved return for this store. Run Check now to refresh its status.",
    submitError:
      "Could not confirm warehouse receipt. Run Check now to see whether the receipt was recorded.",
  });
  const target = npParseShopReturnReceiptKey(itemKey);
  if (!target) return null;
  const submitting = pending === "submit";

  function onOpenChange(next: boolean) {
    if (submitting) return;
    setAllUnitsReceived(false);
    changeOpen(next);
  }

  function receive(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || !allUnitsReceived || submitting) return;
    const note = new FormData(event.currentTarget).get("operatorNote");
    submit(
      npShopReturnReceiptActions.receive,
      {
        siteId,
        key: itemKey,
        revision: review.revision,
        allUnitsReceived,
        operatorNote: typeof note === "string" ? note.trim() || null : null,
      },
      (data) => {
        if (
          !npIsShopReturnReceiptResult(data) ||
          data.siteId !== siteId ||
          data.key !== itemKey ||
          data.revision !== review.revision + 1
        )
          throw new Error("Invalid Shop return receipt");
        setOutcome(data.inventoryOutcome);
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
            aria-disabled={outcome !== null}
            aria-label={`${outcome ? "Receipt recorded for" : "Review warehouse receipt for"} return ${target.returnId} on order ${target.orderId}`}
          >
            {outcome ? "Receipt recorded" : "Review warehouse receipt"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record warehouse receipt</DialogTitle>
            <DialogDescription>
              Match the returned goods against the approved quantities before recording receipt.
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
          <form onSubmit={receive} className="min-w-0 space-y-3">
            {review && (
              <>
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Approved return items</caption>
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col" className="pl-2 text-right">
                        Requested quantity
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {review.lines.map((line) => (
                      <tr key={line.lineKey} className="border-t align-top">
                        <th scope="row" className="py-2 font-normal wrap-anywhere">
                          <span className="block font-medium">{line.productName}</span>
                          {line.variantName && <span className="block">{line.variantName}</span>}
                          {line.variantSku && <span className="block">SKU {line.variantSku}</span>}
                          <span className="block text-xs text-muted-foreground">
                            Order line {line.lineKey}
                          </span>
                        </th>
                        <td className="py-2 pl-2 text-right tabular-nums">{line.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={allUnitsReceived}
                    required
                    disabled={submitting}
                    onChange={(event) => setAllUnitsReceived(event.target.checked)}
                  />
                  I confirm the warehouse physically received the full requested quantity of every
                  item listed.
                </label>
                <div className="grid gap-1">
                  <Label htmlFor={noteId}>Warehouse note (optional)</Label>
                  <Textarea
                    id={noteId}
                    name="operatorNote"
                    maxLength={npShopReturnReviewLimits.operatorNoteLength}
                    disabled={submitting}
                  />
                </div>
              </>
            )}
            <p role="status" className="text-sm empty:hidden">
              {pending === "review"
                ? "Reading approved return items…"
                : submitting
                  ? "Recording warehouse receipt…"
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
                  disabled={!allUnitsReceived}
                  aria-disabled={!allUnitsReceived || submitting}
                >
                  Confirm receipt
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <p role="status" aria-atomic="true" className="text-sm empty:hidden">
        {outcome && `Warehouse receipt recorded. ${inventoryMessages[outcome]}`}
      </p>
    </div>
  );
}
