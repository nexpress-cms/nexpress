import { npAuthUuidPattern } from "../auth-contract/contract.js";
import { npIsCanonicalSiteId } from "../sites/id-contract.js";

// These sources are present in every saved report, including those from before fulfillment checks.
const originalShopCheckSources = ["inventory", "returns", "notifications"] as const;
const additionalShopCheckSources = [
  "fulfillments",
  "disputes",
  "deliveries",
  "returnDeliveries",
  "exchangeDeliveries",
  "refunds",
] as const;

/** A deterministic, Shop-owned Studio recipe. No provider connection or Gateway scope is required. */
export const npShopOperationsRecipe = {
  id: "shop.operations-check",
  read: "readOperationsCheck",
  configure: "configureOperationsCheck",
  run: "runOperationsCheck",
  schedule: "shop-operations-check",
  sources: [...originalShopCheckSources, ...additionalShopCheckSources],
  defaultFulfillmentHours: 24,
  intervals: [15, 60, 240, 1440],
  maxItemsPerSource: 40,
  /** Additional places admit only urgent discoveries. All admitted items retain follow-up. */
  maxTrackedItemsPerSource: 48,
} as const;

/** Staff recovery uses the Shop outbox separately from read-only checks. */
export const npShopNotificationRetryActions = {
  review: "reviewOrderNotificationRetry",
  retry: "retryOrderNotification",
} as const;

type NotificationChannel = "inbox" | "email";
const shopUuid = new RegExp(npAuthUuidPattern, "u");

export interface NpShopNotificationRetryReview {
  siteId: string;
  key: string;
  version: string;
  channels: NotificationChannel[];
  attempts: number;
}

export function npParseShopNotificationCheckKey(key: unknown): {
  orderId: string;
  kind: string;
  eventId: string;
  channel: NotificationChannel;
} | null {
  if (typeof key !== "string" || key.length > 200) return null;
  const [prefix, orderId, kind, eventId, channel, extra] = key.split(":");
  if (
    prefix !== "notification" ||
    extra !== undefined ||
    !orderId ||
    !shopUuid.test(orderId) ||
    !eventId ||
    !shopUuid.test(eventId) ||
    !kind ||
    !/^[a-z][a-z-]*\.[a-z][a-z-]*$/u.test(kind) ||
    (channel !== "inbox" && channel !== "email")
  )
    return null;
  return { orderId, kind, eventId, channel };
}

export function npIsShopNotificationRetryReview(
  value: unknown,
): value is NpShopNotificationRetryReview {
  if (!record(value, ["siteId", "key", "version", "channels", "attempts"])) return false;
  const target = npParseShopNotificationCheckKey(value.key);
  return (
    target !== null &&
    npIsCanonicalSiteId(value.siteId) &&
    typeof value.version === "string" &&
    /^[0-9a-f]{64}$/u.test(value.version) &&
    integer(value.attempts, 0) &&
    Array.isArray(value.channels) &&
    value.channels.length >= 1 &&
    value.channels.length <= 2 &&
    value.channels.every((channel) => channel === "inbox" || channel === "email") &&
    new Set(value.channels).size === value.channels.length &&
    value.channels.includes(target.channel)
  );
}

