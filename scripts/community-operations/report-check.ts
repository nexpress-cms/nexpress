import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import type { NpReportWireRow } from "@nexpress/core/community-contract";
import { reportDismissalRow } from "./report-dismissal.js";
import {
  assertSameDeployment,
  createMatchingReceipt,
  fromReceipt,
  receiptId,
  receiptTimestamp,
} from "./receipts.js";
import { handoffDailyReport, readShiftCloses } from "./saved-reports.js";

type Outcome =
  | { state: "open" | "unconfirmed" }
  | {
      state: "resolved";
      resolution: NonNullable<NpReportWireRow["resolution"]>;
      resolvedAt: string;
    };

function checkName(reportId: string, checkedAt: string) {
  return `report-check-${reportId}-${Date.parse(checkedAt)}.json`;
}

export function reportCheckRow(
  name: string,
  data: Record<string, unknown>,
  handoff: Record<string, unknown>,
) {
  assertSameDeployment(data, handoff);
  const reportId = receiptId(data.reportId);
  const { checkedAt, state, resolvedAt, resolution } = data;
  assert.ok(typeof checkedAt === "string" && receiptTimestamp(checkedAt) === checkedAt);
  assert.equal(checkName(reportId, checkedAt), name);
  let detail: string;
  if (state === "resolved") {
    assert.ok(
      resolution === "dismiss" ||
        resolution === "hide-comment" ||
        resolution === "unpublish-document",
    );
    assert.ok(typeof resolvedAt === "string" && Number.isFinite(Date.parse(resolvedAt)));
    detail = `resolved (${resolution}) · resolved at ${new Date(resolvedAt).toISOString()}`;
  } else {
    assert.ok(state === "open" || state === "unconfirmed");
    assert.ok(resolution === undefined && resolvedAt === undefined);
    detail = state === "open" ? "open · awaiting moderation" : "report status unconfirmed";
  }
  return {
    href: `/admin/community/reports?reportId=${reportId}`,
    card: "reports" as const,
    verified: state === "resolved",
    observedAt: checkedAt,
    detail: `${detail} · checked at ${checkedAt}`,
  };
}

export async function checkPilotReport(input: {
  receipts: string;
  siteId: string;
  origin: string;
  buildId: string;
  reportId: string;
  handoff: Record<string, unknown>;
  readRow: () => Promise<NpReportWireRow>;
}) {
  const { receipts, siteId, origin, buildId, reportId, handoff } = input;
  const deployment = { siteId, origin, buildId };
  assertSameDeployment(handoff, deployment);
  assert.equal(handoff.schemaVersion, "np.community-operations-pilot.v1");
  assert.equal(handoff.scope, "isolated-community-pilot");
  const href = `/admin/community/reports?reportId=${receiptId(reportId)}`;
  const original = handoffDailyReport(handoff.dailyReport, siteId, origin);
  let listed = false;
  function findReport(report: NonNullable<typeof original>) {
    const card = report.cards.find((card) => card.id === "reports");
    if (card && card.state !== "unavailable" && card.items?.some((item) => item.href === href))
      listed = true;
  }
  if (original) findReport(original);
  const names = await readdir(receipts);
  await readShiftCloses(receipts, names, deployment, original?.asOf, findReport);
  if (!listed && handoff.reportId === reportId) {
    receiptTimestamp(handoff.reportResolvedAt);
    listed = true;
  }
  const dismissal = `report-dismissal-${reportId}.json`;
  if (!listed && names.includes(dismissal)) {
    await fromReceipt(receipts, dismissal, (data) => reportDismissalRow(dismissal, data, handoff));
    listed = true;
  }
  assert.ok(listed, "Select a report from the recorded shift summary.");

  const checkedAt = new Date().toISOString();
  let outcome: Outcome;
  try {
    const row = await input.readRow();
    assert.ok(row.siteId === siteId && row.id === reportId);
    if (row.resolvedAt === null && row.resolution === null) outcome = { state: "open" };
    else {
      assert.ok(row.resolution && row.resolvedAt);
      outcome = {
        state: "resolved",
        resolution: row.resolution,
        resolvedAt: new Date(row.resolvedAt).toISOString(),
      };
    }
  } catch {
    outcome = { state: "unconfirmed" };
  }
  const saved = { ...deployment, reportId, checkedAt, ...outcome };
  const name = checkName(reportId, checkedAt);
  const row = reportCheckRow(name, saved, handoff);
  await createMatchingReceipt(
    receipts,
    name,
    saved,
    "Conflicting observations at the same time. Check the report again.",
  );
  return row;
}
