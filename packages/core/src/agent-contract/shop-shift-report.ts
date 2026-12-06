import { npIsCanonicalSiteId, npSiteIdPattern } from "../sites/id-contract.js";
import { analyzeAgentCanonicalJsonValueWithLimits } from "./canonical-foundation.js";
import {
  npIsShopCheckReport,
  npShopOperationsRecipe,
  npShopReplenishmentQuantityLimit,
  type NpShopCheckItem,
  type NpShopCheckReport,
  type NpShopCheckState,
  type NpShopReplenishmentPlan,
} from "./shop-operations.js";
import type { NpAgentJsonObject, NpAgentJsonSchema, NpAgentJsonValue } from "./types.js";

export const npShopShiftReportLimits = {
  days: 7,
  checks: 96,
  pageSize: 96,
  schedulerGraceMinutes: 15,
} as const;

const pageBytes = 3 * 1024 * 1024;
const maxItems =
  2 * npShopOperationsRecipe.sources.length * npShopOperationsRecipe.maxTrackedItemsPerSource;
const graceMs = npShopShiftReportLimits.schedulerGraceMinutes * 60_000;
const freshnessValues = ["disabled", "never-checked", "current", "overdue", "unknown"] as const;

type ShiftCheck = Omit<NpShopCheckReport, "items"> & {
  items: (Omit<NpShopCheckItem, "replenishmentPlan"> & {
    replenishmentPlan?: Pick<NpShopReplenishmentPlan, "quantity" | "expectedDate">;
  })[];
  gapDueAt: string | null;
};

export type NpShopShiftReport = {
  schemaVersion: "np.shop-shift-report.v1";
  siteId: string;
  sinceSequence: number;
  latestSequence: number;
  nextSequence: number;
  hasMore: boolean;
  historyGap: boolean;
  lastCheckedAt: string | null;
  nextDueAt: string | null;
  freshness: (typeof freshnessValues)[number];
  checks: ShiftCheck[];
};

export function npShopShiftDueAt(
  state: NpShopCheckState,
  scheduleStartedAt: string | null,
): string | null {
  if (!state.settings.enabled) return null;
  if (!state.report) return scheduleStartedAt;
  const due = Date.parse(state.report.checkedAt) + state.settings.intervalMinutes * 60_000;
  return new Date(
    Math.max(due, scheduleStartedAt ? Date.parse(scheduleStartedAt) : 0),
  ).toISOString();
}

function scheduleFreshness(
  state: NpShopCheckState,
  due: string | null,
  now: string,
): NpShopShiftReport["freshness"] {
  if (!state.settings.enabled) return "disabled";
  if (!due) return "unknown";
  if (Date.parse(now) > Date.parse(due) + graceMs) return "overdue";
  return state.report ? "current" : "never-checked";
}

function missingHistory(since: number, latest: number, checks: readonly ShiftCheck[]) {
  if (!checks.length) return since < latest;
  return checks.some(
    (check, i) => check.sequence !== (i === 0 ? since : checks[i - 1].sequence) + 1,
  );
}

type ShiftObservation = { report: NpShopCheckReport; gapDueAt: string | null };

// Group small checks within this budget. A larger valid check travels alone so its cursor advances.
const maxPageItems = 768;
const encoder = new TextEncoder();

/** Take complete observations so a sequence cursor never skips part of a check. */
export function npShopShiftPageLength(history: readonly ShiftObservation[]): number {
  let bytes = 1024; // Reserve space for the response header and array delimiters.
  let items = 0;
  let length = 0;
  for (const { report, gapDueAt } of history) {
    if (
      length === npShopShiftReportLimits.pageSize ||
      (length > 0 && items + report.items.length > maxPageItems)
    )
      break;
    bytes += encoder.encode(JSON.stringify({ ...report, gapDueAt })).length + 1;
    if (bytes > pageBytes) {
      if (!length) throw new Error("Shop observation exceeds the report page limit.");
      break;
    }
    items += report.items.length;
    length++;
  }
  return length;
}

