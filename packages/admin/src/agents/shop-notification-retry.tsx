"use client";

import * as React from "react";
import {
  npIsShopNotificationRetryQueued,
  npIsShopNotificationRetryReview,
  npParseShopNotificationCheckKey,
  npShopNotificationRetryActions,
  type NpShopNotificationRetryReview,
} from "@nexpress/core/agent-contract";
import { npFetch } from "../lib/api-client.js";
import { npDecodePluginActionResult } from "../lib/plugin-action-results.js";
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
import { responseError } from "./agent-studio-api.js";

export async function postShopStaffAction(action: string, body: unknown, signal: AbortSignal) {
  const response = await npFetch(`/api/plugins/shop/actions/${encodeURIComponent(action)}`, {
    method: "POST",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await responseError(response);
  const result = npDecodePluginActionResult(await response.json(), "action");
  if (!result.ok) throw new Error("Shop action unavailable");
  return result.data;
}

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
  const [open, setOpen] = React.useState(false);
  const [review, setReview] = React.useState<NpShopNotificationRetryReview | null>(null);
  const [pending, setPending] = React.useState<"review" | "retry" | null>(null);
  const [error, setError] = React.useState("");
  const flight = React.useRef<AbortController | null>(null);
  React.useEffect(
    () => () => {
      flight.current?.abort();
      flight.current = null;
    },
    [siteId, itemKey],
  );

  const target = npParseShopNotificationCheckKey(itemKey);
  if (!target) return null;
  const { orderId, eventId, kind, channel } = target;
  const eventPrefix = `notification:${orderId}:${kind}:${eventId}:`;
  const queued = queuedKeys.some((key) => key.startsWith(eventPrefix));

  async function request(confirmation?: NpShopNotificationRetryReview) {
    if (queued || flight.current) return;
    const operation = confirmation ? "retry" : "review";
    const controller = new AbortController();
    flight.current = controller;
    setPending(operation);
    setError("");
    try {
      const body = confirmation
        ? { siteId, key: itemKey, version: confirmation.version }
        : { siteId, key: itemKey };
      const data = await postShopStaffAction(
        npShopNotificationRetryActions[operation],
        body,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      if (operation === "retry") {
        if (
          !npIsShopNotificationRetryQueued(data) ||
          data.siteId !== siteId ||
          data.key !== itemKey
        )
          throw new Error("Invalid queued notification");
        onQueued(itemKey);
        setOpen(false);
      } else {
        if (
          !npIsShopNotificationRetryReview(data) ||
          data.siteId !== siteId ||
          data.key !== itemKey ||
          !data.channels.includes(channel)
        )
          throw new Error("Invalid notification review");
        setReview(data);
      }
    } catch {
      if (controller.signal.aborted) return;
      setReview(null);
      setError(
        confirmation
          ? "Could not confirm whether this notification was queued. Run Check now to verify its current state before another retry."
          : "This notification could not be reviewed for this store. Run Check now to refresh its status.",
      );
    } finally {
      if (flight.current === controller) {
        flight.current = null;
        setPending(null);
      }
    }
  }

  function changeOpen(next: boolean) {
    if (next) {
      if (queued || flight.current) return;
      setOpen(true);
      void request();
    } else if (pending !== "retry") {
      flight.current?.abort();
      flight.current = null;
      setPending(null);
      setReview(null);
      setOpen(false);
    }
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
              : pending === "retry"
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
              disabled={pending === "retry"}
              onClick={() => changeOpen(false)}
            >
              {error ? "Close" : "Cancel"}
            </Button>
            {review && (
              <Button
                type="button"
                aria-disabled={pending === "retry"}
                onClick={() => void request(review)}
              >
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
