"use client";

import * as React from "react";
import {
  npIsShopCheckSettings,
  npIsShopCheckState,
  npIsShopReplenishmentPlan,
  npParseShopDeliverySubject,
  npParseShopDispatchKey,
  npParseShopRefundKey,
  npShopOperationsRecipe,
  npShopReplenishmentPlanAction,
  npShopReplenishmentQuantityLimit,
  type NpShopCheckReport,
  type NpShopCheckSettings,
  type NpShopCheckState,
  type NpShopReplenishmentPlan,
} from "@nexpress/core/agent-contract";
import { Badge } from "../ui/badge.js";
import { Button } from "../ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card.js";
import { Input } from "../ui/input.js";
import { Label } from "../ui/label.js";
import { AgentStudioApiError } from "./agent-studio-api.js";
import { AgentStudioFrame } from "./agent-studio-frame.js";
import { ShopDeliveryReview } from "./shop-delivery-review.js";
import { ShopDispatchReview } from "./shop-dispatch-review.js";
import { ShopDisputeReview } from "./shop-dispute-review.js";
import { ShopNotificationRetry } from "./shop-notification-retry.js";
import { ShopRefundReview } from "./shop-refund-review.js";
import { ShopReturnInventory } from "./shop-return-inventory.js";
import { ShopReturnReceipt } from "./shop-return-receipt.js";
import { ShopReturnReview } from "./shop-return-review.js";
import { postShopStaffAction } from "./shop-staff-review.js";

const recipe = npShopOperationsRecipe;
const operations = {
  read: recipe.read,
  configure: recipe.configure,
  run: recipe.run,
  savePlan: npShopReplenishmentPlanAction,
};
type Operation = keyof typeof operations;
const pendingMessages: Record<Operation, string> = {
  read: "Loading store check…",
  configure: "Saving settings…",
  run: "Checking this store…",
  savePlan: "Saving replenishment plan…",
};
const successMessages: Record<Operation, string> = {
  read: "",
  configure: "Shop check settings saved.",
  run: "Shop check complete.",
  savePlan: "Replenishment plan saved.",
};
const sourceNames = {
  inventory: "Inventory",
  fulfillments: "Order fulfillment",
  returns: "Returns",
  notifications: "Order notifications",
  disputes: "Payment disputes",
  refunds: "Unfinished refunds",
  deliveries: "Outbound delivery exceptions",
  returnDeliveries: "Return shipment exceptions",
  exchangeDeliveries: "Replacement shipment exceptions",
};
const statusNames = {
  new: "New",
  ongoing: "Still open",
  unconfirmed: "Needs confirmation",
  resolved: "Resolved",
  retired: "No longer applicable",
};
const priorityNames = { urgent: "Urgent", attention: "Needs attention", watch: "Watch" };
const coverageNames = { complete: "Complete", partial: "Partial", unavailable: "Unavailable" };
const intervals = { 15: "Every 15 minutes", 60: "Hourly", 240: "Every 4 hours", 1440: "Daily" };

