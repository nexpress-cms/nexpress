import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type {
  NpShopCheckReport,
  NpShopDispatchShipmentReview,
  NpShopDisputeReview,
} from "@nexpress/core/agent-contract";
import { ShopCheckResults } from "./agent-shop-operations.js";
import { ShopDeliveryEvidence } from "./shop-delivery-review.js";
import { ShopDispatchShipment } from "./shop-dispatch-shipment.js";
import { ShopDisputeEvidence } from "./shop-dispute-review.js";
import { ShopRefundEvidence } from "./shop-refund-review.js";

vi.mock("next/link", () => ({ default: "a" }));

it("keeps stale evidence visible without recommending a previous action or claiming an empty source is clear", () => {
  const previous = "2026-10-10T08:00:00.000Z";
  const report: NpShopCheckReport = {
    sequence: 2,
    checkedAt: "2026-10-11T08:00:00.000Z",
    coverage: { inventory: "complete", returns: "partial", notifications: "unavailable" },
    items: [
      {
        source: "notifications",
        key: "event:email",
        label: "Order email",
        status: "unconfirmed",
        priority: "urgent",
        evidence: "Email required staff review.",
        nextAction: "Consider retrying this notification.",
        href: "/admin/plugins/shop#shop-order-notifications",
        firstSeenAt: previous,
        observedAt: previous,
      },
    ],
  };
  const render = (value: NpShopCheckReport) =>
    renderToStaticMarkup(<ShopCheckResults report={value} />);
  const html = render(report);
  expect(html).toContain("Last known evidence");
  expect(html).toContain(report.items[0].evidence);
  expect(html).toContain('href="/admin/plugins/shop#shop-order-notifications"');
  expect(html).toContain('dateTime="' + previous + '"');
  expect(html).not.toContain(report.items[0].nextAction);
  expect(html).not.toContain("No items need follow-up");
  expect(html).not.toContain("Tracking is full");
  expect(render({ ...report, items: [] })).toContain("No items were confirmed");
  const legacyCoverage = {
    inventory: "complete",
    returns: "complete",
    notifications: "complete",
  } as const;
  const historical = render({ ...report, items: [], coverage: legacyCoverage });
  expect(historical).toMatch(/Order fulfillment<\/dt><dd>Not checked<\/dd>/);
  expect(historical).not.toContain("No items need follow-up");
  const beforeDisputes = { ...legacyCoverage, fulfillments: "complete" } as const;
  expect(render({ ...report, items: [], coverage: beforeDisputes })).toMatch(
    /Payment disputes<\/dt><dd>Not checked<\/dd>/,
  );
  const beforeDeliveries = { ...beforeDisputes, disputes: "complete" } as const;
  const previousCheck = render({ ...report, items: [], coverage: beforeDeliveries });
  expect(previousCheck).toMatch(/Outbound delivery exceptions<\/dt><dd>Not checked<\/dd>/);
  expect(previousCheck).not.toContain("No items need follow-up");
  const outboundOnly = { ...beforeDeliveries, deliveries: "complete" } as const;
  const older = render({ ...report, items: [], coverage: outboundOnly });
  expect(older).toMatch(/Return shipment exceptions<\/dt><dd>Not checked<\/dd>/);
  expect(older).toMatch(/Replacement shipment exceptions<\/dt><dd>Not checked<\/dd>/);
  expect(older).not.toContain("No items need follow-up");
  const beforeRefunds = {
    ...outboundOnly,
    returnDeliveries: "complete",
    exchangeDeliveries: "complete",
  } as const;
  const beforeRefundTracking = render({ ...report, items: [], coverage: beforeRefunds });
  expect(beforeRefundTracking).toMatch(/Unfinished refunds<\/dt><dd>Not checked<\/dd>/);
  expect(beforeRefundTracking).not.toContain("No items need follow-up");
  expect(
    render({ ...report, items: [], coverage: { ...beforeRefunds, refunds: "complete" } }),
  ).toContain("No items need follow-up");
});

