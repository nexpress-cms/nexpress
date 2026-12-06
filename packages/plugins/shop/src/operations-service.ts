import {
  npIsShopCheckSettings,
  npIsShopDisputeKey,
  npParseShopDeliverySubject,
  npParseShopRefundKey,
  npParseShopDispatchKey,
  npShopDeliveryReviewActions,
  npShopRefundReviewActions,
  npShopDispatchReviewActions,
  npShopDisputeReviewActions,
  npShopDispatchShipmentActions,
  type NpShopDeliveryReview,
  type NpShopRefundReview,
  type NpShopDispatchReview,
  type NpShopDisputeReview,
  type NpShopDispatchShipmentReview,
  npIsShopCheckState,
  npIsShopReplenishmentPlan,
  npShopReplenishmentPlanAction,
  npParseShopReturnReceiptKey,
  npParseShopReturnInventoryKey,
  npShopReturnInventoryActions,
  npIsShopReturnInventoryEvidence,
  type NpShopReturnInventoryReview,
  type NpShopReturnInventoryResult,
  npParseShopReturnReviewKey,
  npShopOperationsRecipe,
  npShopReturnReceiptActions,
  npShopReturnReviewActions,
  type NpShopCheckSettings,
  type NpShopCheckState,
  type NpShopShiftReport,
  type NpShopReturnDecisionResult,
  type NpShopReturnReceiptResult,
  type NpShopReturnReceiptReview,
  type NpShopReturnReview,
} from "@nexpress/core/agent-contract";
import { npAuthUuidPattern } from "@nexpress/core/auth-contract";
import {
  getPluginAdminExtension,
  NpConflictError,
  NpForbiddenError,
  NpValidationError,
} from "@nexpress/core";
import { type NpDb, getDb, npPluginStorage, npSitePlugins } from "@nexpress/core/db";
import { requireSiteId, withCurrentSite } from "@nexpress/core/sites";
import type { NpPluginContext } from "@nexpress/plugin-sdk";
import { and, eq, sql } from "drizzle-orm";

import { npRequireShopFulfillmentShipInput } from "./fulfillment-contract.js";
import { readCurrentRefundEvidence } from "./operations-refunds.js";
import { readCurrentDeliveryEvidence } from "./operations-delivery-check.js";
import { readDisputeReview } from "./operations-disputes.js";
import {
  pruneShiftHistory,
  readShiftHistory,
  recordShiftCheck,
  resetShiftSchedule,
} from "./operations-history.js";
import { composeShopCheckReport } from "./operations-report.js";
import { readShopCheckSources } from "./operations-sources.js";
import { NP_SHOP_PLUGIN_ID } from "./order-draft-service.js";
import {
  npApproveShopReturn,
  npProcessShopFulfillment,
  npReadShopDispatchForReview,
  npReadShopShipmentForReview,
  npShipShopFulfillment,
  npReadShopReturnForReceipt,
  npReadShopReturnForInventory,
  npCompleteShopReturnInventory,
  npReadShopReturnForReview,
  npReceiveShopReturn,
  npRejectShopReturn,
} from "./order-service.js";
import {
  npRequireShopReturnApproveInput,
  npRequireShopReturnReceiveInput,
  npRequireShopReturnRejectInput,
} from "./return-contract.js";
import type { NpShopRuntime } from "./runtime.js";

const stateKey = "operations-check:v1";
const orderIdPattern = new RegExp(npAuthUuidPattern, "u");
const refreshMessage =
  "Shop operations settings or results changed. Refresh the recipe and try again.";
const invalidMessage = "Invalid Shop operations check settings or revision.";

function defaultState(siteId: string): NpShopCheckState {
  return {
    siteId,
    revision: 0,
    settings: {
      enabled: false,
      intervalMinutes: 60,
      returnReviewHours: 24,
      returnReceiptHours: 168,
      fulfillmentHours: npShopOperationsRecipe.defaultFulfillmentHours,
    },
    report: null,
  };
}

function stateRow(siteId: string) {
  return and(
    eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
    eq(npPluginStorage.siteId, siteId),
    eq(npPluginStorage.key, stateKey),
  );
}

