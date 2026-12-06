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
    (a.priority === "urgent" ? Number(b.status === "new") - Number(a.status === "new") : 0) ||
    a.firstSeenAt.localeCompare(b.firstSeenAt)
  );
}

// Repeated reads of the same observation can predate the last check. An older
// but different observation cannot establish a recovery or replace current evidence.
export function matchesShopCheckObservation(
  state: { updatedAt: string },
  fact: ShopCheckFact,
  previous: NpShopCheckItem | undefined,
): boolean {
  return (
    !previous ||
    (fact.key === previous.key &&
      (state.updatedAt >= previous.observedAt || fact.evidence === previous.evidence))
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
    coverage: {
      inventory: "complete",
      returns: "complete",
      notifications: "complete",
      fulfillments: "complete",
      disputes: "complete",
      deliveries: "complete",
      refunds: "complete",
      returnDeliveries: "complete",
      exchangeDeliveries: "complete",
    },
    items: [],
  };
  for (const source of npShopOperationsRecipe.sources) {
    const result = sources[source];
    report.coverage[source] = result.coverage;
    const facts = new Map(result.facts.map((fact) => [fact.key, fact]));
    const previousItems =
      previous?.items.filter((item) => item.source === source && isActive(item)) ?? [];
    const carried: NpShopCheckItem[] = [];
    for (const item of previousItems) {
      const fact = result.coverage === "unavailable" ? undefined : facts.get(item.key);
      facts.delete(item.key);
      if (fact) {
        const { outcome, ...observation } = fact;
        carried.push({
          ...observation,
          ...(item.replenishmentPlan && { replenishmentPlan: item.replenishmentPlan }),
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
      } else {
        // A missing row has no terminal evidence. Keep the last successful read and its date.
        carried.push({ ...item, status: "unconfirmed" });
        if (report.coverage[source] === "complete") report.coverage[source] = "partial";
      }
    }
    report.items.push(...carried);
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
    const active = carried.filter(isActive);
    let places = npShopOperationsRecipe.maxTrackedItemsPerSource - active.length;
    let regularPlaces =
      npShopOperationsRecipe.maxItemsPerSource -
      active.filter((item) => item.priority !== "urgent").length;
    for (const item of discovered.sort(compareItems)) {
      const urgent = item.priority === "urgent";
      if (places <= 0 || (!urgent && regularPlaces <= 0)) {
        report.coverage[source] = "partial";
        if (urgent) {
          const counts = (report.untrackedUrgent ??= {});
          counts[source] = (counts[source] ?? 0) + 1;
        }
        continue;
      }
      report.items.push(item);
      places--;
      if (!urgent) regularPlaces--;
    }
  }
  return { ...report, items: report.items.sort(compareItems) };
}
