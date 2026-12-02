import assert from "node:assert/strict";
import { lstat, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createPilotHttpClient } from "./pilot-http.js";
import { parsePilotDailyReport, readPilotDailyReport } from "./daily-report.js";
import { queueDelayState } from "./queue-follow-up.js";
import { createReceipt, readReceipt, receiptObject } from "./receipts.js";

type Receipt = Record<string, unknown>;
type Report = ReturnType<typeof parsePilotDailyReport>;
type Card = Report["cards"][number];
type Row = {
  card: Card["id"];
  href: string;
  verified: boolean;
  detail: string;
  observedAt?: string;
};

function cardCount(card: Card) {
  if (card.count === null) return "unknown";
  return `${card.state === "partial" ? "at least " : ""}${card.count}`;
}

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
    const observedAt = timestamp(observation.asOf);
    return {
      card: "questions",
      href,
      verified,
      observedAt,
      detail: `${detail} · report at ${observedAt}`,
    };
  }
  const report = id(data.reportId);
  assert.ok(name === `report-dismissal-${report}.json` && data.action === "dismiss");
  const staff = verified ? data.resolvedByUserId : data.requestedByUserId;
  assert.ok(typeof staff === "string" && staff);
  const observedAt = verified ? timestamp(data.resolvedAt) : undefined;
  const detail = observedAt
    ? `dismissed · resolved at ${observedAt}`
    : "dismissal pending verification · time unrecorded";
  return {
    card: "reports",
    href: `/admin/community/reports?reportId=${report}`,
    verified,
    observedAt,
    detail,
  };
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
          asOf === null && coverage === "unavailable" ? undefined : timestamp(asOf);
        const quantity =
          count === null
            ? "count unknown"
            : `${coverage === "partial" ? "at least " : ""}${count} delayed`;
        const time = timestamp(checkedAt);
        const detail = `${outcome} · ${quantity} (${coverage}) · report time ${observedAt ?? "unrecorded"} · checked at ${time}`;
        const row: Row = {
          card: "jobs",
          href,
          verified: outcome === "cleared",
          observedAt,
          detail,
        };
        return { checkedAt: time, row };
      },
    );
    // Concurrent readers can finish in the same millisecond. UUIDs do not order their observations.
    if (!latest || check.checkedAt > latest.checkedAt) latest = check;
    else if (check.checkedAt === latest.checkedAt && check.row.detail !== latest.row.detail) {
      latest.row = {
        card: "jobs",
        href,
        observedAt: [latest.row.observedAt, check.row.observedAt]
          .filter((at) => at !== undefined)
          .sort()
          .at(-1),
        verified: false,
        detail: `conflicting checks at ${check.checkedAt} · recheck queue`,
      };
    }
  }
  assert.ok(latest);
  return latest.row;
}

type Listings = Map<string, { card: Card["id"]; at: string }>;

function rememberPreview(listings: Listings, report: Report) {
  const at = timestamp(report.asOf);
  for (const card of report.cards) {
    if (card.state === "unavailable") continue;
    for (const { href } of card.items ?? []) {
      const previous = listings.get(href);
      if (!previous || Date.parse(at) > Date.parse(previous.at)) {
        listings.set(href, { card: card.id, at });
      }
    }
  }
}

function startShift(data: Receipt) {
  const rows = new Map<string, Row>();
  const listings: Listings = new Map();
  assert.ok(
    data.schemaVersion === "np.community-operations-pilot.v1" &&
      data.scope === "isolated-community-pilot",
  );
  const { siteId, buildId, origin, dailyReport } = data;
  assert.ok(typeof siteId === "string" && siteId && typeof buildId === "string" && buildId);
  assert.ok(typeof origin === "string" && new URL(origin).origin === origin);
  if (dailyReport !== undefined) receiptObject(dailyReport);
  const report =
    dailyReport?.state === "available"
      ? parsePilotDailyReport(dailyReport, siteId, origin)
      : undefined;
  if (report) rememberPreview(listings, report);
  else assert.ok(!dailyReport || dailyReport.state === "unavailable");
  if (data.reportId !== undefined || data.reportResolvedAt !== undefined) {
    const observedAt = timestamp(data.reportResolvedAt);
    const href = `/admin/community/reports?reportId=${id(data.reportId)}`;
    rows.set(href, {
      card: "reports",
      href,
      observedAt,
      verified: true,
      detail: `dismissed at handoff · resolved at ${observedAt}`,
    });
  }
  return { rows, listings, handoff: data, siteId, origin, buildId, report };
}

type Shift = ReturnType<typeof startShift>;
const closeSchema = "np.community-shift-close.v1";

function closeName(asOf: string) {
  return `shift-close-${Date.parse(asOf)}.json`;
}

