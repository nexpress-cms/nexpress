"use client";

import * as React from "react";
import { npFetch } from "../lib/api-client.js";
import { npDecodePluginActionResult } from "../lib/plugin-action-results.js";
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

type Phase = "review" | "submit";

export function useShopStaffReview<T extends { siteId: string; key: string }>({
  siteId,
  itemKey,
  reviewAction,
  isReview,
  disabled,
  reviewError,
  submitError = reviewError,
}: {
  siteId: string;
  itemKey: string;
  reviewAction: string;
  isReview: (data: unknown) => data is T;
  disabled: boolean;
  reviewError: string;
  submitError?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [review, setReview] = React.useState<T | null>(null);
  const [pending, setPending] = React.useState<Phase | null>(null);
  const [error, setError] = React.useState("");
  const flight = React.useRef<{ phase: Phase; controller: AbortController } | null>(null);
  React.useEffect(
    () => () => {
      flight.current?.controller.abort();
      flight.current = null;
    },
    [siteId, itemKey],
  );

  async function request(
    phase: Phase,
    action: string,
    body: unknown,
    receive: (data: unknown) => void,
  ) {
    if (disabled || flight.current) return;
    const controller = new AbortController();
    flight.current = { phase, controller };
    setPending(phase);
    setError("");
    try {
      const data = await postShopStaffAction(action, body, controller.signal);
      if (!controller.signal.aborted) receive(data);
    } catch {
      if (controller.signal.aborted) return;
      setReview(null);
      setError(phase === "review" ? reviewError : submitError);
    } finally {
      if (flight.current?.controller === controller) {
        flight.current = null;
        setPending(null);
      }
    }
  }

  function changeOpen(next: boolean) {
    if (next) {
      if (disabled || flight.current) return;
      setOpen(true);
      void request("review", reviewAction, { siteId, key: itemKey }, (data) => {
        if (!isReview(data) || data.siteId !== siteId || data.key !== itemKey)
          throw new Error("Invalid Shop review");
        setReview(data);
      });
    } else if (flight.current?.phase !== "submit") {
      flight.current?.controller.abort();
      flight.current = null;
      setPending(null);
      setReview(null);
      setOpen(false);
    }
  }

  function submit(action: string, body: unknown, receive: (data: unknown) => void) {
    if (!review || review.siteId !== siteId || review.key !== itemKey) return;
    void request("submit", action, body, (data) => {
      receive(data);
      setReview(null);
      setOpen(false);
    });
  }

  return { open, changeOpen, review, pending, error, submit };
}
