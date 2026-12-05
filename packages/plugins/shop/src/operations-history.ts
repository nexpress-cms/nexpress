import {
  npIsShopCheckReport,
  npProjectShopShiftReport,
  npShopShiftDueAt,
  npShopShiftPageLength,
  npShopShiftReportLimits,
  type NpShopCheckReport,
  type NpShopCheckState,
} from "@nexpress/core/agent-contract";
import { type NpDb, npPluginStorage } from "@nexpress/core/db";
import { and, asc, between, eq, gt, lte, or } from "drizzle-orm";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";

const scheduleKey = "operations-shift:schedule";
const checkPrefix = "operations-shift:check:";
const retentionMs = npShopShiftReportLimits.days * 86_400_000;

function checkKey(sequence: number) {
  return checkPrefix + String(sequence).padStart(16, "0");
}

function scope(siteId: string) {
  return and(eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID), eq(npPluginStorage.siteId, siteId));
}

function timestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.length !== 24) return false;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString() === value;
}

type ShiftSchedule = { startedAt: string; pendingGapDueAt: string | null };

async function readSchedule(tx: NpShopTransaction, siteId: string): Promise<ShiftSchedule | null> {
  const [row] = await tx
    .select({ value: npPluginStorage.value, expiresAt: npPluginStorage.expiresAt })
    .from(npPluginStorage)
    .where(and(scope(siteId), eq(npPluginStorage.key, scheduleKey)));
  if (!row) return null;
  const { value } = row;
  if (row.expiresAt === null) {
    if (timestamp(value)) return { startedAt: value, pendingGapDueAt: null };
    if (
      value &&
      typeof value === "object" &&
      "startedAt" in value &&
      "pendingGapDueAt" in value &&
      timestamp(value.startedAt) &&
      timestamp(value.pendingGapDueAt) &&
      value.pendingGapDueAt < value.startedAt
    )
      return { startedAt: value.startedAt, pendingGapDueAt: value.pendingGapDueAt };
  }
  throw new Error("Cannot read the Shop check schedule.");
}

function firstMissedDue(state: NpShopCheckState, schedule: ShiftSchedule | null, now: Date) {
  if (!schedule) return null;
  if (now.toISOString() < schedule.startedAt)
    throw new Error("The Shop check clock predates its schedule.");
  if (schedule.pendingGapDueAt) return schedule.pendingGapDueAt;
  const due = npShopShiftDueAt(state, schedule.startedAt);
  return due &&
    now.getTime() > Date.parse(due) + npShopShiftReportLimits.schedulerGraceMinutes * 60_000
    ? due
    : null;
}

async function writeSchedule(
  tx: NpShopTransaction,
  siteId: string,
  schedule: ShiftSchedule,
  now: Date,
) {
  // A timestamp alone records a schedule with no outstanding missed check.
  const value = schedule.pendingGapDueAt ? schedule : schedule.startedAt;
  await tx
    .insert(npPluginStorage)
    .values({ pluginId: NP_SHOP_PLUGIN_ID, siteId, key: scheduleKey, value, updatedAt: now })
    .onConflictDoUpdate({
      target: [npPluginStorage.pluginId, npPluginStorage.siteId, npPluginStorage.key],
      set: { value, updatedAt: now, expiresAt: null },
    });
}

/** Carry a known missed check across a pause or cadence change until it can be reported. */
export async function resetShiftSchedule(
  tx: NpShopTransaction,
  previous: NpShopCheckState,
  now: Date,
) {
  const schedule = await readSchedule(tx, previous.siteId);
  const pendingGapDueAt = firstMissedDue(previous, schedule, now);
  await writeSchedule(tx, previous.siteId, { startedAt: now.toISOString(), pendingGapDueAt }, now);
}

function shiftRow(siteId: string, report: NpShopCheckReport, gapDueAt: string | null) {
  const updatedAt = new Date(report.checkedAt);
  return {
    pluginId: NP_SHOP_PLUGIN_ID,
    siteId,
    key: checkKey(report.sequence),
    value: { siteId, report, gapDueAt },
    updatedAt,
    expiresAt: new Date(updatedAt.getTime() + retentionMs),
  };
}

export async function pruneShiftHistory(
  db: Pick<NpDb, "delete">,
  siteId: string,
  now: Date,
  latestSequence: number,
) {
  await db
    .delete(npPluginStorage)
    .where(
      and(
        scope(siteId),
        between(npPluginStorage.key, checkKey(0), checkKey(Number.MAX_SAFE_INTEGER)),
        or(
          lte(npPluginStorage.expiresAt, now),
          lte(
            npPluginStorage.key,
            checkKey(Math.max(0, latestSequence - npShopShiftReportLimits.checks)),
          ),
        ),
      ),
    );
}