it("shows the urgent stockout before continuing work and reports observed overflow beside its source", () => {
  const checkedAt = "2026-12-03T08:00:00.000Z";
  const stockout: NpShopCheckReport["items"][number] = {
    source: "inventory",
    key: "product:mug",
    label: "MUG",
    status: "new",
    priority: "urgent",
    evidence: "0 units on hand. Product low-stock threshold is 3.",
    nextAction: "Check replenishment for the sold-out item.",
    href: "/admin/collections/products/mug",
    firstSeenAt: checkedAt,
    observedAt: checkedAt,
  };
  const html = renderToStaticMarkup(
    <ShopCheckResults
      report={{
        sequence: 2,
        checkedAt,
        coverage: { inventory: "partial", returns: "partial", notifications: "complete" },
        untrackedUrgent: { inventory: 3 },
        items: [
          stockout,
          {
            ...stockout,
            key: "product:plate",
            label: "PLATE",
            status: "ongoing",
            priority: "attention",
            evidence: "1 unit on hand.",
          },
        ],
      }}
    />,
  );
  expect(html).toMatch(/Inventory<\/dt>.*at least 3 more urgent items.*Returns<\/dt>/);
  expect(html.match(/Tracking is full/g)).toHaveLength(1);
  expect(html).toMatch(/Needs action.*MUG.*0 units on hand.*PLATE/s);
});

it("offers a distinct review for every reported dispute and falls back to Shop without the action", () => {
  const checkedAt = "2026-12-05T08:00:00.000Z";
  const order = "Order 12345678-1234-4123-8123-123456789abc";
  const report: NpShopCheckReport = {
    sequence: 1,
    checkedAt,
    coverage: {
      inventory: "complete",
      returns: "complete",
      notifications: "complete",
      disputes: "partial",
    },
    items: (["new", "ongoing", "unconfirmed", "resolved", "retired"] as const).map(
      (status, index) => ({
        source: "disputes",
        key: `payment-dispute:stripe:${String(index).repeat(64)}`,
        label: order,
        status,
        priority: "urgent",
        evidence: "The payment dispute requires a response.",
        nextAction: "Review the dispute.",
        href: "/admin/plugins/shop#shop-payment-disputes",
        firstSeenAt: checkedAt,
        observedAt: checkedAt,
      }),
    ),
  };
  const html = renderToStaticMarkup(
    <ShopCheckResults report={report} dispatchReviewSiteId="default" />,
  );
  expect(html).toMatch(/Payment disputes<\/dt><dd>Partial<\/dd>/);
  expect(html).toContain('href="/admin/plugins/shop#shop-payment-disputes"');
  expect(html).toContain(report.items[0].evidence);
  expect(html).toContain(report.items[0].nextAction);
  expect(html).not.toContain('aria-haspopup="dialog"');

  const enabled = renderToStaticMarkup(
    <ShopCheckResults report={report} disputeReviewSiteId="default" />,
  );
  expect(enabled.match(/aria-haspopup="dialog"/g)).toHaveLength(5);
  for (const [i, { key }] of report.items.entries()) {
    expect(enabled).toContain(`Dispute ${i + 1} of 5 · ${order}`);
    expect(enabled).not.toContain(key);
  }
});

it("shows current dispute evidence separately from any order hold that remains", () => {
  const review: NpShopDisputeReview = {
    siteId: "default",
    key: `payment-dispute:stripe:${"1".repeat(64)}`,
    orderId: "12345678-1234-4123-8123-123456789abc",
    dispute: {
      status: "won",
      reason: "product_not_received",
      updatedAt: "2026-12-05T08:00:00.000Z",
    },
    orderHold: "blocked",
    otherBlockers: [{ status: "needs-response", reason: "duplicate" }],
  };
  const render = (value: NpShopDisputeReview) =>
    renderToStaticMarkup(<ShopDisputeEvidence review={value} />);
  const blocked = render(review);
  expect(blocked).toContain("Won");
  expect(blocked).toContain("Product not received");
  expect(blocked).toContain('dateTime="2026-12-05T08:00:00.000Z"');
  expect(blocked).toContain("blocks fulfillment and refunds");
  expect(blocked).toContain("Needs response (Duplicate)");
  const cleared = render({ ...review, orderHold: "cleared", otherBlockers: [] });
  expect(cleared).toContain("dispute hold is clear");
  expect(cleared).not.toContain("Other disputes holding this order");
  const unknown = render({ ...review, dispute: null, orderHold: "unknown", otherBlockers: [] });
  expect(unknown).toContain("Needs confirmation");
  expect(unknown).not.toContain("Last verified update");
  expect(unknown).not.toContain("Won");
});