/** The reader supplies retained observations after the cursor, in ascending sequence order. */
export function npProjectShopShiftReport({
  state,
  sinceSequence,
  now,
  scheduleStartedAt,
  history,
}: {
  state: NpShopCheckState;
  sinceSequence: number;
  now: string;
  scheduleStartedAt: string | null;
  history: readonly ShiftObservation[];
}): NpShopShiftReport {
  const latestSequence = state.report?.sequence ?? 0;
  const nextDueAt = npShopShiftDueAt(state, scheduleStartedAt);
  const checks = history
    .slice(0, npShopShiftPageLength(history))
    .map(({ report, gapDueAt }) => ({ ...report, gapDueAt }));
  const nextSequence = checks.at(-1)?.sequence ?? latestSequence;
  return {
    schemaVersion: "np.shop-shift-report.v1",
    siteId: state.siteId,
    sinceSequence,
    latestSequence,
    nextSequence,
    hasMore: nextSequence < latestSequence,
    historyGap: missingHistory(sinceSequence, latestSequence, checks),
    lastCheckedAt: state.report?.checkedAt ?? null,
    nextDueAt,
    freshness: scheduleFreshness(state, nextDueAt, now),
    checks,
  };
}

const count = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const time = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length === 24 &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;

function objectSchema(
  properties: NpAgentJsonObject,
  required = Object.keys(properties),
): NpAgentJsonObject {
  return { type: "object", properties, required, additionalProperties: false };
}
const counterSchema = (minimum: number) => ({
  type: "integer",
  minimum,
  maximum: Number.MAX_SAFE_INTEGER,
});
const timeSchema = () => ({ type: "string", minLength: 24, maxLength: 24, format: "date-time" });
const nullableTime = () => ({ oneOf: [timeSchema(), { type: "null" }] });
const textSchema = (maxLength: number) => ({ type: "string", minLength: 1, maxLength });
const enumSchema = (values: readonly string[]) => ({
  type: "string",
  enum: [...values],
  maxLength: Math.max(...values.map((value) => value.length)),
});
const sourceProperties = (schema: () => NpAgentJsonValue) =>
  Object.fromEntries(npShopOperationsRecipe.sources.map((source) => [source, schema()]));
const itemFields = {
  source: enumSchema(npShopOperationsRecipe.sources),
  key: { ...textSchema(200), pattern: "^[a-zA-Z0-9_:.-]+$" },
  label: textSchema(320),
  priority: enumSchema(["urgent", "attention", "watch"]),
  evidence: textSchema(800),
  nextAction: textSchema(320),
  href: textSchema(256),
  status: enumSchema(["new", "ongoing", "resolved", "retired", "unconfirmed"]),
  firstSeenAt: timeSchema(),
  observedAt: timeSchema(),
};
const checkFields = {
  sequence: counterSchema(1),
  checkedAt: timeSchema(),
  gapDueAt: nullableTime(),
  coverage: objectSchema(
    sourceProperties(() => enumSchema(["complete", "partial", "unavailable"])),
    ["inventory", "returns", "notifications"],
  ),
  items: {
    type: "array",
    maxItems,
    items: objectSchema(
      {
        ...itemFields,
        replenishmentPlan: objectSchema({
          quantity: { type: "integer", minimum: 1, maximum: npShopReplenishmentQuantityLimit },
          expectedDate: { type: "string", pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$", maxLength: 10 },
        }),
      },
      Object.keys(itemFields),
    ),
  },
};
const fields = {
  schemaVersion: { const: "np.shop-shift-report.v1" },
  siteId: { ...textSchema(63), pattern: npSiteIdPattern },
  sinceSequence: counterSchema(0),
  latestSequence: counterSchema(0),
  nextSequence: counterSchema(0),
  hasMore: { type: "boolean" },
  historyGap: { type: "boolean" },
  lastCheckedAt: nullableTime(),
  nextDueAt: nullableTime(),
  freshness: enumSchema(freshnessValues),
  checks: {
    type: "array",
    maxItems: npShopShiftReportLimits.pageSize,
    items: objectSchema(
      {
        ...checkFields,
        untrackedUrgent: objectSchema(
          sourceProperties(() => counterSchema(1)),
          [],
        ),
      },
      Object.keys(checkFields),
    ),
  },
};

export const npShopShiftReportOutputSchema: NpAgentJsonSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  type: "object",
  additionalProperties: false,
  required: Object.keys(fields),
  properties: fields,
};

