import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { parsePilotDailyReport } from "./daily-report.js";
import { assertSameDeployment, fromReceipt, receiptObject } from "./receipts.js";

type Report = ReturnType<typeof parsePilotDailyReport>;

export function handoffDailyReport(snapshot: unknown, siteId: string, origin: string) {
  if (snapshot === undefined) return undefined;
  receiptObject(snapshot);
  if (snapshot.state === "available") return parsePilotDailyReport(snapshot, siteId, origin);
  assert.equal(snapshot.state, "unavailable");
  return undefined;
}

export const shiftCloseSchema = "np.community-shift-close.v1";
export function shiftCloseName(asOf: string) {
  return `shift-close-${Date.parse(asOf)}.json`;
}

export async function readShiftCloses(
  dir: string,
  names: Iterable<string>,
  deployment: { siteId: string; origin: string; buildId: string },
  handoffAsOf: string | undefined,
  visit: (report: Report) => void,
) {
  let latest: Report | undefined;
  for (const name of names) {
    if (!name.startsWith("shift-close-") || !name.endsWith(".json")) continue;
    const report = await fromReceipt(dir, name, (saved) => {
      assert.equal(saved.schemaVersion, shiftCloseSchema);
      assertSameDeployment(saved, deployment);
      receiptObject(saved.dailyReport);
      assert.equal(saved.dailyReport.state, "available");
      const report = parsePilotDailyReport(saved.dailyReport, deployment.siteId, deployment.origin);
      assert.ok(
        shiftCloseName(report.asOf) === name &&
          report.cards.some((card) => card.state !== "unavailable"),
      );
      assert.ok(!handoffAsOf || Date.parse(report.asOf) >= Date.parse(handoffAsOf));
      visit(report);
      return report;
    });
    if (!latest || Date.parse(report.asOf) > Date.parse(latest.asOf)) latest = report;
  }
  return latest;
}

export async function findSavedListing(
  dir: string,
  deployment: { siteId: string; origin: string; buildId: string },
  handoff: Record<string, unknown>,
  category: "questions" | "reports",
  href: string,
) {
  assertSameDeployment(handoff, deployment);
  assert.equal(handoff.schemaVersion, "np.community-operations-pilot.v1");
  assert.equal(handoff.scope, "isolated-community-pilot");
  const original = handoffDailyReport(handoff.dailyReport, deployment.siteId, deployment.origin);
  let listed = false;
  function visit(report: Report) {
    const card = report.cards.find(({ id }) => id === category);
    if (card && card.state !== "unavailable" && card.items?.some((item) => item.href === href))
      listed = true;
  }
  if (original) visit(original);
  const names = await readdir(dir);
  await readShiftCloses(dir, names, deployment, original?.asOf, visit);
  return { listed, names };
}