function storedState(
  siteId: string,
  row: { value: unknown; expiresAt: Date | null } | undefined,
): NpShopCheckState {
  if (!row) return defaultState(siteId);
  if (
    row.expiresAt !== null ||
    !npIsShopCheckState(row.value) ||
    row.value.siteId !== siteId ||
    row.value.revision < 1
  ) {
    throw new Error("Cannot read the saved Shop operations check.");
  }
  return row.value;
}

async function loadState(
  siteId: string,
  db: Pick<NpDb, "select"> = getDb(),
): Promise<NpShopCheckState> {
  const [row] = await db
    .select({ value: npPluginStorage.value, expiresAt: npPluginStorage.expiresAt })
    .from(npPluginStorage)
    .where(stateRow(siteId));
  return storedState(siteId, row);
}

export async function readShopCheckState(): Promise<NpShopCheckState> {
  return loadState(await requireSiteId());
}

/** The host binds the admitted site before calling this read-only operation. */
export async function readShopShiftReport(sinceSequence: number): Promise<NpShopShiftReport> {
  if (!Number.isSafeInteger(sinceSequence) || sinceSequence < 0)
    throw new NpValidationError("Invalid Shop check cursor.", []);
  const siteId = await requireSiteId();
  if (
    !getPluginAdminExtension(NP_SHOP_PLUGIN_ID)?.studioRecipes?.some(
      (recipe) => recipe.id === npShopOperationsRecipe.id,
    )
  )
    throw new NpForbiddenError("shop.operations-check", "read");
  return getDb().transaction(
    async (tx) => {
      // The activation table is sparse. Read its override in the same snapshot;
      // a failed database read must never enable access to the report.
      const [override] = await tx
        .select({ enabled: npSitePlugins.enabled })
        .from(npSitePlugins)
        .where(
          and(eq(npSitePlugins.pluginId, NP_SHOP_PLUGIN_ID), eq(npSitePlugins.siteId, siteId)),
        );
      if (override?.enabled === false) throw new NpForbiddenError("shop.operations-check", "read");
      const state = await loadState(siteId, tx);
      if (sinceSequence > (state.report?.sequence ?? 0))
        throw new NpValidationError("Shop check cursor exceeds the latest check.", []);
      return readShiftHistory(tx, state, sinceSequence, new Date());
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

function hasKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function counter(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value < Number.MAX_SAFE_INTEGER
  );
}

function sameSettings(left: NpShopCheckSettings, right: NpShopCheckSettings): boolean {
  return (
    left.enabled === right.enabled &&
    left.intervalMinutes === right.intervalMinutes &&
    left.returnReviewHours === right.returnReviewHours &&
    left.returnReceiptHours === right.returnReceiptHours &&
    (left.fulfillmentHours ?? npShopOperationsRecipe.defaultFulfillmentHours) ===
      (right.fulfillmentHours ?? npShopOperationsRecipe.defaultFulfillmentHours)
  );
}

export async function configureShopCheck(input: unknown): Promise<NpShopCheckState> {
  if (
    !hasKeys(input, ["siteId", "revision", "settings"]) ||
    !counter(input.revision) ||
    !npIsShopCheckSettings(input.settings)
  ) {
    throw new NpValidationError(invalidMessage, []);
  }
  const { settings, revision } = input;
  const siteId = await requireSiteId();
  if (input.siteId !== siteId) throw new NpConflictError(refreshMessage);
  const db = getDb();
  return db.transaction(async (tx) => {
    if (revision === 0) {
      const state: NpShopCheckState = {
        siteId,
        revision: 1,
        settings: { fulfillmentHours: npShopOperationsRecipe.defaultFulfillmentHours, ...settings },
        report: null,
      };
      const created = await tx
        .insert(npPluginStorage)
        .values({ pluginId: NP_SHOP_PLUGIN_ID, siteId, key: stateKey, value: state })
        .onConflictDoNothing()
        .returning({ key: npPluginStorage.key });
      if (created.length) {
        if (state.settings.enabled) await resetShiftSchedule(tx, state, new Date());
        return state;
      }
    }
    const [row] = await tx
      .select({ value: npPluginStorage.value, expiresAt: npPluginStorage.expiresAt })
      .from(npPluginStorage)
      .where(stateRow(siteId))
      .for("update");
    const current = storedState(siteId, row);
    // Older clients do not send a dispatch target. Preserve the store's current target.
    const nextSettings = { ...current.settings, ...settings };
    // A retried save that lost its response can safely recover the winning settings.
    if (
      sameSettings(nextSettings, current.settings) &&
      (revision === current.revision || revision + 1 === current.revision)
    ) {
      return current;
    }
    if (revision !== current.revision) throw new NpConflictError(refreshMessage);
    const state: NpShopCheckState = { ...current, settings: nextSettings, revision: revision + 1 };
    if (
      nextSettings.enabled !== current.settings.enabled ||
      (nextSettings.enabled && nextSettings.intervalMinutes !== current.settings.intervalMinutes)
    )
      await resetShiftSchedule(tx, current, new Date());
    await tx
      .update(npPluginStorage)
      .set({ value: state, updatedAt: new Date() })
      .where(stateRow(siteId));
    return state;
  });
}

async function saveReplenishmentPlan(input: unknown): Promise<NpShopCheckState> {
  if (
    !hasKeys(input, ["siteId", "revision", "sequence", "key", "plan"]) ||
    !counter(input.revision) ||
    !counter(input.sequence) ||
    typeof input.key !== "string" ||
    !npIsShopReplenishmentPlan(input.plan)
  )
    throw new NpValidationError("Invalid inventory replenishment plan.", []);

  const siteId = await requireSiteId();
  if (input.siteId !== siteId) throw new NpConflictError(refreshMessage);
  const { key, plan, revision, sequence } = input;
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .select({ value: npPluginStorage.value, expiresAt: npPluginStorage.expiresAt })
      .from(npPluginStorage)
      .where(stateRow(siteId))
      .for("update");
    const state = storedState(siteId, row);
    const { report } = state;
    if (!state.settings.enabled || !report || report.sequence !== sequence)
      throw new NpConflictError(refreshMessage);
    const item = report.items.find((item) => item.source === "inventory" && item.key === key);
    if (!item || (item.status !== "new" && item.status !== "ongoing"))
      throw new NpConflictError(refreshMessage);
    if (
      item.replenishmentPlan?.quantity === plan.quantity &&
      item.replenishmentPlan.expectedDate === plan.expectedDate &&
      (state.revision === revision || state.revision === revision + 1)
    )
      return state;
    if (state.revision !== revision) throw new NpConflictError(refreshMessage);

    // The check's CAS uses this revision too, so a concurrent check cannot discard a staff edit.
    item.replenishmentPlan = plan;
    item.nextAction = "Recheck stock and the expected arrival at the next store check.";
    state.revision += 1;
    await tx
      .update(npPluginStorage)
      .set({ value: state, updatedAt: new Date() })
      .where(stateRow(siteId));
    return state;
  });
}

