import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { NpReportWireRow } from "@nexpress/core/community-contract";
import type { readPilotDailyReport } from "./daily-report.js";
import {
  assertSameDeployment,
  readReceipt,
  replaceReceipt,
  receiptId,
  receiptTimestamp,
} from "./receipts.js";

type DailyReport = Awaited<ReturnType<typeof readPilotDailyReport>>;

function reportPreview(report: DailyReport, siteId: string) {
  assert.ok(
    report.state === "available" && report.siteId === siteId,
    "The daily report is unavailable for this site.",
  );
  const card = report.cards.find(({ id }) => id === "reports");
  assert.ok(card?.state === "complete" && card.items, "The reports card is unavailable.");
  return card.items;
}

export function reportDismissalRow(
  name: string,
  data: Record<string, unknown>,
  handoff: Record<string, unknown>,
) {
  assertSameDeployment(data, handoff);
  assert.ok(data.state === "pending" || data.state === "verified");
  const verified = data.state === "verified";
  const report = receiptId(data.reportId);
  assert.ok(name === `report-dismissal-${report}.json` && data.action === "dismiss");
  const staff = verified ? data.resolvedByUserId : data.requestedByUserId;
  assert.ok(typeof staff === "string" && staff);
  const observedAt = verified ? receiptTimestamp(data.resolvedAt) : undefined;
  const detail = observedAt
    ? `dismissed · resolved at ${observedAt}`
    : "dismissal pending verification · time unrecorded";
  return {
    card: "reports" as const,
    href: `/admin/community/reports?reportId=${report}`,
    verified,
    observedAt,
    detail,
  };
}

export async function dismissPilotReport(input: {
  receipts: string;
  siteId: string;
  origin: string;
  buildId: string;
  reportId: string;
  staffUserId: string;
  handoff: Record<string, unknown>;
  readReport: () => Promise<DailyReport>;
  readRow: () => Promise<NpReportWireRow>;
  dismiss: () => Promise<NpReportWireRow>;
}) {
  const { siteId, origin, buildId, reportId, staffUserId, handoff } = input;
  assert.equal(handoff.schemaVersion, "np.community-operations-pilot.v1");
  assert.equal(handoff.scope, "isolated-community-pilot");
  assert.deepEqual([handoff.siteId, handoff.origin, handoff.buildId], [siteId, origin, buildId]);

  const href = `/admin/community/reports?reportId=${reportId}`;
  const path = join(input.receipts, `report-dismissal-${encodeURIComponent(reportId)}.json`);
  const prior = await readReceipt(path);
  let row = await input.readRow();
  assert.deepEqual(
    [row.siteId, row.id],
    [siteId, reportId],
    "The queue returned a different report.",
  );
  const subject = {
    siteId,
    origin,
    buildId,
    reportId,
    targetType: row.targetType,
    targetId: row.targetId,
    action: "dismiss" as const,
  };
  const pending = { ...subject, state: "pending", requestedByUserId: staffUserId };

  function verifiedReceipt(resolved: NpReportWireRow) {
    assert.deepEqual(
      [resolved.siteId, resolved.id, resolved.targetType, resolved.targetId],
      [siteId, reportId, subject.targetType, subject.targetId],
      "The dismissal does not match the selected report.",
    );
    assert.ok(
      resolved.resolution === "dismiss" &&
        resolved.resolvedByUserId === staffUserId &&
        resolved.resolvedAt,
      "The queue must confirm dismissal by the selected staff user.",
    );
    return {
      ...subject,
      state: "verified" as const,
      resolvedByUserId: staffUserId,
      resolvedAt: resolved.resolvedAt,
    };
  }

  let response: ReturnType<typeof verifiedReceipt> | undefined;
  if (!prior) {
    const items = reportPreview(await input.readReport(), siteId);
    assert.ok(
      items.some((item) => item.href === href),
      "Select an older unresolved report from the current reports card.",
    );
    assert.equal(row.resolvedAt, null, "The selected report has already been resolved.");
    // Only the process that reserves this report can submit a dismissal.
    await writeFile(path, JSON.stringify(pending) + "\n", { flag: "wx", mode: 0o600 });
    response = verifiedReceipt(await input.dismiss());
    row = await input.readRow();
  } else if (prior.state === "pending") {
    assert.deepEqual(prior, pending, "The reservation belongs to a different report or requester.");
  }

  const result = verifiedReceipt(row);
  if (response)
    assert.deepEqual(result, response, "The queue differs from the dismissal response.");
  if (prior && prior.state !== "pending")
    assert.deepEqual(prior, result, "The saved dismissal differs from the queue.");
  const items = reportPreview(await input.readReport(), siteId);
  assert.ok(
    !items.some((item) => item.href === href),
    "The dismissed report is still listed as unresolved.",
  );
  if (prior?.state !== "verified") await replaceReceipt(path, result);
  return result;
}
