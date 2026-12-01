import assert from "node:assert/strict";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import { parsePilotDailyReport } from "./daily-report.js";
import { queueDelayState } from "./queue-follow-up.js";
import { readReceipt, receiptObject } from "./receipts.js";

type Receipt = Record<string, unknown>;
type Row = { href: string; verified: boolean; detail: string };

function timestamp(value: unknown) {
  assert.ok(typeof value === "string" && Number.isFinite(Date.parse(value)));
  return new Date(value).toISOString();
}

function id(value: unknown) {
  assert.ok(
    typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/u.test(value),
  );
  return value;
}

async function fromReceipt<T>(dir: string, name: string, project: (data: Receipt) => T) {
  try {
    const path = join(dir, name);
    assert.ok((await lstat(path)).isFile());
    const data = await readReceipt(path);
    assert.ok(data);
    return project(data);
  } catch {
    throw new Error(`Check ${JSON.stringify(name)} for a missing, invalid or mismatched receipt.`);
  }
}

function sameDeployment(data: Receipt, handoff: Receipt) {
  assert.ok(
    data.siteId === handoff.siteId &&
      data.origin === handoff.origin &&
      data.buildId === handoff.buildId,
  );
}

function actionRow(name: string, data: Receipt, handoff: Receipt): Row {
  sameDeployment(data, handoff);
  assert.ok(data.state === "pending" || data.state === "verified");
  const verified = data.state === "verified";
  if (name.startsWith("question-follow-up")) {
    const question = id(data.questionId);
    const href = `/boards/questions/${question}`;
    assert.ok(
      data.href === href &&
        name ===
          (question === handoff.unansweredQuestionId
            ? "question-follow-up.json"
            : `question-follow-up-${question}.json`),
    );
    assert.ok(typeof data.memberId === "string" && data.memberId);
    const observation = verified ? data.after : data.before;
    receiptObject(observation);
    if (verified) assert.ok(typeof data.replyId === "string" && data.replyId);
    const detail = verified ? "reply verified" : "reply pending verification";
    return { href, verified, detail: `${detail} · report at ${timestamp(observation.asOf)}` };
  }
  const report = id(data.reportId);
  assert.ok(name === `report-dismissal-${report}.json` && data.action === "dismiss");
  const staff = verified ? data.resolvedByUserId : data.requestedByUserId;
  assert.ok(typeof staff === "string" && staff);
  const detail = verified
    ? `dismissed · resolved at ${timestamp(data.resolvedAt)}`
    : "dismissal pending verification · time unrecorded";
  return { href: `/admin/community/reports?reportId=${report}`, verified, detail };
}

async function latestQueue(dir: string, name: string, handoff: Receipt): Promise<Row> {
  const queue = name.slice("queue-follow-up-".length);
  assert.match(queue, /^[\w.-]+$/u);
  const href = `/admin/jobs?name=${queue}`;
  const files = await readdir(join(dir, name));
  assert.ok(files.includes("first.json"), `Missing first observation for ${queue}.`);
  let latest: { checkedAt: string; row: Row } | undefined;
  for (const file of files.filter((file) => file.endsWith(".json"))) {
    const check = await fromReceipt(
      dir,
      join(name, file),
      ({ subject, checkedAt, state, after }) => {
        receiptObject(subject);
        sameDeployment(subject, handoff);
        assert.ok(subject.queue === queue && subject.href === href);
        receiptObject(after);
        const { count, coverage, asOf } = after;
        if (coverage === "unavailable") assert.ok(count === null);
        else {
          assert.ok(coverage === "complete" || coverage === "partial");
          assert.ok(typeof count === "number" && Number.isSafeInteger(count) && count >= 0);
        }
        const outcome = queueDelayState({ count, coverage });
        assert.ok(state === outcome);
        const observedAt =
          asOf === null && coverage === "unavailable" ? "unrecorded" : timestamp(asOf);
        const quantity =
          count === null
            ? "count unknown"
            : `${coverage === "partial" ? "at least " : ""}${count} delayed`;
        const time = timestamp(checkedAt);
        const detail = `${outcome} · ${quantity} (${coverage}) · report time ${observedAt} · checked at ${time}`;
        return { checkedAt: time, row: { href, verified: outcome === "cleared", detail } };
      },
    );
    // Concurrent readers can finish in the same millisecond. UUIDs do not order their observations.
    if (!latest || check.checkedAt > latest.checkedAt) latest = check;
    else if (check.checkedAt === latest.checkedAt && check.row.detail !== latest.row.detail) {
      latest.row = {
        href,
        verified: false,
        detail: `conflicting checks at ${check.checkedAt} · recheck queue`,
      };
    }
  }
  assert.ok(latest);
  return latest.row;
}