async function check(
  runtime: NpShopRuntime,
  ctx: Pick<NpPluginContext, "content">,
  expected: { siteId: string; revision: number; sequence: number } | null,
): Promise<NpShopCheckState> {
  const siteId = await requireSiteId();
  if (expected && expected.siteId !== siteId) throw new NpConflictError(refreshMessage);
  const current = await loadState(siteId);
  const now = new Date();
  const sequence = current.report?.sequence ?? 0;
  if (expected) {
    if (!current.settings.enabled || expected.revision !== current.revision)
      throw new NpConflictError(refreshMessage);
    if (expected.sequence + 1 === sequence) return current;
    if (expected.sequence !== sequence) throw new NpConflictError(refreshMessage);
  } else if (
    !current.settings.enabled ||
    (current.report &&
      now.getTime() <
        Date.parse(current.report.checkedAt) + current.settings.intervalMinutes * 60_000)
  ) {
    await pruneShiftHistory(getDb(), siteId, now, sequence);
    return current;
  }
  if (current.report && now.getTime() < Date.parse(current.report.checkedAt)) {
    throw new Error("The Shop check clock predates the last observation.");
  }
  // Reads can use the whole pool; no transaction or row lock survives source I/O.
  const sources = await withCurrentSite(siteId, () =>
    readShopCheckSources(runtime, ctx, current.settings, current.report, now),
  );
  const report = composeShopCheckReport(current.report, sources, now);
  const next: NpShopCheckState = { ...current, report };
  if (!npIsShopCheckState(next)) throw new Error("Invalid Shop operations check result.");
  const saved = await getDb().transaction(async (tx) => {
    const updated = await tx
      .update(npPluginStorage)
      .set({ value: next, updatedAt: now })
      .where(
        and(
          stateRow(siteId),
          sql`${npPluginStorage.value}->>'revision' = ${String(current.revision)}`,
          sql`coalesce(${npPluginStorage.value} #>> '{report,sequence}', '0') = ${String(sequence)}`,
        ),
      )
      .returning({ key: npPluginStorage.key });
    if (!updated.length) return false;
    await recordShiftCheck(tx, current, report, now);
    return true;
  });
  if (saved) return next;

  const winner = await loadState(siteId);
  if (
    expected &&
    (winner.revision !== current.revision || winner.report?.sequence !== sequence + 1)
  ) {
    throw new NpConflictError(refreshMessage);
  }
  return winner;
}

