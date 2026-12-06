"use client";

import {
  npIsShopDeliveryReview,
  npShopDeliveryReviewActions,
  type NpShopCheckItem,
  type NpShopDeliveryReview,
  type NpShopDeliverySubject,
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

const carrierStatuses = {
  exception: "Delivery exception",
  "in-transit": "In transit",
  "out-for-delivery": "Out for delivery",
  delivered: "Delivered",
} satisfies Record<NonNullable<NpShopDeliveryReview["current"]>["status"], string>;

export function ShopDeliveryEvidence({
  item,
  savedStatus,
  current,
  error,
}: {
  item: NpShopCheckItem;
  savedStatus: string;
  current: NpShopDeliveryReview["current"] | undefined;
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
        <h3 className="font-semibold">Current carrier evidence</h3>
        <div role="status" aria-atomic="true">
          {current && (
            <>
              <p>{carrierStatuses[current.status]}</p>
              <p>
                Carrier event{" "}
                <time dateTime={current.occurredAt}>
                  {new Date(current.occurredAt).toLocaleString()}
                </time>
              </p>
            </>
          )}
          {current === null && (
            <p>Needs confirmation. Current tracking for this shipment could not be verified.</p>
          )}
          {current === undefined && !error && <p>Reading current tracking…</p>}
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

export function ShopDeliveryReview({
  siteId,
  item,
  shipment,
  savedStatus,
}: {
  siteId: string;
  item: NpShopCheckItem;
  shipment: NpShopDeliverySubject;
  savedStatus: string;
}) {
  const { open, changeOpen, review, error } = useShopStaffReview<NpShopDeliveryReview>({
    siteId,
    itemKey: item.key,
    reviewAction: npShopDeliveryReviewActions.review,
    isReview: npIsShopDeliveryReview,
    disabled: false,
    reviewError: "Could not load current tracking for this shipment.",
  });
  const title = {
    deliveries: "Outbound shipment",
    returnDeliveries: "Return shipment",
    exchangeDeliveries: "Replacement shipment",
  }[shipment.source];
  const shipmentId =
    shipment.source === "returnDeliveries" ? shipment.logisticsId : shipment.shipmentId;
  const caseLabel =
    shipment.source === "returnDeliveries"
      ? `Return ${shipment.returnId}`
      : shipment.source === "exchangeDeliveries"
        ? `Exchange ${shipment.exchangeId}`
        : null;
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <h5 className="font-semibold">
        <DialogTrigger asChild>
          <button type="button" className="text-left wrap-anywhere">
            <span className="sr-only">Review {title.toLowerCase()} · </span>
            <span className="block underline">{item.label}</span>{" "}
            <span className="block text-xs font-normal">Shipment {shipmentId}</span>
          </button>
        </DialogTrigger>
      </h5>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {item.label}
            {caseLabel && (
              <>
                <br />
                {caseLabel}
              </>
            )}
            <br />
            Shipment {shipmentId}
          </DialogDescription>
        </DialogHeader>
        <ShopDeliveryEvidence
          item={item}
          savedStatus={savedStatus}
          current={review?.current}
          error={error}
        />
        {shipment.source === "returnDeliveries" && review?.current?.status === "delivered" && (
          <p className="text-sm">
            Carrier delivery recorded. Staff confirm warehouse receipt separately.
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => changeOpen(false)}>
            Close
          </Button>
          {error && (
            <Button type="button" onClick={() => changeOpen(true)}>
              Retry tracking
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