export function npIsShopNotificationRetryQueued(
  value: unknown,
): value is { siteId: string; key: string; queued: true } {
  return (
    record(value, ["siteId", "key", "queued"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    npParseShopNotificationCheckKey(value.key) !== null &&
    value.queued === true
  );
}

export const npShopReturnReviewActions = {
  review: "reviewOperationsReturn",
  decide: "decideOperationsReturn",
} as const;

export const npShopRefundReviewActions = { review: "reviewOperationsRefund" } as const;

export const npShopRefundReviewStatuses = [
  "pending",
  "provider-confirmed",
  "manual-review",
  "refunded",
] as const;
export const npShopRefundReviewHrefs = {
  full: "/admin/plugins/shop#shop-refunds",
  partial: "/admin/plugins/shop#shop-partial-refunds",
} as const;
export type NpShopRefundSubject =
  | { kind: "full"; orderId: string; refundId: string }
  | { kind: "partial"; orderId: string; returnId: string; refundId: string };

export function npParseShopRefundKey(key: unknown): NpShopRefundSubject | null {
  if (typeof key !== "string" || key.length > 200) return null;
  const parts = key.split(":");
  if (!parts.slice(1).every((id) => shopUuid.test(id))) return null;
  if (parts[0] === "refund" && parts.length === 3)
    return { kind: "full", orderId: parts[1], refundId: parts[2] };
  if (parts[0] === "partial-refund" && parts.length === 4)
    return { kind: "partial", orderId: parts[1], returnId: parts[2], refundId: parts[3] };
  return null;
}

export interface NpShopRefundReview {
  siteId: string;
  key: string;
  current: { status: (typeof npShopRefundReviewStatuses)[number]; updatedAt: string } | null;
}

export function npIsShopRefundReview(value: unknown): value is NpShopRefundReview {
  if (
    !record(value, ["siteId", "key", "current"]) ||
    !npIsCanonicalSiteId(value.siteId) ||
    !npParseShopRefundKey(value.key)
  )
    return false;
  const { current } = value;
  return (
    current === null ||
    (record(current, ["status", "updatedAt"]) &&
      npShopRefundReviewStatuses.some((status) => status === current.status) &&
      timestamp(current.updatedAt))
  );
}

export const npShopDisputeReviewActions = { review: "reviewOperationsDispute" } as const;
export const npShopDisputeReviewMaximumPerOrder = 20;
export const npShopDisputeReviewStatuses = [
  "warning-needs-response",
  "warning-under-review",
  "warning-closed",
  "needs-response",
  "under-review",
  "won",
  "lost",
  "prevented",
] as const;

type DisputeStatus = (typeof npShopDisputeReviewStatuses)[number];
const disputeReasons = [
  "duplicate",
  "fraudulent",
  "credit_not_processed",
  "product_not_received",
  "product_unacceptable",
  "subscription_canceled",
  "unrecognized",
  "general",
] as const;

export function npShopDisputeReviewReason(value: string) {
  return disputeReasons.find((reason) => reason === value) ?? "other";
}

export function npShopDisputeStatusBlocksOrder(status: DisputeStatus): boolean {
  return status !== "won" && status !== "warning-closed" && status !== "prevented";
}

export function npIsShopDisputeKey(value: unknown): value is string {
  return (
    typeof value === "string" && /^payment-dispute:[a-z][a-z0-9-]{0,31}:[0-9a-f]{64}$/u.test(value)
  );
}

type DisputeEvidence = {
  status: DisputeStatus;
  reason: ReturnType<typeof npShopDisputeReviewReason>;
};

export interface NpShopDisputeReview {
  siteId: string;
  key: string;
  orderId: string;
  dispute: (DisputeEvidence & { updatedAt: string }) | null;
  orderHold: "blocked" | "cleared" | "unknown";
  otherBlockers: DisputeEvidence[];
}

function hasDisputeEvidence(
  value: Record<string, unknown>,
): value is Record<string, unknown> & DisputeEvidence {
  return (
    npShopDisputeReviewStatuses.some((status) => status === value.status) &&
    typeof value.reason === "string" &&
    npShopDisputeReviewReason(value.reason) === value.reason
  );
}

export function npIsShopDisputeReview(value: unknown): value is NpShopDisputeReview {
  if (
    !record(value, ["siteId", "key", "orderId", "dispute", "orderHold", "otherBlockers"]) ||
    !npIsCanonicalSiteId(value.siteId) ||
    !npIsShopDisputeKey(value.key) ||
    typeof value.orderId !== "string" ||
    !shopUuid.test(value.orderId) ||
    (value.orderHold !== "blocked" &&
      value.orderHold !== "cleared" &&
      value.orderHold !== "unknown") ||
    !Array.isArray(value.otherBlockers) ||
    value.otherBlockers.length >= npShopDisputeReviewMaximumPerOrder
  )
    return false;
  if (value.dispute === null)
    return value.orderHold === "unknown" && value.otherBlockers.length === 0;
  const dispute = value.dispute;
  if (
    !record(dispute, ["status", "reason", "updatedAt"]) ||
    !hasDisputeEvidence(dispute) ||
    !timestamp(dispute.updatedAt)
  )
    return false;
  for (const blocker of value.otherBlockers) {
    if (
      !record(blocker, ["status", "reason"]) ||
      !hasDisputeEvidence(blocker) ||
      !npShopDisputeStatusBlocksOrder(blocker.status)
    )
      return false;
  }
  const blocked = value.otherBlockers.length > 0 || npShopDisputeStatusBlocksOrder(dispute.status);
  return (value.orderHold === "blocked") === blocked;
}

export const npShopDispatchReviewActions = {
  review: "reviewOperationsDispatch",
  start: "startOperationsDispatch",
} as const;

export interface NpShopDispatchReview {
  siteId: string;
  key: string;
  revision: number;
  status: "awaiting" | "processing" | "shipped" | "cancelled";
  canStart: boolean;
}

export function npParseShopDispatchKey(key: unknown): { orderId: string } | null {
  if (typeof key !== "string" || !key.startsWith("fulfillment:")) return null;
  const orderId = key.slice("fulfillment:".length);
  return shopUuid.test(orderId) ? { orderId } : null;
}

export function npParseShopDeliveryKey(
  key: unknown,
): { orderId: string; shipmentId: string } | null {
  if (typeof key !== "string" || key.length > 200) return null;
  const [prefix, orderId, shipmentId, extra] = key.split(":");
  if (
    prefix !== "tracking" ||
    extra !== undefined ||
    !orderId ||
    !shopUuid.test(orderId) ||
    !shipmentId ||
    !shopUuid.test(shipmentId)
  )
    return null;
  return { orderId, shipmentId };
}

export type NpShopDeliverySubject =
  | { source: "deliveries"; orderId: string; shipmentId: string }
  | { source: "returnDeliveries"; orderId: string; returnId: string; logisticsId: string }
  | { source: "exchangeDeliveries"; orderId: string; exchangeId: string; shipmentId: string };

export const npShopDeliveryReviewHrefs = {
  deliveries: "/admin/plugins/shop#shop-tracking-events",
  returnDeliveries: "/admin/plugins/shop#shop-return-tracking-events",
  exchangeDeliveries: "/admin/plugins/shop#shop-tracking-events",
} as const;

export function npParseShopDeliverySubject(key: unknown): NpShopDeliverySubject | null {
  const outbound = npParseShopDeliveryKey(key);
  if (outbound) return { source: "deliveries", ...outbound };
  if (typeof key !== "string" || key.length > 200) return null;
  const parts = key.split(":");
  if (parts.length !== 4 || !parts.slice(1).every((id) => shopUuid.test(id))) return null;
  const [prefix, orderId, caseId, shipmentId] = parts;
  if (prefix === "return-tracking")
    return { source: "returnDeliveries", orderId, returnId: caseId, logisticsId: shipmentId };
  if (prefix === "exchange-tracking")
    return { source: "exchangeDeliveries", orderId, exchangeId: caseId, shipmentId };
  return null;
}

export const npShopDeliveryReviewActions = { review: "reviewOperationsDelivery" } as const;
export const npShopDeliveryReviewStatuses = [
  "in-transit",
  "out-for-delivery",
  "delivered",
  "exception",
] as const;

export interface NpShopDeliveryReview {
  siteId: string;
  key: string;
  /** The latest verified event for the selected shipment, when its bindings still hold. */
  current: { status: (typeof npShopDeliveryReviewStatuses)[number]; occurredAt: string } | null;
}

export function npIsShopDeliveryReview(value: unknown): value is NpShopDeliveryReview {
  if (
    !record(value, ["siteId", "key", "current"]) ||
    !npIsCanonicalSiteId(value.siteId) ||
    !npParseShopDeliverySubject(value.key)
  )
    return false;
  const { current } = value;
  return (
    current === null ||
    (record(current, ["status", "occurredAt"]) &&
      npShopDeliveryReviewStatuses.some((status) => status === current.status) &&
      timestamp(current.occurredAt))
  );
}

export function npIsShopDispatchReview(value: unknown): value is NpShopDispatchReview {
  return (
    record(value, ["siteId", "key", "revision", "status", "canStart"]) &&
    isDispatchReviewState(value)
  );
}

function isDispatchReviewState(value: Record<string, unknown>): boolean {
  return (
    npIsCanonicalSiteId(value.siteId) &&
    npParseShopDispatchKey(value.key) !== null &&
    integer(value.revision, 1) &&
    (value.status === "awaiting" ||
      value.status === "processing" ||
      value.status === "shipped" ||
      value.status === "cancelled") &&
    typeof value.canStart === "boolean" &&
    (!value.canStart || value.status === "awaiting")
  );
}

export const npShopDispatchShipmentActions = {
  review: "reviewOperationsShipment",
  ship: "recordOperationsShipment",
} as const;

export interface NpShopDispatchShipmentReview extends NpShopDispatchReview {
  nextStep:
    | "prepare"
    | "manual-shipment"
    | "carrier-workflow"
    | "payment-review"
    | "packing-review"
    | "carrier-booking"
    | "closed";
  booking: {
    shipmentId: string;
    status: "pending" | "provider-confirmed" | "manual-review";
  } | null;
}

export function npIsShopDispatchShipmentReview(
  value: unknown,
): value is NpShopDispatchShipmentReview {
  if (
    !record(value, ["siteId", "key", "revision", "status", "canStart", "nextStep", "booking"]) ||
    !isDispatchReviewState(value) ||
    value.canStart !== (value.nextStep === "prepare") ||
    (value.nextStep === "closed") !== (value.status === "shipped" || value.status === "cancelled")
  )
    return false;
  if (value.nextStep === "carrier-booking") {
    const booking = value.booking;
    return (
      value.status === "processing" &&
      record(booking, ["shipmentId", "status"]) &&
      typeof booking.shipmentId === "string" &&
      shopUuid.test(booking.shipmentId) &&
      (booking.status === "pending" ||
        booking.status === "provider-confirmed" ||
        booking.status === "manual-review")
    );
  }
  if (value.booking !== null) return false;
  switch (value.nextStep) {
    case "manual-shipment":
    case "carrier-workflow":
      return value.status === "processing";
    case "prepare":
    case "payment-review":
    case "packing-review":
    case "closed":
      return true;
    default:
      return false;
  }
}

export const npShopReturnReceiptActions = {
  review: "reviewOperationsReturnReceipt",
  receive: "receiveOperationsReturn",
} as const;

export const npShopReturnInventoryActions = {
  review: "reviewOperationsReturnInventory",
  complete: "completeOperationsReturnInventory",
} as const;

export const npShopReplenishmentPlanAction = "saveOperationsReplenishmentPlan";
export const npShopReplenishmentQuantityLimit = 999_999_999;

export interface NpShopReplenishmentPlan {
  quantity: number;
  /** Calendar date in the store's time zone. */
  expectedDate: string;
}

export function npIsShopReplenishmentPlan(value: unknown): value is NpShopReplenishmentPlan {
  if (
    !record(value, ["quantity", "expectedDate"]) ||
    !integer(value.quantity, 1, npShopReplenishmentQuantityLimit) ||
    typeof value.expectedDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(value.expectedDate) ||
    value.expectedDate.startsWith("0000")
  )
    return false;
  const day = new Date(value.expectedDate + "T00:00:00.000Z");
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value.expectedDate;
}

export const npShopReturnReceiptLimits = { maximumLines: 100 } as const;

export const npShopReturnReviewReasons = [
  "damaged",
  "defective",
  "wrong-item",
  "changed-mind",
  "other",
] as const;

export const npShopReturnReviewLimits = { detailLength: 500, operatorNoteLength: 500 } as const;

/** Customer detail is available only in the live staff review. */
export interface NpShopReturnReview {
  siteId: string;
  key: string;
  revision: number;
  reason: (typeof npShopReturnReviewReasons)[number];
  detail: string | null;
  units: number;
}

export interface NpShopReturnDecisionResult {
  siteId: string;
  key: string;
  revision: number;
  status: "approved" | "rejected";
}

export interface NpShopReturnReceiptReview {
  siteId: string;
  key: string;
  revision: number;
  lines: {
    lineKey: string;
    productName: string;
    variantName: string | null;
    variantSku: string | null;
    quantity: number;
  }[];
}

export interface NpShopReturnReceiptResult {
  siteId: string;
  key: string;
  revision: number;
  status: "received";
  inventoryOutcome: "restocked" | "not-required" | "manual-required";
}

export type NpShopReturnInventoryReview = NpShopReturnReceiptReview;

export interface NpShopReturnInventoryEvidence {
  lines: { lineKey: string; quantity: number }[];
  reason: string;
}

export interface NpShopReturnInventoryResult {
  siteId: string;
  key: string;
  /** The warehouse receipt revision the reconciliation attests to. */
  revision: number;
  recordedAt: string;
}

function parseReturnKey(
  key: unknown,
  expectedStage: "review" | "receipt" | "inventory",
): { orderId: string; returnId: string } | null {
  if (typeof key !== "string" || key.length > 200) return null;
  const [prefix, orderId, returnId, stage, extra] = key.split(":");
  if (
    prefix !== "return" ||
    stage !== expectedStage ||
    extra !== undefined ||
    !orderId ||
    !shopUuid.test(orderId) ||
    !returnId ||
    !shopUuid.test(returnId)
  )
    return null;
  return { orderId, returnId };
}

export function npParseShopReturnReviewKey(key: unknown) {
  return parseReturnKey(key, "review");
}

export function npParseShopReturnReceiptKey(key: unknown) {
  return parseReturnKey(key, "receipt");
}

export function npParseShopReturnInventoryKey(key: unknown) {
  return parseReturnKey(key, "inventory");
}

// Match the immutable order's snapshot limits, including older orders.
function snapshotText(value: unknown, max: number): value is string {
  return (
    typeof value === "string" && value.length > 0 && value.length <= max && value.trim() === value
  );
}

function isReceiptLine(value: unknown): value is NpShopReturnReceiptReview["lines"][number] {
  return (
    record(value, ["lineKey", "productName", "variantName", "variantSku", "quantity"]) &&
    snapshotText(value.lineKey, 300) &&
    snapshotText(value.productName, 200) &&
    (value.variantName === null || snapshotText(value.variantName, 120)) &&
    (value.variantSku === null || snapshotText(value.variantSku, 80)) &&
    integer(value.quantity, 1)
  );
}

function validLines<T extends { lineKey: string }>(
  value: unknown,
  isLine: (line: unknown) => line is T,
): value is T[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > npShopReturnReceiptLimits.maximumLines
  )
    return false;
  const keys = new Set<string>();
  for (const line of value) {
    if (!isLine(line) || keys.has(line.lineKey)) return false;
    keys.add(line.lineKey);
  }
  return true;
}

function isReturnLinesReview(
  value: unknown,
  stage: "receipt" | "inventory",
): value is NpShopReturnReceiptReview {
  return (
    record(value, ["siteId", "key", "revision", "lines"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    parseReturnKey(value.key, stage) !== null &&
    integer(value.revision, 1) &&
    validLines(value.lines, isReceiptLine)
  );
}

export function npIsShopReturnReceiptReview(value: unknown): value is NpShopReturnReceiptReview {
  return isReturnLinesReview(value, "receipt");
}

export function npIsShopReturnInventoryReview(
  value: unknown,
): value is NpShopReturnInventoryReview {
  return isReturnLinesReview(value, "inventory");
}

function isCountedLine(value: unknown): value is NpShopReturnInventoryEvidence["lines"][number] {
  return (
    record(value, ["lineKey", "quantity"]) &&
    snapshotText(value.lineKey, 300) &&
    integer(value.quantity, 1)
  );
}

export function npIsShopReturnInventoryEvidence(
  value: unknown,
): value is NpShopReturnInventoryEvidence {
  return (
    record(value, ["lines", "reason"]) &&
    validLines(value.lines, isCountedLine) &&
    snapshotText(value.reason, npShopReturnReviewLimits.operatorNoteLength)
  );
}

export function npIsShopReturnInventoryResult(
  value: unknown,
): value is NpShopReturnInventoryResult {
  return (
    record(value, ["siteId", "key", "revision", "recordedAt"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    npParseShopReturnInventoryKey(value.key) !== null &&
    integer(value.revision, 1) &&
    timestamp(value.recordedAt)
  );
}

export function npIsShopReturnReceiptResult(value: unknown): value is NpShopReturnReceiptResult {
  return (
    record(value, ["siteId", "key", "revision", "status", "inventoryOutcome"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    npParseShopReturnReceiptKey(value.key) !== null &&
    integer(value.revision, 1) &&
    value.status === "received" &&
    (value.inventoryOutcome === "restocked" ||
      value.inventoryOutcome === "not-required" ||
      value.inventoryOutcome === "manual-required")
  );
}

export function npIsShopReturnReview(value: unknown): value is NpShopReturnReview {
  return (
    record(value, ["siteId", "key", "revision", "reason", "detail", "units"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    npParseShopReturnReviewKey(value.key) !== null &&
    integer(value.revision, 1) &&
    npShopReturnReviewReasons.some((reason) => reason === value.reason) &&
    (value.detail === null ||
      (typeof value.detail === "string" &&
        value.detail.length > 0 &&
        value.detail.length <= npShopReturnReviewLimits.detailLength &&
        value.detail.trim() === value.detail)) &&
    integer(value.units, 1)
  );
}

export function npIsShopReturnDecisionResult(value: unknown): value is NpShopReturnDecisionResult {
  return (
    record(value, ["siteId", "key", "revision", "status"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    npParseShopReturnReviewKey(value.key) !== null &&
    integer(value.revision, 1) &&
    (value.status === "approved" || value.status === "rejected")
  );
}

export type NpShopCheckSource = (typeof npShopOperationsRecipe.sources)[number];
export type NpShopCheckCoverage = "complete" | "partial" | "unavailable";
export interface NpShopCheckSettings {
  enabled: boolean;
  intervalMinutes: (typeof npShopOperationsRecipe.intervals)[number];
  returnReviewHours: number;
  returnReceiptHours: number;
  fulfillmentHours?: number;
}

export interface NpShopCheckItem {
  source: NpShopCheckSource;
  /** Stable per site and source. Includes the option, return stage or notification channel. */
  key: string;
  label: string;
  priority: "urgent" | "attention" | "watch";
  evidence: string;
  nextAction: string;
  href: string;
  status: "new" | "ongoing" | "resolved" | "retired" | "unconfirmed";
  firstSeenAt: string;
  /** Staff handoff for this inventory incident. Older reports may omit it. */
  replenishmentPlan?: NpShopReplenishmentPlan;
  /** Last successful observation of this item, even when a later check could not confirm it. */
  observedAt: string;
}

export interface NpShopCheckReport {
  sequence: number;
  checkedAt: string;
  coverage: Record<(typeof originalShopCheckSources)[number], NpShopCheckCoverage> & {
    /** Absent on reports saved before fulfillment checks. */
    fulfillments?: NpShopCheckCoverage;
    /** Absent on reports saved before payment dispute checks. */
    disputes?: NpShopCheckCoverage;
    /** Absent on reports saved before outbound delivery checks. */
    deliveries?: NpShopCheckCoverage;
    returnDeliveries?: NpShopCheckCoverage;
    exchangeDeliveries?: NpShopCheckCoverage;
    refunds?: NpShopCheckCoverage;
  };
  items: NpShopCheckItem[];
  /** Observed urgent items beyond tracking capacity. Bounded reads can miss more. */
  untrackedUrgent?: Partial<Record<NpShopCheckSource, number>>;
}

export interface NpShopCheckState {
  siteId: string;
  revision: number;
  settings: NpShopCheckSettings;
  report: NpShopCheckReport | null;
}

function record(
  value: unknown,
  keys: string[],
  optional: string[] = [],
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => keys.includes(key) || optional.includes(key)) &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function integer(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

function timestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.length !== 24) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value;
}

function text(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= max &&
    Array.from(value).every((char) => char >= " " && char !== "\u007f")
  );
}

export function npIsShopCheckSettings(value: unknown): value is NpShopCheckSettings {
  return (
    record(
      value,
      ["enabled", "intervalMinutes", "returnReviewHours", "returnReceiptHours"],
      ["fulfillmentHours"],
    ) &&
    typeof value.enabled === "boolean" &&
    npShopOperationsRecipe.intervals.some((interval) => interval === value.intervalMinutes) &&
    integer(value.returnReviewHours, 1, 720) &&
    integer(value.returnReceiptHours, 1, 720) &&
    (!Object.hasOwn(value, "fulfillmentHours") || integer(value.fulfillmentHours, 1, 720))
  );
}

function checkTarget(source: unknown, key: string, href: unknown): boolean {
  if (typeof href !== "string" || href.length > 256) return false;
  if (source === "deliveries" || source === "returnDeliveries" || source === "exchangeDeliveries")
    return (
      href === npShopDeliveryReviewHrefs[source] &&
      npParseShopDeliverySubject(key)?.source === source
    );
  if (source === "refunds") {
    const refund = npParseShopRefundKey(key);
    return refund !== null && href === npShopRefundReviewHrefs[refund.kind];
  }
  if (source === "disputes")
    return href === "/admin/plugins/shop#shop-payment-disputes" && npIsShopDisputeKey(key);
  if (source === "fulfillments")
    return href === "/admin/plugins/shop#shop-fulfillments" && npParseShopDispatchKey(key) !== null;
  return (
    href === "/admin/plugins/shop" ||
    href === "/admin/plugins/shop#shop-returns" ||
    href === "/admin/plugins/shop#shop-order-notifications" ||
    /^\/admin\/collections\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/u.test(href)
  );
}

function checkItem(value: unknown, checkedAt: string): value is NpShopCheckItem {
  return (
    record(
      value,
      [
        "source",
        "key",
        "label",
        "priority",
        "evidence",
        "nextAction",
        "href",
        "status",
        "firstSeenAt",
        "observedAt",
      ],
      ["replenishmentPlan"],
    ) &&
    (!Object.hasOwn(value, "replenishmentPlan") ||
      (value.source === "inventory" && npIsShopReplenishmentPlan(value.replenishmentPlan))) &&
    npShopOperationsRecipe.sources.some((source) => source === value.source) &&
    text(value.key, 200) &&
    /^[a-zA-Z0-9_:.-]+$/u.test(value.key) &&
    text(value.label, 320) &&
    text(value.evidence, 800) &&
    text(value.nextAction, 320) &&
    ["urgent", "attention", "watch"].some((priority) => priority === value.priority) &&
    ["new", "ongoing", "resolved", "retired", "unconfirmed"].some(
      (status) => status === value.status,
    ) &&
    checkTarget(value.source, value.key, value.href) &&
    timestamp(value.firstSeenAt) &&
    timestamp(value.observedAt) &&
    value.firstSeenAt <= value.observedAt &&
    value.observedAt <= checkedAt
  );
}

export function npIsShopCheckState(value: unknown): value is NpShopCheckState {
  return (
    record(value, ["siteId", "revision", "settings", "report"]) &&
    npIsCanonicalSiteId(value.siteId) &&
    integer(value.revision, 0) &&
    npIsShopCheckSettings(value.settings) &&
    (value.report === null || npIsShopCheckReport(value.report))
  );
}

export function npIsShopCheckReport(report: unknown): report is NpShopCheckReport {
  if (
    !record(report, ["sequence", "checkedAt", "coverage", "items"], ["untrackedUrgent"]) ||
    !integer(report.sequence, 1) ||
    !timestamp(report.checkedAt) ||
    !record(report.coverage, [...originalShopCheckSources], [...additionalShopCheckSources]) ||
    !Object.values(report.coverage).every(
      (level) => level === "complete" || level === "partial" || level === "unavailable",
    ) ||
    !Array.isArray(report.items) ||
    report.items.length >
      2 * npShopOperationsRecipe.sources.length * npShopOperationsRecipe.maxTrackedItemsPerSource
  )
    return false;
  const keys = new Set<string>();
  const counts = new Map<string, number>();
  for (const item of report.items) {
    if (!checkItem(item, report.checkedAt) || !Object.hasOwn(report.coverage, item.source))
      return false;
    const key = item.source + ":" + item.key;
    const group =
      item.source +
      (item.status === "resolved" || item.status === "retired" ? ":closed" : ":active");
    const count = (counts.get(group) ?? 0) + 1;
    if (keys.has(key) || count > npShopOperationsRecipe.maxTrackedItemsPerSource) return false;
    keys.add(key);
    counts.set(group, count);
  }
  if (Object.hasOwn(report, "untrackedUrgent")) {
    const remaining = report.untrackedUrgent;
    if (
      !record(remaining, [], [...npShopOperationsRecipe.sources]) ||
      !Object.keys(remaining).length
    )
      return false;
    for (const [source, count] of Object.entries(remaining)) {
      if (
        !integer(count, 1) ||
        report.coverage[source] !== "partial" ||
        counts.get(source + ":active") !== npShopOperationsRecipe.maxTrackedItemsPerSource
      )
        return false;
    }
  }
  return true;
}