/** Called only after the report CAS won, inside that same transaction. */
export async function recordShiftCheck(
  tx: NpShopTransaction,
  previous: NpShopCheckState,
  report: NpShopCheckReport,
  now: Date,
) {
  const { siteId } = previous;
  const schedule = await readSchedule(tx, siteId);
  const gapDueAt = firstMissedDue(previous, schedule, now);

  // Preserve the one observation available on upgrade. Later staff edits to the
  // live report (e.g. a replenishment plan) never rewrite a recorded check.
  if (previous.report && Date.parse(previous.report.checkedAt) + retentionMs > now.getTime()) {
    const key = checkKey(previous.report.sequence);
    const [existing] = await tx
      .select({ key: npPluginStorage.key })
      .from(npPluginStorage)
      .where(and(scope(siteId), eq(npPluginStorage.key, key)));
    if (!existing) await tx.insert(npPluginStorage).values(shiftRow(siteId, previous.report, null));
  }
  if (!schedule || schedule.pendingGapDueAt) {
    await writeSchedule(
      tx,
      siteId,
      { startedAt: schedule?.startedAt ?? now.toISOString(), pendingGapDueAt: null },
      now,
    );
  }
  await tx.insert(npPluginStorage).values(shiftRow(siteId, report, gapDueAt));
  await pruneShiftHistory(tx, siteId, now, report.sequence);
}

function readStoredCheck(
  siteId: string,
  row: { key: string; value: unknown; expiresAt: Date | null },
): { report: NpShopCheckReport; gapDueAt: string | null } {
  const { value } = row;
  if (
    value &&
    typeof value === "object" &&
    "siteId" in value &&
    value.siteId === siteId &&
    "report" in value &&
    "gapDueAt" in value
  ) {
    const { report, gapDueAt } = value;
    if (
      npIsShopCheckReport(report) &&
      row.key === checkKey(report.sequence) &&
      row.expiresAt?.getTime() === Date.parse(report.checkedAt) + retentionMs &&
      (gapDueAt === null || (timestamp(gapDueAt) && gapDueAt < report.checkedAt))
    ) {
      return { report, gapDueAt };
    }
  }
  throw new Error("Cannot read the saved Shop check history.");
}

export async function readShiftHistory(
  tx: NpShopTransaction,
  state: NpShopCheckState,
  sinceSequence: number,
  now: Date,
) {
  const latest = state.report;
  const history: ReturnType<typeof readStoredCheck>[] = [];
  let after = Math.max(sinceSequence, (latest?.sequence ?? 0) - npShopShiftReportLimits.checks);
  let pageFull = false;
  while (latest && after < latest.sequence && !pageFull) {
    // Keep a quiet overnight shift on one page, while reading only a few potentially
    // large reports at a time. The primary key serves this ordered range.
    const limit = Math.min(4, npShopShiftReportLimits.pageSize - history.length);
    const rows = await tx
      .select({
        key: npPluginStorage.key,
        value: npPluginStorage.value,
        expiresAt: npPluginStorage.expiresAt,
      })
      .from(npPluginStorage)
      .where(
        and(
          scope(state.siteId),
          gt(npPluginStorage.key, checkKey(after)),
          lte(npPluginStorage.key, checkKey(latest.sequence)),
          gt(npPluginStorage.expiresAt, now),
        ),
      )
      .orderBy(asc(npPluginStorage.key))
      .limit(limit);
    if (!rows.length) break;
    for (const row of rows) {
      const check = readStoredCheck(state.siteId, row);
      history.push(check);
      after = check.report.sequence;
    }
    pageFull =
      history.length === npShopShiftReportLimits.pageSize ||
      npShopShiftPageLength(history) < history.length;
    if (rows.length < limit) break;
  }
  if (
    latest &&
    !pageFull &&
    latest.sequence > after &&
    Date.parse(latest.checkedAt) + retentionMs > now.getTime()
  ) {
    history.push({ report: latest, gapDueAt: null });
  }
  const schedule = await readSchedule(tx, state.siteId);
  return npProjectShopShiftReport({
    state,
    sinceSequence,
    now: now.toISOString(),
    scheduleStartedAt: schedule?.startedAt ?? null,
    history,
  });
}
