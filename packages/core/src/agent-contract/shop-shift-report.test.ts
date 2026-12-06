import { describe, expect, it } from "vitest";
import { npAnalyzeAgentJsonSchema } from "./contract.js";
import {
  npIsShopShiftReport,
  npParseShopShiftReport,
  npProjectShopShiftReport,
  npShopShiftReportOutputSchema,
} from "./shop-shift-report.js";
import {
  npIsShopRefundReview,
  npShopOperationsRecipe,
  type NpShopCheckReport,
  type NpShopCheckState,
} from "./shop-operations.js";

const at = (hour: number) => new Date(Date.UTC(2026, 0, 2, hour)).toISOString();
function report(sequence: number, hour: number): NpShopCheckReport {
  return {
    sequence,
    checkedAt: at(hour),
    coverage: {
      inventory: "complete",
      returns: "complete",
      notifications: "partial",
      fulfillments: "complete",
    },
    items: [],
  };
}
function state(last: NpShopCheckReport | null): NpShopCheckState {
  return {
    siteId: "default",
    revision: 1,
    settings: {
      enabled: true,
      intervalMinutes: 60,
      returnReviewHours: 24,
      returnReceiptHours: 168,
    },
    report: last,
  };
}

describe("Shop shift report", () => {
  it("resumes past a retention gap, preserving skipped intervals and partial observations", () => {
    const middle = report(4, 5);
    const latest = report(5, 8);
    const args = {
      state: state(latest),
      sinceSequence: 1,
      scheduleStartedAt: at(0),
      now: at(9),
      history: [
        { report: middle, gapDueAt: null },
        { report: latest, gapDueAt: at(6) },
      ],
    };
    const page = npProjectShopShiftReport(args);
    expect(page).toMatchObject({
      nextSequence: 5,
      historyGap: true,
      hasMore: false,
      freshness: "current",
      lastCheckedAt: at(8),
      nextDueAt: at(9),
    });
    expect(npParseShopShiftReport(page)).toEqual(page);
    expect(
      npProjectShopShiftReport({ ...args, sinceSequence: 5, history: [], now: at(10) }),
    ).toMatchObject({ checks: [], historyGap: false, freshness: "overdue" });
    expect(npProjectShopShiftReport({ ...args, history: [] })).toMatchObject({
      checks: [],
      nextSequence: 5,
      historyGap: true,
    });
    expect(npIsShopShiftReport({ ...page, historyGap: false })).toBe(false);
    expect(npIsShopShiftReport({ ...page, checks: [{ ...page.checks[1], gapDueAt: at(8) }] })).toBe(
      false,
    );
    expect(
      npIsShopShiftReport({ ...page, checks: [{ ...page.checks[0], customerEmail: "private" }] }),
    ).toBe(false);
    expect(npAnalyzeAgentJsonSchema(npShopShiftReportOutputSchema).ok).toBe(true);
  });

  it("fits a whole quiet shift in one response and resumes busy shifts at a check boundary", () => {
    const history = Array.from({ length: 32 }, (_, i) => ({
      report: report(i + 1, i),
      gapDueAt: null,
    }));
    const args = {
      state: state(history[31].report),
      sinceSequence: 0,
      scheduleStartedAt: at(0),
      now: at(32),
      history,
    };
    expect(npParseShopShiftReport(npProjectShopShiftReport(args))).toMatchObject({
      nextSequence: 32,
      hasMore: false,
      historyGap: false,
    });
    for (const entry of history) {
      entry.report.items = Array.from({ length: 48 }, (_, i) => ({
        source: "inventory",
        key: `inventory:product-${i}`,
        label: "Product",
        priority: "urgent",
        evidence: "Stock is zero.",
        nextAction: "Check incoming stock.",
        href: "/admin/plugins/shop",
        status: "ongoing",
        firstSeenAt: at(0),
        observedAt: entry.report.checkedAt,
      }));
    }
    const page = npProjectShopShiftReport(args);
    expect(npParseShopShiftReport(page)).toMatchObject({
      nextSequence: 16,
      hasMore: true,
      historyGap: false,
    });
    const next = npProjectShopShiftReport({
      ...args,
      sinceSequence: page.nextSequence,
      history: history.slice(page.nextSequence),
    });
    expect(npParseShopShiftReport(next)).toMatchObject({
      nextSequence: 32,
      hasMore: false,
      historyGap: false,
    });
  });

  it("returns a busy observation whole when adding refunds takes it above the multi-check budget", () => {
    const busy = report(1, 1);
    const next = report(2, 2);
    const order = "10000000-0000-4000-8000-000000000000";
    const casesPerSource = npShopOperationsRecipe.maxTrackedItemsPerSource;
    for (const source of npShopOperationsRecipe.sources) {
      busy.coverage[source] = "complete";
      for (let i = 0; i < 2 * casesPerSource; i++) {
        const id = `10000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
        const identities = {
          inventory: [`product:${id}`, "/admin/plugins/shop"],
          returns: [`return:${order}:${id}:receipt`, "/admin/plugins/shop#shop-returns"],
          notifications: [
            `notification:${order}:order.paid:${id}:email`,
            "/admin/plugins/shop#shop-order-notifications",
          ],
          fulfillments: [`fulfillment:${id}`, "/admin/plugins/shop#shop-fulfillments"],
          disputes: [
            `payment-dispute:local:${String(i).padStart(64, "0")}`,
            "/admin/plugins/shop#shop-payment-disputes",
          ],
          deliveries: [`tracking:${order}:${id}`, "/admin/plugins/shop#shop-tracking-events"],
          returnDeliveries: [
            `return-tracking:${order}:${id}:${id}`,
            "/admin/plugins/shop#shop-return-tracking-events",
          ],
          exchangeDeliveries: [
            `exchange-tracking:${order}:${id}:${id}`,
            "/admin/plugins/shop#shop-tracking-events",
          ],
          refunds: [`refund:${order}:${id}`, "/admin/plugins/shop#shop-refunds"],
        };
        const [key, href] = identities[source];
        busy.items.push({
          source,
          key,
          href,
          label: "Observed item",
          evidence: "Recorded in Shop.",
          nextAction: "Check the current record.",
          priority: "attention",
          status: i < casesPerSource ? "ongoing" : "resolved",
          firstSeenAt: at(0),
          observedAt: at(1),
        });
      }
    }
    const page = npProjectShopShiftReport({
      state: state(next),
      sinceSequence: 0,
      now: at(2),
      scheduleStartedAt: at(0),
      history: [busy, next].map((entry) => ({ report: entry, gapDueAt: null })),
    });
    expect(npIsShopShiftReport(page)).toBe(true);
    expect(page.nextSequence).toBe(busy.sequence);
    expect(page.hasMore).toBe(true);
    expect(page.checks[0].items).toHaveLength(busy.items.length);
  });

  it("accepts only a scoped refund identity, status and timestamp in a staff review", () => {
    const order = "10000000-0000-4000-8000-000000000000";
    const refund = "20000000-0000-4000-8000-000000000000";
    const returned = "30000000-0000-4000-8000-000000000000";
    for (const key of [
      `refund:${order}:${refund}`,
      `partial-refund:${order}:${returned}:${refund}`,
    ]) {
      const current = { status: "provider-confirmed", updatedAt: at(2) };
      const review = { siteId: "default", key, current };
      expect(npIsShopRefundReview(review)).toBe(true);
      expect(npIsShopRefundReview({ ...review, current: null })).toBe(true);
      for (const invalid of [
        { ...review, key: key + ":extra" },
        { ...review, key: `partial-refund:${order}:${refund}` },
        { ...review, current: { ...current, status: "paid" } },
        { ...review, current: { ...current, updatedAt: "yesterday" } },
        { ...review, current: { ...current, refundReference: "private" } },
      ])
        expect(npIsShopRefundReview(invalid)).toBe(false);
    }
  });

  it("reads saved checks alongside dispute observations and rejects exposed references or invalid links", () => {
    const legacy = report(1, 3);
    const current = report(2, 4);
    current.coverage.disputes = "partial";
    const item: NpShopCheckReport["items"][number] = {
      source: "disputes",
      key: `payment-dispute:stripe:${"a".repeat(64)}`,
      label: "Order awaiting payment review",
      priority: "urgent",
      evidence: "The recorded dispute needs a response.",
      nextAction: "Review the dispute before releasing the order.",
      href: "/admin/plugins/shop#shop-payment-disputes",
      status: "new",
      firstSeenAt: at(4),
      observedAt: at(4),
    };
    current.items.push(item);
    const page = () =>
      npProjectShopShiftReport({
        state: state(current),
        sinceSequence: 0,
        now: at(4),
        scheduleStartedAt: at(0),
        history: [legacy, current].map((observation) => ({ report: observation, gapDueAt: null })),
      });
    const parsed = npParseShopShiftReport(page());
    expect(parsed?.checks[0].coverage).not.toHaveProperty("disputes");
    expect(parsed?.checks[1]).toMatchObject({ coverage: { disputes: "partial" }, items: [item] });
    for (const invalid of [
      { key: "payment-dispute:stripe:raw-reference" },
      { href: "/admin/plugins/shop#shop-returns" },
      { paymentReference: "private" },
    ]) {
      current.items = [{ ...item, ...invalid }];
      expect(npIsShopShiftReport(page())).toBe(false);
    }
    current.items = [item];
    delete current.coverage.disputes;
    expect(npIsShopShiftReport(page())).toBe(false);
  });

  it("reads outbound delivery observations alongside checks that predate delivery coverage", () => {
    const legacy = report(1, 3);
    const current = report(2, 4);
    const orderId = "42424242-1234-4123-abcd-1234567890ab";
    const shipmentId = "24242424-1234-4123-abcd-1234567890ab";
    current.coverage.deliveries = "complete";
    const item = {
      source: "deliveries",
      key: `tracking:${orderId}:${shipmentId}`,
      label: `Order ${orderId}`,
      priority: "urgent",
      evidence: "The carrier recorded a delivery exception.",
      nextAction: "Check the shipment with the carrier.",
      href: "/admin/plugins/shop#shop-tracking-events",
      status: "ongoing",
      firstSeenAt: at(3),
      observedAt: at(4),
    } as const;
    current.items.push(item);
    const page = npProjectShopShiftReport({
      state: state(current),
      sinceSequence: 0,
      now: at(4),
      scheduleStartedAt: at(0),
      history: [legacy, current].map((report) => ({ report, gapDueAt: null })),
    });
    const parsed = npParseShopShiftReport(page);
    expect(parsed?.checks[0].coverage).not.toHaveProperty("deliveries");
    expect(parsed?.checks[1].items).toEqual([item]);
    for (const invalid of [
      { key: `tracking:${orderId}` },
      { key: `tracking:${orderId}:carrier-reference` },
      { key: `exchange-tracking:${orderId}:${shipmentId}` },
      { key: item.key + ":extra" },
      { href: "/admin/plugins/shop#shop-return-tracking-events" },
      { trackingNumber: "private" },
    ]) {
      page.checks[1].items = [{ ...item, ...invalid }];
      expect(npIsShopShiftReport(page)).toBe(false);
    }
    page.checks[1].items = [item];
    delete page.checks[1].coverage.deliveries;
    expect(npIsShopShiftReport(page)).toBe(false);
  });

  it("distinguishes disabled, never observed, unknown schedule and a missed first check", () => {
    const args = {
      state: state(null),
      sinceSequence: 0,
      scheduleStartedAt: at(1),
      now: at(1),
      history: [],
    };
    expect(npProjectShopShiftReport(args)).toMatchObject({
      freshness: "never-checked",
      lastCheckedAt: null,
      nextDueAt: at(1),
    });
    expect(npProjectShopShiftReport({ ...args, now: at(2) }).freshness).toBe("overdue");
    expect(npProjectShopShiftReport({ ...args, scheduleStartedAt: null }).freshness).toBe(
      "unknown",
    );
    args.state.settings.enabled = false;
    expect(npProjectShopShiftReport(args)).toMatchObject({
      freshness: "disabled",
      nextDueAt: null,
    });
  });
});