it("opens the exact outbound shipment and keeps the saved observation beside current evidence", () => {
  const orderId = "12345678-1234-4123-8123-123456789abc";
  const shipmentId = "12345678-1234-4123-8123-123456789abd";
  const observedAt = "2026-12-06T08:00:00.000Z";
  const occurredAt = "2026-12-06T09:30:00.000Z";
  const item: NpShopCheckReport["items"][number] = {
    key: `tracking:${orderId}:${shipmentId}`,
    label: `Order ${orderId}`,
    source: "deliveries",
    status: "ongoing",
    priority: "urgent",
    evidence: "Carrier reported an outbound delivery exception.",
    nextAction: "Review the outbound shipment exception.",
    href: "/admin/plugins/shop#shop-tracking-events",
    firstSeenAt: observedAt,
    observedAt,
  };
  const report: NpShopCheckReport = {
    sequence: 4,
    checkedAt: observedAt,
    coverage: {
      inventory: "complete",
      notifications: "complete",
      returns: "complete",
      deliveries: "complete",
    },
    items: [item],
  };
  const fallback = renderToStaticMarkup(<ShopCheckResults report={report} />);
  expect(fallback).toContain(`href="${item.href}"`);
  expect(fallback).not.toContain('aria-haspopup="dialog"');
  const installed = renderToStaticMarkup(
    <ShopCheckResults report={report} deliveryReviewSiteId="default" />,
  );
  expect(installed).toMatch(/aria-haspopup="dialog".*Review outbound shipment/s);
  expect(installed).toContain(`Shipment ${shipmentId}`);
  expect(installed).not.toContain(`href="${item.href}"`);

  const caseId = "12345678-1234-4123-8123-123456789abf";
  for (const [source, prefix, title] of [
    ["returnDeliveries", "return-tracking", "return shipment"],
    ["exchangeDeliveries", "exchange-tracking", "replacement shipment"],
  ] as const) {
    const subject = { ...item, source, key: `${prefix}:${orderId}:${caseId}:${shipmentId}` };
    const markup = renderToStaticMarkup(
      <ShopCheckResults
        report={{
          ...report,
          coverage: { ...report.coverage, [source]: "complete" },
          items: [subject],
        }}
        deliveryReviewSiteId="default"
      />,
    );
    expect(markup).toContain("Review " + title);
    expect(markup).toContain(`Shipment ${shipmentId}`);
  }
  const saved = { item, savedStatus: "Still open", error: "" };
  const resumed = renderToStaticMarkup(
    <ShopDeliveryEvidence {...saved} current={{ status: "in-transit", occurredAt }} />,
  );
  const unconfirmed = renderToStaticMarkup(<ShopDeliveryEvidence {...saved} current={null} />);
  for (const html of [resumed, unconfirmed]) {
    expect(html).toContain(item.evidence);
    expect(html).toContain("Still open");
    expect(html).toContain(`dateTime="${observedAt}"`);
  }
  expect(resumed).toContain("In transit");
  expect(resumed).toContain(`dateTime="${occurredAt}"`);
  expect(unconfirmed).toContain("Needs confirmation");
  expect(unconfirmed).not.toContain("Carrier event");
});

