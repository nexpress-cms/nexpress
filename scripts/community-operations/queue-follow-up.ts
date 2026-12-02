import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { readPilotDailyReport } from "./daily-report.js";
import { createReceipt, readReceipt, receiptObject } from "./receipts.js";
import { handoffDailyReport, readShiftCloses } from "./saved-reports.js";

type DailyReport = Awaited<ReturnType<typeof readPilotDailyReport>>;
type Observation = {
  asOf: string | null;
  coverage: "complete" | "partial" | "unavailable";
  count: number | null;
};

export function queueDelayState({ count, coverage }: Pick<Observation, "count" | "coverage">) {
  if (count !== null && count > 0) return "delayed";
  return coverage === "complete" ? "cleared" : "unconfirmed";
}

function queueFromLink(href: string, siteJobQueues: readonly string[]) {
  const queue = siteJobQueues.find(
    (name) => href === `/admin/jobs?name=${encodeURIComponent(name)}`,
  );
  assert.ok(queue, "Select a queue link from the daily report's delayed jobs card.");
  return queue;
}

function observeQueue(
  report: DailyReport,
  siteId: string,
  href: string,
  siteJobQueues: readonly string[],
): Observation {
  if (report.state !== "available") return { asOf: null, coverage: "unavailable", count: null };
  assert.equal(report.siteId, siteId);
  const card = report.cards.find((card) => card.id === "jobs");
  assert.ok(card);
  const { asOf } = report;
  if (card.state === "unavailable") return { asOf, coverage: "unavailable", count: null };
  assert.ok(card.items && (card.state === "complete" || card.state === "partial"));
  const counts = new Map<string, number>();
  let total = 0;
  for (const item of card.items) {
    const name = queueFromLink(item.href, siteJobQueues);
    let count = item.count;
    if (count === undefined) {
      // Older v1 reports put the queue count only in this exact label.
      count = Number(/\(([1-9]\d*)\)$/u.exec(item.label)?.[1]);
      assert.equal(item.label, `${name} (${count})`, "Missing queue count in the saved report.");
    }
    assert.ok(Number.isSafeInteger(count) && count > 0 && !counts.has(item.href));
    counts.set(item.href, count);
    total += count;
  }
  // An omitted queue can count as zero only if every observed job is accounted for.
  assert.equal(total, card.count, "The queue items do not account for the reported count.");
  return { asOf, coverage: card.state, count: counts.get(href) ?? 0 };
}

export async function checkPilotQueue(input: {
  receipts: string;
  siteJobQueues: readonly string[];
  siteId: string;
  origin: string;
  buildId: string;
  href: string;
  handoff: Record<string, unknown>;
  readReport: () => Promise<DailyReport>;
}) {
  const { siteId, origin, buildId, href, handoff, siteJobQueues } = input;
  assert.equal(handoff.schemaVersion, "np.community-operations-pilot.v1");
  assert.equal(handoff.scope, "isolated-community-pilot");
  assert.deepEqual([handoff.siteId, handoff.origin, handoff.buildId], [siteId, origin, buildId]);
  const queue = queueFromLink(href, siteJobQueues);
  const subject = { siteId, origin, buildId, queue, href };
  const dir = join(input.receipts, `queue-follow-up-${queue}`);
  const firstPath = join(dir, "first.json");
  const first = await readReceipt(firstPath);
  const original = handoffDailyReport(handoff.dailyReport, siteId, origin);
  let savedDelay: Observation | undefined;
  function rememberDelay(report: NonNullable<typeof original>) {
    const observation = observeQueue(report, siteId, href, siteJobQueues);
    if (
      observation.count !== null &&
      observation.count > 0 &&
      (!savedDelay?.asOf || Date.parse(report.asOf) >= Date.parse(savedDelay.asOf))
    )
      savedDelay = observation;
  }
  if (original && !first) rememberDelay(original);
  const closing = await readShiftCloses(
    input.receipts,
    await readdir(input.receipts),
    subject,
    original?.asOf,
    (report) => {
      if (
        !first &&
        report.cards.find((card) => card.id === "jobs")?.items?.some((item) => item.href === href)
      ) {
        rememberDelay(report);
      }
    },
  );
  const after = observeQueue(await input.readReport(), siteId, href, siteJobQueues);
  const lastReport = closing ?? original;
  assert.ok(
    !lastReport || !after.asOf || Date.parse(after.asOf) >= Date.parse(lastReport.asOf),
    "The report predates recorded evidence.",
  );

  const checkedAt = new Date().toISOString();

  function comparison(before: Observation) {
    assert.ok(
      before.asOf &&
        Number.isFinite(Date.parse(before.asOf)) &&
        before.count !== null &&
        before.count > 0,
    );
    assert.ok(
      !after.asOf || Date.parse(after.asOf) >= Date.parse(before.asOf),
      "The report predates the selected observation.",
    );
    const state = queueDelayState(after);
    const change =
      after.asOf !== null &&
      Date.parse(before.asOf) !== Date.parse(after.asOf) &&
      before.coverage === "complete" &&
      after.coverage === "complete" &&
      after.count !== null
        ? after.count - before.count
        : null;
    return { subject, before, after, checkedAt, state, change };
  }
  async function saveRecheck(saved: Record<string, unknown>) {
    assert.deepEqual(
      saved.subject,
      subject,
      "The selection belongs to a different deployment or queue.",
    );
    const before = saved.before;
    receiptObject(before);
    const { asOf, count, coverage } = before;
    assert.ok(
      typeof asOf === "string" &&
        typeof count === "number" &&
        Number.isSafeInteger(count) &&
        (coverage === "complete" || coverage === "partial"),
    );
    const result = comparison({ asOf, count, coverage });
    const path = join(dir, `${checkedAt.replaceAll(":", "-")}-${randomUUID()}.json`);
    await createReceipt(path, result);
    return { result, path };
  }
  if (first) return saveRecheck(first);

  const before = savedDelay ?? after;
  assert.ok(
    before.count !== null && before.count > 0,
    `Select a delayed queue listed in the handoff, a shift close or the current report. Current Jobs coverage is ${after.coverage}.`,
  );
  const result = comparison(before);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  try {
    await createReceipt(firstPath, result);
    return { result, path: firstPath };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    const winner = await readReceipt(firstPath);
    assert.ok(winner);
    return saveRecheck(winner);
  }
}