export async function runShopCheck(
  runtime: NpShopRuntime,
  ctx: Pick<NpPluginContext, "content">,
  input: unknown,
): Promise<NpShopCheckState> {
  if (
    !hasKeys(input, ["siteId", "revision", "sequence"]) ||
    typeof input.siteId !== "string" ||
    !counter(input.revision) ||
    !counter(input.sequence)
  ) {
    throw new NpValidationError(invalidMessage, []);
  }
  return check(runtime, ctx, {
    siteId: input.siteId,
    revision: input.revision,
    sequence: input.sequence,
  });
}

export async function runScheduledShopCheck(
  runtime: NpShopRuntime,
  ctx: Pick<NpPluginContext, "content">,
): Promise<void> {
  try {
    await check(runtime, ctx, null);
  } catch {
    // Job logs are visible to operators. Driver errors can contain SQL parameters.
    throw new Error("Scheduled Shop operations check unavailable.");
  }
}

function staffTarget<T extends { orderId: string }>(
  input: Record<string, unknown>,
  parseKey: (key: unknown) => T | null,
) {
  const subject = parseKey(input.key);
  if (!subject || typeof input.key !== "string" || typeof input.siteId !== "string")
    throw new NpValidationError(invalidMessage, []);
  return { ...subject, siteId: input.siteId, key: input.key };
}

async function reviewDispute(input: unknown): Promise<NpShopDisputeReview> {
  if (!hasKeys(input, ["siteId", "key"]) || !npIsShopDisputeKey(input.key))
    throw new NpValidationError(invalidMessage, []);
  const { key } = input;
  const siteId = await requireSiteId();
  if (input.siteId !== siteId) throw new NpConflictError(refreshMessage);
  return getDb().transaction(
    async (tx) => {
      const { report } = await loadState(siteId, tx);
      const item = report?.items.find((item) => item.source === "disputes" && item.key === key);
      if (!report || !item?.label.startsWith("Order ")) throw new NpConflictError(refreshMessage);
      const orderId = item.label.slice("Order ".length);
      if (!orderIdPattern.test(orderId)) throw new NpConflictError(refreshMessage);
      return readDisputeReview(tx, siteId, key, orderId, report);
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

async function reviewDelivery(input: unknown): Promise<NpShopDeliveryReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopDeliverySubject);
  const siteId = await requireSiteId();
  if (target.siteId !== siteId) throw new NpConflictError(refreshMessage);
  return getDb().transaction(
    async (tx) => {
      const { report } = await loadState(siteId, tx);
      const item = report?.items.find(
        (item) => item.source === target.source && item.key === target.key,
      );
      if (!item || item.label !== `Order ${target.orderId}`)
        throw new NpConflictError(refreshMessage);
      const current = await readCurrentDeliveryEvidence(tx, siteId, target, item);
      return { siteId, key: target.key, current };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

async function reviewRefund(input: unknown): Promise<NpShopRefundReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopRefundKey);
  const siteId = await requireSiteId();
  if (target.siteId !== siteId) throw new NpConflictError(refreshMessage);
  return getDb().transaction(
    async (tx) => {
      const { report } = await loadState(siteId, tx);
      const item = report?.items.find(
        (item) => item.source === "refunds" && item.key === target.key,
      );
      if (!item || item.label !== `Order ${target.orderId}`)
        throw new NpConflictError(refreshMessage);
      const current = await readCurrentRefundEvidence(tx, siteId, target, item);
      return { siteId, key: target.key, current };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

async function reviewDispatch(input: unknown): Promise<NpShopDispatchReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopDispatchKey);
  const review = await npReadShopDispatchForReview(target.orderId, target.siteId);
  return { siteId: target.siteId, key: target.key, ...review };
}

async function startDispatch(input: unknown, staffUserId: string): Promise<NpShopDispatchReview> {
  if (
    !hasKeys(input, ["siteId", "key", "revision"]) ||
    !counter(input.revision) ||
    input.revision < 1
  )
    throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopDispatchKey);
  const { revision, status } = await npProcessShopFulfillment(
    { orderId: target.orderId, expectedRevision: input.revision, operatorNote: null },
    staffUserId,
    target.siteId,
  );
  return { siteId: target.siteId, key: target.key, revision, status, canStart: false };
}

async function reviewShipment(
  runtime: NpShopRuntime,
  input: unknown,
): Promise<NpShopDispatchShipmentReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopDispatchKey);
  const review = await npReadShopShipmentForReview(runtime, target.orderId, target.siteId);
  return { siteId: target.siteId, key: target.key, ...review };
}