function ShopCheckSettingsForm({
  settings,
  save,
}: {
  settings: NpShopCheckSettings;
  save: (settings: NpShopCheckSettings) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Check schedule</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const next = {
              enabled: fields.has("enabled"),
              intervalMinutes: Number(fields.get("intervalMinutes")),
              fulfillmentHours: Number(fields.get("fulfillmentHours")),
              returnReviewHours: Number(fields.get("returnReviewHours")),
              returnReceiptHours: Number(fields.get("returnReceiptHours")),
            };
            if (npIsShopCheckSettings(next)) save(next);
          }}
        >
          <Label className="flex items-center gap-2">
            <input type="checkbox" name="enabled" defaultChecked={settings.enabled} />
            Enable store checks
          </Label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="shop-check-interval">Check frequency</Label>
              <select
                id="shop-check-interval"
                name="intervalMinutes"
                defaultValue={settings.intervalMinutes}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                {recipe.intervals.map((value) => (
                  <option key={value} value={value}>
                    {intervals[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-check-fulfillment">Dispatch due after payment (hours)</Label>
              <Input
                type="number"
                id="shop-check-fulfillment"
                name="fulfillmentHours"
                min={1}
                max={720}
                step={1}
                required
                defaultValue={settings.fulfillmentHours ?? recipe.defaultFulfillmentHours}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-check-review">Return review due after (hours)</Label>
              <Input
                type="number"
                id="shop-check-review"
                name="returnReviewHours"
                min={1}
                max={720}
                step={1}
                required
                defaultValue={settings.returnReviewHours}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-check-receipt">Return receipt due after approval (hours)</Label>
              <Input
                type="number"
                id="shop-check-receipt"
                name="returnReceiptHours"
                min={1}
                max={720}
                step={1}
                required
                defaultValue={settings.returnReceiptHours}
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Scheduled checks run on this store’s jobs worker.
          </p>
          <Button type="submit" variant="outline">
            Save settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function CheckTime({ value }: { value: string }) {
  return <time dateTime={value}>{new Date(value).toLocaleString()}</time>;
}

function ReplenishmentPlanForm({
  label,
  plan,
  save,
}: {
  label: string;
  plan?: NpShopReplenishmentPlan;
  save: (plan: NpShopReplenishmentPlan) => Promise<boolean>;
}) {
  const id = React.useId();
  const details = React.useRef<HTMLDetailsElement>(null);
  const summary = React.useRef<HTMLElement>(null);
  return (
    <details ref={details}>
      <summary ref={summary} className="cursor-pointer font-medium">
        {plan ? "Edit replenishment plan" : "Add replenishment plan"}
        <span className="sr-only"> for {label}</span>
      </summary>
      <form
        key={plan ? `${plan.expectedDate}:${plan.quantity}` : "new"}
        className="mt-2 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const next = {
            quantity: Number(fields.get("quantity")),
            expectedDate: fields.get("expectedDate"),
          };
          if (!npIsShopReplenishmentPlan(next)) return;
          void save(next).then((saved) => {
            if (saved && details.current?.open) {
              details.current.open = false;
              summary.current?.focus();
            }
          });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-quantity`}>Expected units</Label>
          <Input
            id={`${id}-quantity`}
            name="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={npShopReplenishmentQuantityLimit}
            step={1}
            required
            defaultValue={plan?.quantity}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-date`}>Expected arrival date (store time)</Label>
          <Input
            id={`${id}-date`}
            name="expectedDate"
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            required
            defaultValue={plan?.expectedDate}
          />
        </div>
        <Button size="sm" type="submit" variant="outline">
          Save replenishment plan
        </Button>
      </form>
    </details>
  );
}

type DispatchShipmentAccess = { siteId: string; manual: boolean };

function ShopCheckItemTitle({
  item,
  dispatchReviewSiteId,
  dispatchShipment,
  disputeReviewSiteId,
  refundReviewSiteId,
  deliveryReviewSiteId,
  disputes,
}: {
  item: NpShopCheckReport["items"][number];
  dispatchReviewSiteId?: string;
  dispatchShipment?: DispatchShipmentAccess;
  disputeReviewSiteId?: string;
  refundReviewSiteId?: string;
  deliveryReviewSiteId?: string;
  disputes: NpShopCheckReport["items"];
}) {
  if (
    deliveryReviewSiteId &&
    (item.source === "deliveries" ||
      item.source === "returnDeliveries" ||
      item.source === "exchangeDeliveries")
  ) {
    const shipment = npParseShopDeliverySubject(item.key);
    if (shipment?.source === item.source && item.label === `Order ${shipment.orderId}`)
      return (
        <ShopDeliveryReview
          siteId={deliveryReviewSiteId}
          item={item}
          shipment={shipment}
          savedStatus={statusNames[item.status]}
        />
      );
  }
  if (refundReviewSiteId && item.source === "refunds") {
    const refund = npParseShopRefundKey(item.key);
    if (refund && item.label === `Order ${refund.orderId}`) {
      return (
        <ShopRefundReview
          siteId={refundReviewSiteId}
          item={item}
          refund={refund}
          savedStatus={statusNames[item.status]}
        />
      );
    }
  }
  if (disputeReviewSiteId && item.source === "disputes") {
    const sameOrder = disputes.filter((dispute) => dispute.label === item.label);
    const title =
      sameOrder.length > 1
        ? `Dispute ${sameOrder.indexOf(item) + 1} of ${sameOrder.length}`
        : "Payment dispute";
    return (
      <ShopDisputeReview
        siteId={disputeReviewSiteId}
        itemKey={item.key}
        orderLabel={item.label}
        title={title}
      />
    );
  }
  const siteId = dispatchShipment?.siteId ?? dispatchReviewSiteId;
  if (
    siteId &&
    item.source === "fulfillments" &&
    (item.status === "new" || item.status === "ongoing")
  ) {
    const target = npParseShopDispatchKey(item.key);
    if (target)
      return (
        <ShopDispatchReview
          siteId={siteId}
          itemKey={item.key}
          orderId={target.orderId}
          href={item.href}
          canPrepare={dispatchReviewSiteId === siteId}
          shipment={dispatchShipment}
        />
      );
  }
  return (
    <h5 className="font-semibold">
      <a href={item.href} className="underline">
        {item.label}
      </a>
    </h5>
  );
}

export function ShopCheckResults({
  report,
  onSaveReplenishmentPlan,
  disputeReviewSiteId,
  refundReviewSiteId,
  deliveryReviewSiteId,
  dispatchReviewSiteId,
  dispatchShipment,
  notificationRetrySiteId,
  returnReviewSiteId,
  returnReceiptSiteId,
  returnInventorySiteId,
}: {
  report: NpShopCheckReport;
  onSaveReplenishmentPlan?: (key: string, plan: NpShopReplenishmentPlan) => Promise<boolean>;
  disputeReviewSiteId?: string;
  refundReviewSiteId?: string;
  deliveryReviewSiteId?: string;
  dispatchReviewSiteId?: string;
  dispatchShipment?: DispatchShipmentAccess;
  notificationRetrySiteId?: string;
  returnReviewSiteId?: string;
  returnReceiptSiteId?: string;
  returnInventorySiteId?: string;
}) {
  const [queuedKeys, setQueuedKeys] = React.useState<string[]>([]);
  const complete = recipe.sources.every((source) => report.coverage[source] === "complete");
  const disputes = report.items.filter((item) => item.source === "disputes");
  const sections = [
    {
      title: "Needs action",
      items: report.items.filter((item) => item.status === "new" || item.status === "ongoing"),
    },
    {
      title: "Needs confirmation",
      items: report.items.filter((item) => item.status === "unconfirmed"),
    },
    {
      title: "Closed since the last check",
      items: report.items.filter((item) => item.status === "resolved" || item.status === "retired"),
    },
  ];
  return (
    <section className="space-y-3" aria-labelledby="shop-check-results">
      <h3 id="shop-check-results" className="font-semibold">
        Latest check
      </h3>
      <p className="text-sm">
        Checked <CheckTime value={report.checkedAt} />
      </p>
      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {recipe.sources.map((source) => {
          const count = report.untrackedUrgent?.[source];
          const coverage = report.coverage[source];
          return (
            <div key={source} className="flex gap-1">
              <dt className="font-medium">{sourceNames[source]}</dt>
              <dd>
                {coverage === undefined ? "Not checked" : coverageNames[coverage]}
                {count !== undefined && (
                  <p className="font-medium">
                    Tracking is full. The check found at least {count} more urgent{" "}
                    {count === 1 ? "item" : "items"}.
                  </p>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      {!complete ? (
        <p className="text-sm text-muted-foreground">
          Some sources could not be checked in full. An item missing from a source can still be
          open.
        </p>
      ) : null}
      {report.items.length === 0 ? (
        <p className="text-sm">
          {complete
            ? "No items need follow-up."
            : "No items were confirmed in the available results."}
        </p>
      ) : (
        sections
          .filter((section) => section.items.length > 0)
          .map((section) => (
            <section key={section.title} className="space-y-2">
              <h4 className="font-medium">
                {section.title} ({section.items.length})
              </h4>
              <ul className="space-y-2">
                {section.items.map((item) => (
                  <li
                    key={item.source + ":" + item.key}
                    className="space-y-2 rounded-lg border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {sourceNames[item.source]}
                      </span>
                      <Badge variant="outline">{statusNames[item.status]}</Badge>
                      {item.status === "new" || item.status === "ongoing" ? (
                        <Badge variant={item.priority === "urgent" ? "destructive" : "secondary"}>
                          {priorityNames[item.priority]}
                        </Badge>
                      ) : null}
                    </div>
                    <ShopCheckItemTitle
                      item={item}
                      disputeReviewSiteId={disputeReviewSiteId}
                      refundReviewSiteId={refundReviewSiteId}
                      deliveryReviewSiteId={deliveryReviewSiteId}
                      disputes={disputes}
                      dispatchReviewSiteId={dispatchReviewSiteId}
                      dispatchShipment={dispatchShipment}
                    />
                    <p>
                      {item.status === "unconfirmed" ? <strong>Last known evidence </strong> : null}
                      {item.evidence}
                    </p>
                    {item.replenishmentPlan && (
                      <p>
                        <strong>Planned delivery</strong> {item.replenishmentPlan.quantity}{" "}
                        {item.replenishmentPlan.quantity === 1 ? "unit" : "units"} expected on{" "}
                        <time dateTime={item.replenishmentPlan.expectedDate}>
                          {item.replenishmentPlan.expectedDate}
                        </time>
                      </p>
                    )}
                    <p>
                      <strong>Next step</strong>{" "}
                      {item.status === "unconfirmed"
                        ? "Review the current record to confirm its status."
                        : item.nextAction}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      First seen <CheckTime value={item.firstSeenAt} /> · Last observed{" "}
                      <CheckTime value={item.observedAt} />
                    </p>
                    {onSaveReplenishmentPlan &&
                      item.source === "inventory" &&
                      (item.status === "new" || item.status === "ongoing") && (
                        <ReplenishmentPlanForm
                          label={item.label}
                          plan={item.replenishmentPlan}
                          save={(plan) => onSaveReplenishmentPlan(item.key, plan)}
                        />
                      )}
                    {notificationRetrySiteId &&
                      item.source === "notifications" &&
                      item.priority === "urgent" &&
                      (item.status === "new" || item.status === "ongoing") && (
                        <ShopNotificationRetry
                          siteId={notificationRetrySiteId}
                          itemKey={item.key}
                          queuedKeys={queuedKeys}
                          onQueued={(key) => setQueuedKeys((keys) => [...keys, key])}
                        />
                      )}
                    {item.source === "returns" &&
                      (item.status === "new" || item.status === "ongoing") && (
                        <>
                          {returnReviewSiteId && item.key.endsWith(":review") && (
                            <ShopReturnReview siteId={returnReviewSiteId} itemKey={item.key} />
                          )}
                          {returnReceiptSiteId && item.key.endsWith(":receipt") && (
                            <ShopReturnReceipt siteId={returnReceiptSiteId} itemKey={item.key} />
                          )}
                          {returnInventorySiteId && item.key.endsWith(":inventory") && (
                            <ShopReturnInventory
                              siteId={returnInventorySiteId}
                              itemKey={item.key}
                            />
                          )}
                        </>
                      )}
                  </li>
                ))}
              </ul>
            </section>
          ))
      )}
    </section>
  );
}

export function AgentShopOperationsView({
  siteId,
  disputeReviewAvailable = false,
  refundReviewAvailable = false,
  deliveryReviewAvailable = false,
  dispatchReviewAvailable = false,
  dispatchShipment,
  replenishmentPlanAvailable = false,
  notificationRetryAvailable = false,
  returnReviewAvailable = false,
  returnReceiptAvailable = false,
  returnInventoryAvailable = false,
}: {
  siteId: string;
  disputeReviewAvailable?: boolean;
  refundReviewAvailable?: boolean;
  deliveryReviewAvailable?: boolean;
  dispatchReviewAvailable?: boolean;
  dispatchShipment?: { manual: boolean };
  replenishmentPlanAvailable?: boolean;
  notificationRetryAvailable?: boolean;
  returnReviewAvailable?: boolean;
  returnReceiptAvailable?: boolean;
  returnInventoryAvailable?: boolean;
}) {
  const [state, setState] = React.useState<NpShopCheckState | null>(null);
  const [pending, setPending] = React.useState<Operation | null>("read");
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");
  const [failure, setFailure] = React.useState<AgentStudioApiError | null>(null);
  const flight = React.useRef<AbortController | null>(null);
  const sequence = state?.report?.sequence ?? 0;

  const request = React.useCallback(
    async (operation: Operation, body?: unknown) => {
      if (flight.current) return false;
      const controller = new AbortController();
      flight.current = controller;
      setPending(operation);
      setNotice("");
      setError("");
      setFailure(null);
      try {
        const data = await postShopStaffAction(operations[operation], body, controller.signal);
        if (!npIsShopCheckState(data)) throw new Error("Invalid check state");
        if (controller.signal.aborted) return false;
        if (data.siteId !== siteId) {
          setState(null);
          setError("The selected store changed. Reopen the recipe from Agent Studio.");
          return false;
        }
        setState(data);
        setNotice(successMessages[operation]);
        return true;
      } catch (caught) {
        if (controller.signal.aborted) return false;
        setState(null);
        setFailure(caught instanceof AgentStudioApiError ? caught : null);
        const lostAccess =
          caught instanceof AgentStudioApiError && [401, 403, 404].includes(caught.status);
        setError(
          lostAccess
            ? "This store check is unavailable or you no longer have access."
            : operation === "read"
              ? "Could not load this store’s check settings and results."
              : "Could not confirm this request. Reload the current settings and results before trying again.",
        );
        return false;
      } finally {
        if (flight.current === controller) {
          flight.current = null;
          setPending(null);
        }
      }
    },
    [siteId],
  );

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => void request("read"));
    return () => {
      window.cancelAnimationFrame(frame);
      flight.current?.abort();
      flight.current = null;
    };
  }, [request]);

  return (
    <AgentStudioFrame active="overview" recovery={failure}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Shop operations check</h2>
        <Button
          type="button"
          variant="outline"
          disabled={pending !== null}
          onClick={() => void request("read")}
        >
          Refresh current state
        </Button>
      </div>
      <p role="status" aria-atomic="true" className="text-sm empty:hidden">
        {pending ? pendingMessages[pending] : notice}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {state?.siteId === siteId ? (
        <fieldset disabled={pending !== null} className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm">
              {state.settings.enabled ? "Store checks enabled" : "Store checks disabled"}
            </span>
            <Button
              type="button"
              disabled={!state.settings.enabled}
              onClick={() =>
                void request("run", {
                  siteId: state.siteId,
                  revision: state.revision,
                  sequence,
                })
              }
            >
              Check now
            </Button>
          </div>
          {state.report ? (
            <ShopCheckResults
              key={`${siteId}:${state.report.sequence}`}
              report={state.report}
              onSaveReplenishmentPlan={
                replenishmentPlanAvailable && state.settings.enabled
                  ? (key, plan) =>
                      request("savePlan", {
                        siteId,
                        key,
                        revision: state.revision,
                        sequence,
                        plan,
                      })
                  : undefined
              }
              notificationRetrySiteId={notificationRetryAvailable ? siteId : undefined}
              disputeReviewSiteId={disputeReviewAvailable ? siteId : undefined}
              refundReviewSiteId={refundReviewAvailable ? siteId : undefined}
              deliveryReviewSiteId={deliveryReviewAvailable ? siteId : undefined}
              dispatchReviewSiteId={dispatchReviewAvailable ? siteId : undefined}
              dispatchShipment={dispatchShipment && { siteId, ...dispatchShipment }}
              returnReviewSiteId={returnReviewAvailable ? siteId : undefined}
              returnReceiptSiteId={returnReceiptAvailable ? siteId : undefined}
              returnInventorySiteId={returnInventoryAvailable ? siteId : undefined}
            />
          ) : (
            <p className="text-sm">No check has been recorded yet.</p>
          )}
          <ShopCheckSettingsForm
            key={JSON.stringify(state.settings)}
            settings={state.settings}
            save={(settings) =>
              void request("configure", {
                siteId: state.siteId,
                revision: state.revision,
                settings,
              })
            }
          />
        </fieldset>
      ) : null}
    </AgentStudioFrame>
  );
}