it("opens each reported refund and retains the saved observation when checking completion", () => {
  const orderId = "12345678-1234-4123-8123-123456789abc";
  const returnId = "12345678-1234-4123-8123-123456789abd";
  const refundId = "12345678-1234-4123-8123-123456789abe";
  const observedAt = "2026-12-06T08:00:00.000Z";
  const updatedAt = "2026-12-06T09:30:00.000Z";
  const full: NpShopCheckReport["items"][number] = {
    key: `refund:${orderId}:${refundId}`,
    label: `Order ${orderId}`,
    source: "refunds",
    status: "ongoing",
    priority: "urgent",
    evidence: "The full refund requires staff review.",
    nextAction: "Check the refund status.",
    href: "/admin/plugins/shop#shop-refunds",
    firstSeenAt: observedAt,
    observedAt,
  };
  const partial = {
    ...full,
    key: `partial-refund:${orderId}:${returnId}:${refundId}`,
    href: "/admin/plugins/shop#shop-partial-refunds",
  };
  const report: NpShopCheckReport = {
    sequence: 2,
    checkedAt: observedAt,
    coverage: {
      inventory: "complete",
      returns: "complete",
      notifications: "complete",
      refunds: "complete",
    },
    items: [full, partial],
  };
  const fallback = renderToStaticMarkup(<ShopCheckResults report={report} />);
  for (const { href } of report.items) expect(fallback).toContain(`href="${href}"`);
  expect(fallback).not.toContain('aria-haspopup="dialog"');
  const installed = renderToStaticMarkup(
    <ShopCheckResults report={report} refundReviewSiteId="default" />,
  );
  expect(installed.match(/aria-haspopup="dialog"/g)).toHaveLength(2);
  expect(installed).toContain(`Full refund · Order ${orderId}`);
  expect(installed).toContain(`Return partial refund · Order ${orderId}`);
  const saved = { item: full, savedStatus: "Still open", error: "" };
  const confirmed = renderToStaticMarkup(
    <ShopRefundEvidence {...saved} current={{ status: "provider-confirmed", updatedAt }} />,
  );
  expect(confirmed).toContain("Provider confirmed · awaiting completion in Shop");
  expect(confirmed).not.toContain("Refund completed in Shop");
  const complete = renderToStaticMarkup(
    <ShopRefundEvidence {...saved} current={{ status: "refunded", updatedAt }} />,
  );
  expect(complete).toContain("Refund completed in Shop");
  expect(complete).toContain(`dateTime="${updatedAt}"`);
  const missing = renderToStaticMarkup(<ShopRefundEvidence {...saved} current={null} />);
  expect(missing).toContain("Needs confirmation");
  expect(missing).not.toContain("Refund completed in Shop");
  for (const html of [confirmed, complete, missing]) {
    expect(html).toContain(full.evidence);
    expect(html).toContain(`dateTime="${observedAt}"`);
  }
});

it("keeps saved delivery plans visible for handoff and limits editing to active inventory items", () => {
  const checkedAt = "2026-12-04T08:00:00.000Z";
  const item: NpShopCheckReport["items"][number] = {
    source: "inventory",
    key: "product:12345678-1234-4123-8123-123456789abc:MUG-BLUE",
    label: "MUG / MUG-BLUE",
    status: "ongoing",
    priority: "urgent",
    evidence: "0 units on hand.",
    nextAction: "Verify the planned delivery.",
    href: "/admin/collections/products/12345678-1234-4123-8123-123456789abc",
    firstSeenAt: checkedAt,
    observedAt: checkedAt,
    replenishmentPlan: { quantity: 12, expectedDate: "2026-12-06" },
  };
  const report: NpShopCheckReport = {
    sequence: 1,
    checkedAt,
    coverage: { inventory: "partial", returns: "complete", notifications: "complete" },
    items: [
      item,
      { ...item, key: item.key + "-RED", status: "unconfirmed" },
      { ...item, key: item.key + "-GREEN", status: "resolved" },
    ],
  };
  const readOnly = renderToStaticMarkup(<ShopCheckResults report={report} />);
  expect(readOnly.match(/12 units expected on/g)).toHaveLength(3);
  expect(readOnly).toContain('<time dateTime="2026-12-06">2026-12-06</time>');
  expect(readOnly).not.toContain("Save replenishment plan");
  const html = renderToStaticMarkup(
    <ShopCheckResults report={report} onSaveReplenishmentPlan={vi.fn()} />,
  );
  expect(html.match(/Save replenishment plan/g)).toHaveLength(1);
  expect(html).toMatch(/Edit replenishment plan.*for MUG \/ MUG-BLUE<\/span><\/summary>/);
});