async function recordShipment(input: unknown, staffUserId: string): Promise<NpShopDispatchReview> {
  if (
    !hasKeys(input, ["siteId", "key", "revision", "carrier", "trackingNumber", "confirmed"]) ||
    input.confirmed !== true ||
    !counter(input.revision) ||
    input.revision < 1
  )
    throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopDispatchKey);
  const shipment = npRequireShopFulfillmentShipInput({
    row: { id: target.orderId, fulfillmentRevision: input.revision },
    values: { carrier: input.carrier, trackingNumber: input.trackingNumber, operatorNote: null },
  });
  const { status, revision } = await npShipShopFulfillment(shipment, staffUserId, target.siteId);
  return { siteId: target.siteId, key: target.key, status, revision, canStart: false };
}

async function reviewReturn(input: unknown): Promise<NpShopReturnReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopReturnReviewKey);
  const review = await npReadShopReturnForReview(target.orderId, target);
  return { siteId: target.siteId, key: target.key, ...review };
}

async function decideReturn(
  input: unknown,
  staffUserId: string,
): Promise<NpShopReturnDecisionResult> {
  if (
    !hasKeys(input, ["siteId", "key", "revision", "decision", "operatorNote"]) ||
    (input.decision !== "approve" && input.decision !== "reject")
  )
    throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopReturnReviewKey);
  const payload = {
    row: { id: target.orderId, returnRevision: input.revision },
    values: { operatorNote: input.operatorNote },
  };
  const result =
    input.decision === "approve"
      ? await npApproveShopReturn(npRequireShopReturnApproveInput(payload), staffUserId, target)
      : await npRejectShopReturn(npRequireShopReturnRejectInput(payload), staffUserId, target);
  if (result.status !== "approved" && result.status !== "rejected")
    throw new Error("Unexpected return status.");
  return {
    siteId: target.siteId,
    key: target.key,
    revision: result.revision,
    status: result.status,
  };
}

async function reviewReturnReceipt(input: unknown): Promise<NpShopReturnReceiptReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopReturnReceiptKey);
  const receipt = await npReadShopReturnForReceipt(target.orderId, target);
  return { siteId: target.siteId, key: target.key, ...receipt };
}