function startShift(data: Receipt) {
  const rows = new Map<string, Row>();
  const lines: string[] = [];
  const coverageNotes: string[] = [];
  assert.ok(
    data.schemaVersion === "np.community-operations-pilot.v1" &&
      data.scope === "isolated-community-pilot",
  );
  const { siteId, buildId, origin, dailyReport } = data;
  assert.ok(typeof siteId === "string" && siteId && typeof buildId === "string" && buildId);
  assert.ok(typeof origin === "string" && new URL(origin).origin === origin);
  lines.push(
    `Recorded handoff for ${JSON.stringify(siteId)} at ${origin} (build ${JSON.stringify(buildId)})`,
  );
  if (dailyReport !== undefined) receiptObject(dailyReport);
  if (dailyReport?.state === "available") {
    const report = parsePilotDailyReport(dailyReport, siteId, origin);
    lines.push(`Daily report at ${timestamp(report.asOf)}`);
    for (const card of report.cards) {
      const count =
        card.count === null
          ? "unknown"
          : `${card.state === "partial" ? "at least " : ""}${card.count}`;
      lines.push(`  ${card.id}: ${count} (${card.state})`);
      const items = card.items ?? [];
      if (card.state !== "complete") {
        coverageNotes.push(
          `  ${card.id} — ${card.state} coverage at handoff; refresh the daily report.`,
        );
      } else if (card.id !== "jobs" && card.count !== null && card.count > items.length) {
        coverageNotes.push(
          `  ${card.id} — handoff lists ${items.length} of ${card.count}; review the current report.`,
        );
      }
      for (const { href } of items) {
        rows.set(href, {
          href,
          verified: false,
          detail: `no follow-up recorded · listed at ${timestamp(report.asOf)}`,
        });
      }
    }
  } else {
    assert.ok(!dailyReport || dailyReport.state === "unavailable");
    coverageNotes.push(
      "  Daily report unavailable or unrecorded at handoff; refresh the daily report.",
    );
  }
  if (data.reportId !== undefined || data.reportResolvedAt !== undefined) {
    const href = `/admin/community/reports?reportId=${id(data.reportId)}`;
    rows.set(href, {
      href,
      verified: true,
      detail: `dismissed at handoff · resolved at ${timestamp(data.reportResolvedAt)}`,
    });
  }
  return { rows, lines, coverageNotes, handoff: data };
}

async function shiftSummary(dir: string) {
  const { rows, lines, coverageNotes, handoff } = await fromReceipt(
    dir,
    "operations-handoff.json",
    startShift,
  );
  const entries = await readdir(dir, { withFileTypes: true });
  const names = new Set(entries.map(({ name }) => name));
  for (const entry of entries) {
    const { name } = entry;
    let row: Row;
    if (/^(?:question-follow-up(?:-.+)?|report-dismissal-.+)\.json$/u.test(name)) {
      row = await fromReceipt(dir, name, (data) => actionRow(name, data, handoff));
    } else if (name.startsWith("queue-follow-up-")) {
      assert.ok(entry.isDirectory(), `Expected a queue directory: ${JSON.stringify(name)}`);
      row = await latestQueue(dir, name, handoff);
    } else {
      if (/^question-follow-up(?:-.+)?\.json\.response$/u.test(name)) {
        assert.ok(
          names.has(name.slice(0, -".response".length)),
          `Missing reservation for ${JSON.stringify(name)}.`,
        );
      }
      continue;
    }
    rows.set(row.href, row);
  }
  for (const verified of [false, true]) {
    lines.push("", verified ? "Verified outcomes" : "Needs follow-up");
    const group = [...rows.values()]
      .filter((row) => row.verified === verified)
      .sort((a, b) => a.href.localeCompare(b.href));
    if (!verified) lines.push(...coverageNotes);
    for (const row of group) lines.push(`  ${JSON.stringify(row.href)} — ${row.detail}`);
    if (!group.length && (verified || !coverageNotes.length)) lines.push("  No recorded items.");
  }
  return lines.join("\n");
}

const [directory, ...extra] = process.argv.slice(2);
if (!directory || extra.length) {
  console.error("Usage: shift-summary.ts <receipt-directory>");
  process.exitCode = 1;
} else {
  shiftSummary(directory).then(
    (summary) => console.log(summary),
    (error: Error) => {
      console.error(error.message);
      process.exitCode = 1;
    },
  );
}