it("offers a separate live review only for a current urgent notification when staff recovery is installed", () => {
  const order = "12345678-1234-4123-8123-123456789abc";
  const event = "12345678-1234-4123-8123-123456789abd";
  const checkedAt = "2026-12-03T08:00:00.000Z";
  const item: NpShopCheckReport["items"][number] = {
    key: `notification:${order}:payment.succeeded:${event}:email`,
    source: "notifications",
    label: "Order email",
    status: "ongoing",
    priority: "urgent",
    evidence: "Email needs attention.",
    nextAction: "Review delivery.",
    href: "/admin/plugins/shop#shop-order-notifications",
    firstSeenAt: checkedAt,
    observedAt: checkedAt,
  };
  const report: NpShopCheckReport = {
    sequence: 3,
    checkedAt,
    coverage: { inventory: "complete", returns: "complete", notifications: "partial" },
    items: [item, { ...item, key: item.key.replace(":email", ":inbox"), status: "unconfirmed" }],
  };
  const html = renderToStaticMarkup(
    <ShopCheckResults notificationRetrySiteId="default" report={report} />,
  );
  expect(html.match(/aria-haspopup="dialog"/g)).toHaveLength(1);
  expect(html).toContain(`Review retry for payment.succeeded on order ${order}, email`);
  expect(html).not.toContain("Queue retry");
  expect(renderToStaticMarkup(<ShopCheckResults report={report} />)).not.toContain("Review retry");
});

it("offers each installed return action only on its live stage, including returns below the urgency threshold", () => {
  const orderId = "12345678-1234-4123-8123-123456789abc";
  const checkedAt = "2026-12-04T08:00:00.000Z";
  function item(
    suffix: number,
    status: NpShopCheckReport["items"][number]["status"],
    stage: "review" | "receipt" | "inventory" = "review",
  ): NpShopCheckReport["items"][number] {
    const returnId = `12345678-1234-4123-8123-123456789ab${suffix}`;
    return {
      source: "returns",
      key: `return:${orderId}:${returnId}:${stage}`,
      label: returnId,
      status,
      priority: "watch",
      evidence: "Waiting for staff review.",
      nextAction: "Review this request.",
      href: "/admin/plugins/shop#shop-returns",
      firstSeenAt: checkedAt,
      observedAt: checkedAt,
    };
  }
  const report: NpShopCheckReport = {
    sequence: 3,
    checkedAt,
    coverage: { inventory: "complete", returns: "partial", notifications: "complete" },
    items: [
      item(1, "new"),
      item(2, "ongoing"),
      item(3, "unconfirmed"),
      item(4, "resolved"),
      item(5, "ongoing", "receipt"),
      item(6, "unconfirmed", "receipt"),
      item(7, "resolved", "receipt"),
      item(8, "ongoing", "inventory"),
      item(9, "resolved", "inventory"),
      item(0, "unconfirmed", "inventory"),
    ],
  };
  const html = renderToStaticMarkup(
    <ShopCheckResults report={report} returnReviewSiteId="default" />,
  );
  expect(html.match(/aria-haspopup="dialog"/g)).toHaveLength(2);
  for (const { label } of report.items.slice(0, 2)) {
    expect(html).toContain(`Review return ${label} on order ${orderId}`);
  }
  const receiptOnly = renderToStaticMarkup(
    <ShopCheckResults report={report} returnReceiptSiteId="default" />,
  );
  expect(receiptOnly.match(/aria-haspopup="dialog"/g)).toHaveLength(1);
  expect(receiptOnly).toContain(
    `Review warehouse receipt for return ${report.items[4].label} on order ${orderId}`,
  );
  const inventoryOnly = renderToStaticMarkup(
    <ShopCheckResults report={report} returnInventorySiteId="default" />,
  );
  expect(inventoryOnly.match(/aria-haspopup="dialog"/g)).toHaveLength(1);
  expect(inventoryOnly).toContain(
    `Review inventory reconciliation for return ${report.items[7].label} on order ${orderId}`,
  );
  expect(renderToStaticMarkup(<ShopCheckResults report={report} />)).not.toContain(
    'aria-haspopup="dialog"',
  );
});

