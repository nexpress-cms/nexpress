import type { ReactNode } from "react";
import type { NpShopCheckItem } from "@nexpress/core/agent-contract";

export function ShopObservationComparison({
  item,
  savedStatus,
  currentHeading,
  children,
  error,
}: {
  item: NpShopCheckItem;
  savedStatus: string;
  currentHeading: string;
  children: ReactNode;
  error: string;
}) {
  return (
    <div className="grid gap-4 text-sm sm:grid-cols-2">
      <div className="min-w-0 space-y-1">
        <h3 className="font-semibold">Saved observation</h3>
        <p>{savedStatus}</p>
        <p>{item.evidence}</p>
        <p>
          Last observed{" "}
          <time dateTime={item.observedAt}>{new Date(item.observedAt).toLocaleString()}</time>
        </p>
      </div>
      <div className="min-w-0 space-y-1">
        <h3 className="font-semibold">{currentHeading}</h3>
        <div role="status" aria-atomic="true">
          {children}
        </div>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