async function readCloses(dir: string, names: Set<string>, shift: Shift) {
  let latest: Report | undefined;
  for (const name of names) {
    if (!name.startsWith("shift-close-") || !name.endsWith(".json")) continue;
    const report = await fromReceipt(dir, name, (saved) => {
      assert.equal(saved.schemaVersion, closeSchema);
      sameDeployment(saved, shift.handoff);
      receiptObject(saved.dailyReport);
      assert.equal(saved.dailyReport.state, "available");
      const report = parsePilotDailyReport(saved.dailyReport, shift.siteId, shift.origin);
      assert.ok(
        closeName(report.asOf) === name &&
          report.cards.some((card) => card.state !== "unavailable"),
      );
      assert.ok(!shift.report || Date.parse(report.asOf) >= Date.parse(shift.report.asOf));
      return report;
    });
    rememberPreview(shift.listings, report);
    if (!latest || Date.parse(report.asOf) > Date.parse(latest.asOf)) latest = report;
  }
  return latest;
}

function reconcileListings({ rows, listings }: Shift) {
  for (const [href, { card, at }] of listings) {
    const action = rows.get(href);
    if (!action) {
      rows.set(href, {
        href,
        card,
        observedAt: at,
        verified: false,
        detail: `no follow-up recorded · last listed at ${at}`,
      });
      continue;
    }
    action.detail += ` · last listed at ${at}`;
    if (action.verified && action.observedAt && Date.parse(at) > Date.parse(action.observedAt)) {
      action.verified = false;
      action.detail += " · recheck previous outcome";
    }
  }
}

function describeShift(shift: Shift, closing: Report | undefined) {
  const { siteId, origin, buildId } = shift;
  const lines = [
    `Recorded handoff for ${JSON.stringify(siteId)} at ${origin} (build ${JSON.stringify(buildId)})`,
  ];
  const coverageNotes: string[] = [];
  const source = closing ? "shift close" : "handoff";
  const baseline = closing ?? shift.report;
  if (baseline) {
    lines.push(
      `${closing ? "Previous shift close" : "Daily report"} at ${timestamp(baseline.asOf)}`,
    );
    for (const card of baseline.cards) {
      lines.push(`  ${card.id}: ${cardCount(card)} (${card.state})`);
      const length = card.items?.length ?? 0;
      if (card.state !== "complete") {
        coverageNotes.push(
          `  ${card.id} — ${card.state} coverage at ${source}; refresh the daily report.`,
        );
      } else if (card.id !== "jobs" && card.count !== null && card.count > length) {
        coverageNotes.push(
          `  ${card.id} — ${source} lists ${length} of ${card.count}; review the current report.`,
        );
      }
    }
  } else
    coverageNotes.push(
      "  Daily report unavailable or unrecorded at handoff; refresh the daily report.",
    );
  return { ...shift, baseline, source, lines, coverageNotes };
}

async function readCurrentReport({ siteId, origin, buildId }: Shift) {
  const configuredOrigin = process.env.SITE_URL;
  const password = process.env.NP_COMMUNITY_PILOT_PASSWORD;
  assert.ok(
    process.env.NP_COMMUNITY_OPERATIONS_PILOT === "1" && password,
    "Configure the pilot requester for a live comparison.",
  );
  assert.ok(
    siteId === "default" && configuredOrigin === origin,
    "The handoff does not match the configured pilot site.",
  );
  const deployedBuild = (await readFile(".next/BUILD_ID", "utf8")).trim();
  assert.ok(buildId === deployedBuild, "The handoff belongs to a different build.");
  const { login, request } = createPilotHttpClient(configuredOrigin, password);
  return readPilotDailyReport(siteId, origin, async (path) => {
    const session = await login("requester", false);
    return request(path, session);
  });
}

async function closeShift(dir: string, shift: ReturnType<typeof describeShift>) {
  const report = await readCurrentReport(shift);
  assert.ok(
    report.state === "available" && report.cards.some((card) => card.state !== "unavailable"),
    "Could not read a usable current report. No shift close saved.",
  );
  const time = Date.parse(report.asOf);
  assert.ok(
    (!shift.baseline || time >= Date.parse(shift.baseline.asOf)) &&
      [...shift.rows.values()].every(
        (row) => !row.observedAt || time >= Date.parse(row.observedAt),
      ),
    "The report predates recorded evidence. No shift close saved.",
  );
  const name = closeName(report.asOf);
  const saved = {
    schemaVersion: closeSchema,
    siteId: shift.siteId,
    origin: shift.origin,
    buildId: shift.buildId,
    dailyReport: { ...report, asOf: timestamp(report.asOf) },
  };
  try {
    await createReceipt(join(dir, name), saved);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    const matches = await fromReceipt(dir, name, (existing) => isDeepStrictEqual(existing, saved));
    assert.ok(matches, "A different shift close already exists at this report time.");
    return `Shift already closed at ${timestamp(report.asOf)}.`;
  }
  return `Saved shift close at ${timestamp(report.asOf)}.`;
}

function previewChange(baseline: Card | undefined, href: string, source: string) {
  if (!baseline || baseline.state === "unavailable" || (!baseline.items && baseline.count !== 0))
    return `listed now; ${source} preview unavailable`;
  return baseline.items?.some((item) => item.href === href) ? "still listed" : "new to the preview";
}