it("opens the exact delayed order from its title and preserves the Shop list for historical reports or older installations", () => {
  const checkedAt = "2026-12-04T08:00:00.000Z";
  const orderId = "12345678-1234-4123-8123-123456789abc";
  const item: NpShopCheckReport["items"][number] = {
    source: "fulfillments",
    key: `fulfillment:${orderId}`,
    label: `Order ${orderId}`,
    status: "ongoing",
    priority: "urgent",
    evidence: "Awaiting fulfillment.",
    nextAction: "Review dispatch.",
    href: "/admin/plugins/shop#shop-fulfillments",
    firstSeenAt: checkedAt,
    observedAt: checkedAt,
  };
  const report: NpShopCheckReport = {
    sequence: 3,
    checkedAt,
    coverage: {
      inventory: "complete",
      returns: "complete",
      notifications: "complete",
      fulfillments: "complete",
      disputes: "complete",
      deliveries: "complete",
    },
    items: (["ongoing", "resolved", "unconfirmed"] as const).map((status, index) => {
      const id = index === 0 ? orderId : orderId.slice(0, -1) + index;
      return { ...item, key: `fulfillment:${id}`, label: `Order ${id}`, status };
    }),
  };
  const shipmentId = "12345678-1234-4123-8123-123456789abd";
  report.items.push({
    ...item,
    source: "deliveries",
    key: `tracking:${orderId}:${shipmentId}`,
    href: "/admin/plugins/shop#shop-tracking-events",
    evidence: `The carrier recorded a delivery exception at ${checkedAt}.`,
    nextAction: "Review the carrier tracking events.",
  });
  const html = renderToStaticMarkup(
    <ShopCheckResults dispatchReviewSiteId="default" report={report} />,
  );
  expect(html).toContain(`aria-label="Review dispatch for order ${orderId}"`);
  expect(html.match(/aria-haspopup="dialog"/g)).toHaveLength(1);
  expect(html.match(/href="\/admin\/plugins\/shop#shop-fulfillments"/g)).toHaveLength(2);
  expect(html).toMatch(/Outbound delivery exceptions<\/dt><dd>Complete<\/dd>/);
  expect(html).toContain('href="/admin/plugins/shop#shop-tracking-events"');
  expect(renderToStaticMarkup(<ShopCheckResults report={report} />)).not.toContain(
    'aria-haspopup="dialog"',
  );
});

it("shows manual shipment confirmation only for an eligible order with the staff action installed", () => {
  const review: NpShopDispatchShipmentReview = {
    siteId: "default",
    key: "fulfillment:12345678-1234-4123-8123-123456789abc",
    status: "processing",
    revision: 2,
    canStart: false,
    nextStep: "manual-shipment",
    booking: null,
  };
  const render = (current: NpShopDispatchShipmentReview, manual: boolean) =>
    renderToStaticMarkup(
      <ShopDispatchShipment
        review={current}
        pending={false}
        onRecord={manual ? vi.fn() : undefined}
      />,
    );
  const form = render(review, true);
  expect(form).toContain("Tracking number");
  expect(form).toContain('type="checkbox"');
  expect(form).toContain("I confirm the goods have shipped");
  expect(form).toContain("Record shipment");
  expect(render(review, false)).not.toContain("<form");

  const booking = {
    shipmentId: "12345678-1234-4123-8123-123456789abd",
    status: "pending",
  } as const;
  const booked = render({ ...review, nextStep: "carrier-booking", booking }, true);
  expect(booked).toContain("View carrier booking");
  expect(booked).toContain(booking.shipmentId);
  expect(booked).toContain("Pending carrier confirmation");
  expect(booked).not.toContain("<form");
  expect(render({ ...review, nextStep: "payment-review" }, true)).toContain(
    "payment, refund, or dispute",
  );
  expect(render({ ...review, nextStep: "packing-review" }, true)).toContain(
    "packing work and parcels",
  );
});