export function npParseShopShiftReport(value: unknown): NpShopShiftReport | null {
  const safe = analyzeAgentCanonicalJsonValueWithLimits(value, "shop.shiftReport", {
    maximumDepth: 8,
    maximumArrayItems: maxItems,
    maximumNodes: 15_000,
    maximumObjectProperties: 16,
    maximumStringCharacters: 800,
    maximumCanonicalBytes: pageBytes,
  });
  return safe.ok && validPage(safe.value) ? safe.value : null;
}

export function npIsShopShiftReport(value: unknown): value is NpShopShiftReport {
  return npParseShopShiftReport(value) !== null;
}

function validPage(v: NpAgentJsonValue): v is NpShopShiftReport {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  if (
    Object.keys(v).length !== Object.keys(fields).length ||
    !Object.keys(fields).every((k) => Object.hasOwn(v, k)) ||
    v.schemaVersion !== "np.shop-shift-report.v1" ||
    !npIsCanonicalSiteId(v.siteId) ||
    !count(v.sinceSequence) ||
    !count(v.latestSequence) ||
    !count(v.nextSequence) ||
    v.sinceSequence > v.nextSequence ||
    v.nextSequence > v.latestSequence ||
    (v.latestSequence === 0 ? v.lastCheckedAt !== null : !time(v.lastCheckedAt)) ||
    (v.nextDueAt !== null && !time(v.nextDueAt)) ||
    !freshnessValues.some((f) => f === v.freshness) ||
    (v.freshness === "disabled" || v.freshness === "unknown") !== (v.nextDueAt === null) ||
    (v.freshness === "never-checked" && v.lastCheckedAt !== null) ||
    (v.freshness === "current" && v.lastCheckedAt === null) ||
    !Array.isArray(v.checks) ||
    v.checks.length > npShopShiftReportLimits.pageSize
  )
    return false;
  const more = v.nextSequence < v.latestSequence;
  if (v.hasMore !== more) return false;
  let sequence = v.sinceSequence;
  let previousTime: string | null = null;
  let gap = false;
  let items = 0;
  for (const check of v.checks) {
    if (!check || typeof check !== "object" || Array.isArray(check)) return false;
    const { gapDueAt, ...report } = check;
    if (
      !npIsShopCheckReport(report) ||
      report.sequence <= sequence ||
      report.sequence > v.latestSequence ||
      !time(v.lastCheckedAt) ||
      report.checkedAt > v.lastCheckedAt ||
      (report.sequence === v.latestSequence && report.checkedAt !== v.lastCheckedAt) ||
      (previousTime !== null && report.checkedAt < previousTime) ||
      (gapDueAt !== null &&
        (!time(gapDueAt) || !(Date.parse(report.checkedAt) > Date.parse(gapDueAt) + graceMs)))
    )
      return false;
    items += report.items.length;
    if (v.checks.length > 1 && items > maxPageItems) return false;
    if (report.sequence !== sequence + 1) gap = true;
    sequence = report.sequence;
    previousTime = report.checkedAt;
  }
  if (!v.checks.length) {
    gap = sequence < v.latestSequence;
    sequence = v.latestSequence;
  }
  return v.nextSequence === sequence && v.historyGap === gap;
}