async function liveSummary(shift: ReturnType<typeof describeShift>) {
  const { rows, lines, baseline, source } = shift;
  const result = await readCurrentReport(shift);
  let current: Report | undefined;
  if (!baseline) lines.push("Daily report unavailable or unrecorded at handoff.");
  lines.push("");
  if (result.state !== "available") {
    const status = "httpStatus" in result ? ` (HTTP ${result.httpStatus})` : "";
    lines.push(`Current report unavailable${status}. Check the staff session and daily report.`);
  } else if (baseline && Date.parse(result.asOf) < Date.parse(baseline.asOf)) {
    lines.push(
      `Report at ${timestamp(result.asOf)} predates the ${source}. Refresh to confirm current work.`,
    );
  } else {
    current = result;
    lines.push(`Current daily report at ${timestamp(current.asOf)}`);
  }

  const listed: string[] = [];
  const unconfirmed: string[] = [];
  const outcomes: string[] = [];
  const seen = new Set<string>();
  if (!current) unconfirmed.push("  Refresh the report to identify currently listed work.");
  if (current) {
    for (const card of current.cards) {
      const items = card.items ?? [];
      lines.push(
        `  ${card.id}: ${cardCount(card)} (${card.state}) · ${items.length} preview links`,
      );
      if (card.state !== "complete") {
        unconfirmed.push(`  ${card.id} — ${card.state} coverage; other items may be unobserved.`);
      } else if (card.id !== "jobs" && card.count !== null && card.count > items.length) {
        unconfirmed.push(
          `  ${card.id} — only ${items.length} of ${card.count} items appear in the preview.`,
        );
      }
      if (card.state === "unavailable") continue;
      const previousCard = baseline?.cards.find(({ id }) => id === card.id);
      for (const item of items) {
        if (seen.has(item.href)) continue;
        seen.add(item.href);
        const previous = rows.get(item.href);
        const link = JSON.stringify(item.href);
        if (previous && previous.card !== card.id) {
          unconfirmed.push(`  ${link} — listed under a different card; check the source.`);
          continue;
        }
        if (previous?.observedAt && Date.parse(current.asOf) < Date.parse(previous.observedAt)) {
          unconfirmed.push(
            `  ${link} — report predates recorded evidence · recorded: ${previous.detail}`,
          );
          continue;
        }
        const change = previewChange(previousCard, item.href, source);
        const count =
          item.count === undefined
            ? ""
            : ` · ${card.state === "partial" ? "at least " : ""}${item.count} delayed`;
        const recheck = previous?.verified ? " · recheck previous outcome" : "";
        listed.push(
          `  ${link} — ${change}${count}${recheck} · recorded: ${previous?.detail ?? "no follow-up recorded"}`,
        );
      }
    }
    if (!current.cards.some(({ id }) => id === "reports"))
      lines.push("  reports: not included in this staff report");
  }
  for (const row of [...rows.values()].sort((a, b) => a.href.localeCompare(b.href))) {
    if (seen.has(row.href)) continue;
    const card = current?.cards.find(({ id }) => id === row.card);
    let reason = "current report unavailable";
    if (current) {
      if (!card) reason = "card not included";
      else if (card.state === "unavailable") reason = "source unavailable";
      else if (row.observedAt && Date.parse(current.asOf) < Date.parse(row.observedAt))
        reason = "report predates recorded evidence";
      else reason = "absent from the current preview";
    }
    const group = row.verified ? outcomes : unconfirmed;
    group.push(`  ${JSON.stringify(row.href)} — ${reason} · recorded: ${row.detail}`);
  }
  if (current)
    lines.push(
      "",
      "Listed in current preview",
      ...(listed.length ? listed : ["  No current items to show here."]),
    );
  lines.push(
    "",
    "Needs confirmation",
    ...(unconfirmed.length ? unconfirmed : ["  No recorded items to recheck."]),
  );
  if (outcomes.length) lines.push("", "Verified outcomes", ...outcomes);
  return lines.join("\n");
}

async function shiftSummary(dir: string, mode?: "--live" | "--close") {
  const original = await fromReceipt(dir, "operations-handoff.json", startShift);
  const entries = await readdir(dir, { withFileTypes: true });
  const names = new Set(entries.map(({ name }) => name));
  const closing = await readCloses(dir, names, original);
  const shift = describeShift(original, closing);
  const { rows, lines, coverageNotes, handoff } = shift;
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
  reconcileListings(shift);
  if (mode === "--live") return liveSummary(shift);
  if (mode === "--close") return closeShift(dir, shift);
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

const [directory, mode, ...extra] = process.argv.slice(2);
if (!directory || extra.length || (mode !== undefined && mode !== "--live" && mode !== "--close")) {
  console.error("Usage: shift-summary.ts <receipt-directory> [--live | --close]");
  process.exitCode = 1;
} else {
  shiftSummary(directory, mode).then(
    (summary) => console.log(summary),
    (error: Error) => {
      console.error(error.message);
      process.exitCode = 1;
    },
  );
}
