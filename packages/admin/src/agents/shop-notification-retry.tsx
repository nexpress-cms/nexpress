"use client";

import {
  npIsShopNotificationRetryQueued,
  npIsShopNotificationRetryReview,
  npParseShopNotificationCheckKey,
  npShopNotificationRetryActions,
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

export function ShopNotificationRetry({
  siteId,
  itemKey,
  queuedKeys,
  onQueued,
}: {
  siteId: string;
  itemKey: string;
  queuedKeys: readonly string[];
  onQueued: (key: string) => void;
}) {
  const target = npParseShopNotificationCheckKey(itemKey);
  const queued =
    target !== null &&
    queuedKeys.some((key) =>
      key.startsWith(`notification:${target.orderId}:${target.kind}:${target.eventId}:`),
    );
  const { open, changeOpen, review, pending, error, submit } = useShopStaffReview({
    siteId,
    itemKey,
    reviewAction: npShopNotificationRetryActions.review,
    isReview: npIsShopNotificationRetryReview,
    disabled: queued,
    reviewError:
      "This notification could not be reviewed for this store. Run Check now to refresh its status.",
    submitError:
      "Could not confirm whether this notification was queued. Run Check now to verify its current state before another retry.",
  });
  if (!target) return null;
  const { orderId, eventId, kind, channel } = target;

  function queueRetry() {
    if (!review) return;
    submit(
      npShopNotificationRetryActions.retry,
      { siteId, key: itemKey, version: review.version },
      (data) => {
        if (
          !npIsShopNotificationRetryQueued(data) ||
          data.siteId !== siteId ||
          data.key !== itemKey
        )
          throw new Error("Invalid queued notification");
        onQueued(itemKey);
      },
    );
  }

  return (
    <div className="space-y-1">
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={queued}
            aria-label={`${queued ? "Retry queued" : "Review retry"} for ${kind} on order ${orderId}, ${channel}`}
          >
            {queued ? "Retry queued" : "Review retry"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review order notification retry</DialogTitle>
            <DialogDescription>Confirm which channels to retry for this event.</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-2 text-sm">
            <div>
              <dt>Order</dt>
              <dd className="break-all">{orderId}</dd>
            </div>
            <div>
              <dt>Event</dt>
              <dd className="break-all">
                {kind} · {eventId}
              </dd>
            </div>
            {review && (
              <>
                <div>
                  <dt>Failed attempts</dt>
                  <dd>{review.attempts}</dd>
                </div>
                <div>
                  <dt>Channels to retry</dt>
                  <dd>
                    {review.channels
                      .map((name) => (name === "email" ? "Email" : "Inbox"))
                      .join(", ")}
                  </dd>
                </div>
              </>
            )}
          </dl>
          {review?.channels.includes("email") && (
            <p className="text-sm">
              Check the previous email delivery before confirming. If it already reached the
              recipient, a retry can send a duplicate.
            </p>
          )}
          <p role="status" className="text-sm empty:hidden">
            {pending === "review"
              ? "Reading current delivery status…"
              : pending === "submit"
                ? "Queuing retry…"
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
              disabled={pending === "submit"}
              onClick={() => changeOpen(false)}
            >
              {error ? "Close" : "Cancel"}
            </Button>
            {review && (
              <Button type="button" aria-disabled={pending === "submit"} onClick={queueRetry}>
                Queue retry
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {queuedKeys.includes(itemKey) && (
        <p role="status" className="text-sm">
          Queued for the delivery worker. Check again to confirm the outcome.
        </p>
      )}
    </div>
  );
}
