import {
  npIsShopCheckSettings,
  npIsShopCheckState,
  npIsShopReplenishmentPlan,
  npShopOperationsRecipe,
} from "@nexpress/core/agent-contract";
import { describe, expect, it } from "vitest";
import {
  composeShopCheckReport,
  type ShopCheckFact,
  type ShopCheckSources,
} from "./operations-report.js";

function open(key: string): ShopCheckFact {
  return {
    key,
    label: key,
    priority: "watch",
    outcome: "open",
    evidence: "Waiting for review.",
    nextAction: "Review return.",
    href: "/admin/plugins/shop#shop-returns",
  };
}
function sources(returns: ShopCheckSources["returns"]): ShopCheckSources {
  return {
    inventory: { coverage: "complete", facts: [] },
    returns,
    notifications: { coverage: "complete", facts: [] },
    fulfillments: { coverage: "complete", facts: [] },
    disputes: { coverage: "complete", facts: [] },
    deliveries: { coverage: "complete", facts: [] },
    refunds: { coverage: "complete", facts: [] },
    returnDeliveries: { coverage: "complete", facts: [] },
    exchangeDeliveries: { coverage: "complete", facts: [] },
  };
}

describe("shop check handoff", () => {
  it("accepts legacy settings and bounds dispatch targets to whole hours", () => {
    const settings = {
      enabled: true,
      intervalMinutes: 60,
      returnReviewHours: 24,
      returnReceiptHours: 168,
    };
    expect(npIsShopCheckSettings(settings)).toBe(true);
    for (const hours of [1, 720])
      expect(npIsShopCheckSettings({ ...settings, fulfillmentHours: hours })).toBe(true);
    for (const hours of [0, 721, 1.5, null])
      expect(npIsShopCheckSettings({ ...settings, fulfillmentHours: hours })).toBe(false);
  });

  it("accepts only a real arrival date and a bounded positive unit count", () => {
    const plan = { expectedDate: "2028-02-29", quantity: 1 };
    expect(npIsShopReplenishmentPlan(plan)).toBe(true);
    for (const invalid of [
      { ...plan, expectedDate: "2027-02-29" },
      { ...plan, expectedDate: "2028-02-29T00:00:00Z" },
      { ...plan, quantity: 0 },
      { ...plan, quantity: 1.5 },
      { ...plan, quantity: 1_000_000_000 },
      { ...plan, note: "unexpected" },
    ])
      expect(npIsShopReplenishmentPlan(invalid)).toBe(false);
  });

  it("keeps exact prior observations across a failed read and frees space only on a verified decision", () => {
    const cap = npShopOperationsRecipe.maxItemsPerSource;
    const facts = Array.from({ length: cap }, (_, index) => open("r" + String(index)));
    const first = composeShopCheckReport(
      null,
      sources({ coverage: "complete", facts }),
      new Date("2026-01-01"),
    );
    const missing = composeShopCheckReport(
      first,
      sources({ coverage: "unavailable", facts: [] }),
      new Date("2026-01-02"),
    );
    expect(
      missing.items.every(
        (item) => item.status === "unconfirmed" && item.observedAt === first.checkedAt,
      ),
    ).toBe(true);
    const urgent = { ...open("urgent"), priority: "urgent" as const };
    const next = composeShopCheckReport(
      missing,
      sources({
        coverage: "partial",
        facts: [{ ...facts[0], outcome: "resolved" }, open("new"), urgent],
      }),
      new Date("2026-01-03"),
    );
    expect(next.coverage.returns).toBe("partial");
    expect(next.items[0]).toMatchObject({ key: "urgent", status: "new" });
    expect(next.items.filter((item) => item.status === "unconfirmed")).toHaveLength(cap - 1);
    expect(next.items.find((item) => item.key === "r0")?.status).toBe("resolved");
  });

  it("keeps ordinary work and admits urgent discoveries until the reserve is full", () => {
    const { maxItemsPerSource, maxTrackedItemsPerSource } = npShopOperationsRecipe;
    const regular = Array.from({ length: maxItemsPerSource + 1 }, (_, i) => open("regular-" + i));
    const reserve = maxTrackedItemsPerSource - maxItemsPerSource;
    const urgent = Array.from({ length: reserve + 2 }, (_, i) => ({
      ...open("urgent-" + i),
      priority: "urgent" as const,
    }));
    const first = composeShopCheckReport(
      null,
      sources({ coverage: "complete", facts: regular }),
      new Date("2026-02-01"),
    );
    expect(first.items).toHaveLength(maxItemsPerSource);
    expect(first.untrackedUrgent).toBeUndefined();
    const second = composeShopCheckReport(
      first,
      sources({ coverage: "complete", facts: [...regular, ...urgent] }),
      new Date("2026-02-02"),
    );
    expect(second.items).toHaveLength(maxTrackedItemsPerSource);
    expect(second.items.slice(0, reserve).map((item) => item.key)).toEqual(
      urgent.slice(0, reserve).map((item) => item.key),
    );
    expect(second.untrackedUrgent).toEqual({ returns: 2 });
    expect(second.coverage.returns).toBe("partial");
    const state = {
      siteId: "default",
      revision: 1,
      settings: {
        enabled: true,
        intervalMinutes: 60,
        returnReviewHours: 24,
        returnReceiptHours: 168,
      },
    };
    expect(npIsShopCheckState({ ...state, report: first })).toBe(true);
    expect(npIsShopCheckState({ ...state, report: second })).toBe(true);
    expect(
      npIsShopCheckState({ ...state, report: { ...first, untrackedUrgent: { returns: 1 } } }),
    ).toBe(false);
    expect(
      npIsShopCheckState({ ...state, report: { ...second, untrackedUrgent: { returns: -1 } } }),
    ).toBe(false);

    // A lower priority or a missing read preserves a carried identity. Only a recorded
    // closure frees its place for another urgent item.
    const third = composeShopCheckReport(
      second,
      sources({
        coverage: "partial",
        facts: [
          ...regular,
          { ...urgent[0], outcome: "resolved" },
          open(urgent[1].key),
          ...urgent.slice(3),
        ],
      }),
      new Date("2026-02-03"),
    );
    expect(third.items[0]).toMatchObject({ key: urgent[reserve].key, status: "new" });
    expect(third.items.find((item) => item.key === urgent[0].key)?.status).toBe("resolved");
    expect(third.items.find((item) => item.key === urgent[1].key)).toMatchObject({
      status: "ongoing",
      priority: "watch",
    });
    expect(third.items.find((item) => item.key === urgent[2].key)).toMatchObject({
      status: "unconfirmed",
      observedAt: second.checkedAt,
    });
    expect(third.untrackedUrgent).toEqual({ returns: 1 });
    expect(npIsShopCheckState({ ...state, report: third })).toBe(true);
  });
});
