import {
  npShopOperationsRecipe,
  type NpShopCheckCoverage,
  type NpShopCheckItem,
  type NpShopCheckReport,
  type NpShopCheckSource,
} from "@nexpress/core/agent-contract";

export type ShopCheckFact = Pick<
  NpShopCheckItem,
  "key" | "label" | "priority" | "evidence" | "nextAction" | "href"
> & {
  outcome: "open" | "resolved" | "retired";
};

export type ShopCheckSources = Record<
  NpShopCheckSource,
  { coverage: NpShopCheckCoverage; facts: ShopCheckFact[] }
>;

const priorityRank = { urgent: 0, attention: 1, watch: 2 } as const;

function compareItems(a: NpShopCheckItem, b: NpShopCheckItem): number {
  return (
    priorityRank[a.priority] - priorityRank[b.priority] ||
    a.firstSeenAt.localeCompare(b.firstSeenAt)
  );
}

function isActive(item: NpShopCheckItem): boolean {
  return item.status !== "resolved" && item.status !== "retired";
}

export function composeShopCheckReport(
  previous: NpShopCheckReport | null,
  sources: ShopCheckSources,
  now: Date,
): NpShopCheckReport {
  const checkedAt = now.toISOString();
  const report: NpShopCheckReport = {
    sequence: (previous?.sequence ?? 0) + 1,
    checkedAt,
    coverage: { inventory: "complete", returns: "complete", notifications: "complete" },
    items: [],
  };
  for (const source of npShopOperationsRecipe.sources) {
    const result = sources[source];
    report.coverage[source] = result.coverage;
    const facts = new Map(result.facts.map((fact) => [fact.key, fact]));
    const previousItems =
      previous?.items.filter((item) => item.source === source && isActive(item)) ?? [];
    let activeCount = 0;
    for (const item of previousItems) {
      const fact = result.coverage === "unavailable" ? undefined : facts.get(item.key);
      facts.delete(item.key);
      if (fact) {
        const { outcome, ...observation } = fact;
        report.items.push({
          ...observation,
          evidence:
            source === "inventory" &&
            item.priority === "urgent" &&
            fact.priority === "attention" &&
            outcome === "open"
              ? `Stock returned after the last observed stockout. ${observation.evidence}`
              : observation.evidence,
          source,
          status: outcome === "open" ? "ongoing" : outcome,
          firstSeenAt: item.firstSeenAt,
          observedAt: checkedAt,
        });
        if (outcome === "open") activeCount++;
      } else {
        // A missing row has no terminal evidence. Keep the last successful read and its date.
        report.items.push({ ...item, status: "unconfirmed" });
        if (report.coverage[source] === "complete") report.coverage[source] = "partial";
        activeCount++;
      }
    }
    if (result.coverage === "unavailable") continue;
    const discovered: NpShopCheckItem[] = [];
    for (const { outcome, ...fact } of facts.values()) {
      if (outcome === "open")
        discovered.push({
          ...fact,
          source,
          status: "new",
          firstSeenAt: checkedAt,
          observedAt: checkedAt,
        });
    }
    const capacity = npShopOperationsRecipe.maxItemsPerSource - activeCount;
    if (discovered.length > capacity) report.coverage[source] = "partial";
    report.items.push(...discovered.sort(compareItems).slice(0, capacity));
  }
  return { ...report, items: report.items.sort(compareItems) };
}