async function receiveReturn(
  runtime: NpShopRuntime,
  input: unknown,
  staffUserId: string,
): Promise<NpShopReturnReceiptResult> {
  if (
    !hasKeys(input, ["siteId", "key", "revision", "allUnitsReceived", "operatorNote"]) ||
    input.allUnitsReceived !== true
  )
    throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopReturnReceiptKey);
  const payload = npRequireShopReturnReceiveInput({
    row: { id: target.orderId, returnRevision: input.revision },
    values: { operatorNote: input.operatorNote },
  });
  const { revision, status, inventoryOutcome } = await npReceiveShopReturn(
    runtime,
    payload,
    staffUserId,
    target,
  );
  if (status !== "received" || inventoryOutcome === "pending")
    throw new Error("Unexpected return receipt.");
  return { siteId: target.siteId, key: target.key, revision, status, inventoryOutcome };
}

async function reviewReturnInventory(input: unknown): Promise<NpShopReturnInventoryReview> {
  if (!hasKeys(input, ["siteId", "key"])) throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopReturnInventoryKey);
  const review = await npReadShopReturnForInventory(target.orderId, target);
  return { siteId: target.siteId, key: target.key, ...review };
}

async function completeReturnInventory(
  input: unknown,
  staffUserId: string,
): Promise<NpShopReturnInventoryResult> {
  if (
    !hasKeys(input, ["siteId", "key", "revision", "lines", "reason"]) ||
    !counter(input.revision) ||
    input.revision < 1
  )
    throw new NpValidationError(invalidMessage, []);
  const target = staffTarget(input, npParseShopReturnInventoryKey);
  const evidence = { lines: input.lines, reason: input.reason };
  if (!npIsShopReturnInventoryEvidence(evidence)) throw new NpValidationError(invalidMessage, []);
  const result = await npCompleteShopReturnInventory(
    target.orderId,
    target,
    input.revision,
    evidence,
    staffUserId,
  );
  return { siteId: target.siteId, key: target.key, ...result };
}

function staffAction<T>(
  run: (input: unknown, staffUserId: string, ctx: NpPluginContext) => Promise<T>,
) {
  return {
    kind: "action" as const,
    async handler(input: unknown, ctx: NpPluginContext) {
      if (ctx.actionInvocation?.kind !== "staff")
        return { ok: false, error: "Shop operations checks require a direct staff action." };
      try {
        return { ok: true, data: await run(input, ctx.actionInvocation.userId, ctx) };
      } catch (error) {
        if (error instanceof NpConflictError) return { ok: false, error: refreshMessage };
        if (error instanceof NpValidationError) return { ok: false, error: invalidMessage };
        return {
          ok: false,
          error: "Shop operations check unavailable. Refresh the recipe and try again.",
        };
      }
    },
  };
}

export function createShopCheckActions(runtime: NpShopRuntime) {
  return {
    [npShopOperationsRecipe.read]: staffAction(readShopCheckState),
    [npShopOperationsRecipe.configure]: staffAction(configureShopCheck),
    [npShopOperationsRecipe.run]: staffAction((input, _staffUserId, ctx) =>
      runShopCheck(runtime, ctx, input),
    ),
    [npShopReplenishmentPlanAction]: staffAction(saveReplenishmentPlan),
    [npShopDisputeReviewActions.review]: staffAction(reviewDispute),
    [npShopDeliveryReviewActions.review]: staffAction(reviewDelivery),
    [npShopRefundReviewActions.review]: staffAction(reviewRefund),
    [npShopDispatchReviewActions.review]: staffAction(reviewDispatch),
    [npShopDispatchReviewActions.start]: staffAction(startDispatch),
    [npShopDispatchShipmentActions.review]: staffAction((input) => reviewShipment(runtime, input)),
    ...(!runtime.carrierAdapter
      ? { [npShopDispatchShipmentActions.ship]: staffAction(recordShipment) }
      : {}),
    [npShopReturnReviewActions.review]: staffAction(reviewReturn),
    [npShopReturnReviewActions.decide]: staffAction(decideReturn),
    [npShopReturnReceiptActions.review]: staffAction(reviewReturnReceipt),
    [npShopReturnReceiptActions.receive]: staffAction((input, staffUserId) =>
      receiveReturn(runtime, input, staffUserId),
    ),
    [npShopReturnInventoryActions.review]: staffAction(reviewReturnInventory),
    [npShopReturnInventoryActions.complete]: staffAction(completeReturnInventory),
  };
}
