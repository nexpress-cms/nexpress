import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { NpShopCheckReport } from "@nexpress/core/agent-contract";
import { ShopCheckResults } from "./agent-shop-operations.js";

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
  expect(
    render({
      ...report,
      items: [],
      coverage: { inventory: "complete", returns: "complete", notifications: "complete" },
    }),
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
