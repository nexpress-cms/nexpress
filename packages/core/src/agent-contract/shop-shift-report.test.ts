import { describe, expect, it } from "vitest";
import { npAnalyzeAgentJsonSchema } from "./contract.js";
import {
  npIsShopShiftReport,
  npParseShopShiftReport,
  npProjectShopShiftReport,
  npShopShiftReportOutputSchema,
} from "./shop-shift-report.js";
import type { NpShopCheckReport, NpShopCheckState } from "./shop-operations.js";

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
