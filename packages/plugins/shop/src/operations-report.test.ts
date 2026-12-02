import { npShopOperationsRecipe } from "@nexpress/core/agent-contract";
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
  };
}

describe("shop check handoff", () => {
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
});
