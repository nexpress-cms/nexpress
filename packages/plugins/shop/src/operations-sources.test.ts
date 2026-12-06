import { describe, expect, it } from "vitest";
import { deliveryFact } from "./operations-delivery-check.js";
import { matchesShopCheckObservation } from "./operations-report.js";
import { refundFact } from "./operations-refunds.js";
import { paymentDisputeFact, projectDisputeDispatchGuidance } from "./operations-disputes.js";

import {
  fulfillmentFact,
  inventoryCheckDay,
  inventoryFacts,
  notificationFacts,
  returnFacts,
} from "./operations-sources.js";

const id = "11111111-1111-4111-8111-111111111111";
const orderId = "22222222-2222-4222-8222-222222222222";

describe("Shop operations observations", () => {
  it("only accepts newer or unchanged refund evidence for the exact saved attempt", () => {
    const pending = {
      kind: "partial" as const,
      key: `partial-refund:${orderId}:${id}:${id}`,
      orderId,
      status: "provider-confirmed" as const,
      updatedAt: "2026-12-01T05:40:00.000Z",
    };
    const open = refundFact(pending);
    const previous = {
      ...open,
      source: "refunds" as const,
      status: "ongoing" as const,
      firstSeenAt: pending.updatedAt,
      observedAt: "2026-12-01T06:00:00.000Z",
    };
    expect(open.outcome).toBe("open");
    expect(matchesShopCheckObservation(pending, open, previous)).toBe(true);
    const finalized = {
      ...pending,
      status: "refunded" as const,
      updatedAt: "2026-12-01T05:50:00.000Z",
    };
    const completion = refundFact(finalized);
    expect(completion.outcome).toBe("resolved");
    expect(matchesShopCheckObservation(finalized, completion, previous)).toBe(false);
    const fresh = { ...finalized, updatedAt: "2026-12-01T06:01:00.000Z" };
    expect(matchesShopCheckObservation(fresh, refundFact(fresh), previous)).toBe(true);
    expect(
      matchesShopCheckObservation(fresh, refundFact({ ...fresh, key: "different" }), previous),
    ).toBe(false);
  });

  it("requires fresh recovery evidence and distinguishes resumed transit from delivery", () => {
    const observedAt = "2026-12-01T05:40:00.000Z";
    const state = {
      source: "deliveries" as const,
      orderId,
      shipmentId: id,
      occurredAt: observedAt,
      updatedAt: observedAt,
    };
    for (const status of ["in-transit", "out-for-delivery", "delivered"] as const) {
      const observation = { ...state, status };
      const fact = deliveryFact(observation);
      const previous = {
        ...fact,
        source: state.source,
        status: "ongoing" as const,
        firstSeenAt: observedAt,
        observedAt: "2026-12-01T05:40:00.001Z",
        evidence: "Last recorded exception",
      };
      expect(matchesShopCheckObservation(observation, fact, previous)).toBe(false);
      expect(matchesShopCheckObservation(observation, fact, { ...previous, observedAt })).toBe(
        true,
      );
      expect(fact).toMatchObject({
        key: `tracking:${orderId}:${id}`,
        outcome: "resolved",
        evidence: expect.stringContaining(
          status === "delivered" ? "was delivered" : "resumed movement",
        ),
      });
    }
  });

  it("keeps a loss blocking and withholds adapter-defined reason slugs", () => {
    const fact = paymentDisputeFact(
      "test-key",
      {
        status: "lost",
        orderId,
        updatedAt: "2026-12-01T05:40:00.000Z",
        reasonCode: "private_account_label",
      },
      "blocked",
    );
    expect(fact).toMatchObject({
      outcome: "open",
      priority: "urgent",
      evidence: expect.stringContaining("Reason: other."),
    });
    expect(JSON.stringify(fact)).not.toContain("private_account_label");
  });

  it("withholds active dispatch instructions when dispute evidence is unavailable", () => {
    const now = new Date("2026-12-02T05:40:00.000Z");
    const base = { orderId, createdAt: "2026-12-01T05:40:00.000Z", updatedAt: now.toISOString() };
    const active = fulfillmentFact({ ...base, status: "awaiting", shippedAt: null }, 24, now);
    const shipped = fulfillmentFact(
      { ...base, status: "shipped", shippedAt: now.toISOString() },
      24,
      now,
    );
    const result = projectDisputeDispatchGuidance(
      { coverage: "complete", facts: [active, shipped] },
      new Map(),
      "unavailable",
    );
    expect(result.facts[0].nextAction).toContain("Verify the order's dispute status");
    expect(result.facts[1]).toEqual(shipped);
    expect(result.facts[0].nextAction).not.toBe(active.nextAction);
  });

  it("measures the dispatch target from payment even when processing starts later", () => {
    const fulfillment = {
      orderId,
      status: "processing",
      createdAt: "2026-12-01T05:40:00.000Z",
      updatedAt: "2026-12-02T05:39:00.000Z",
      shippedAt: null,
    } as const;
    const due = new Date("2026-12-02T05:40:00.000Z");
    expect(fulfillmentFact(fulfillment, 24, new Date(due.getTime() - 1)).priority).toBe("watch");
    expect(fulfillmentFact(fulfillment, 24, due)).toMatchObject({
      key: `fulfillment:${orderId}`,
      outcome: "open",
      priority: "urgent",
      evidence: expect.stringMatching(/processing.*24h ago/i),
    });
    expect(() => fulfillmentFact(fulfillment, 24, new Date(fulfillment.createdAt))).toThrow();
  });

  it("allows the whole expected arrival day in the store’s time zone", () => {
    const now = new Date("2026-11-02T07:59:59.999Z");
    expect(inventoryCheckDay(now, "Asia/Seoul")).toBe("2026-11-02");
    expect(inventoryCheckDay(now, "America/Los_Angeles")).toBe("2026-11-01");
    expect(inventoryCheckDay(new Date(now.getTime() + 1), "America/Los_Angeles")).toBe(
      "2026-11-02",
    );
  });

  it("tracks the exact option through sellout, low stock, replenishment and retirement", () => {
    const product = {
      id,
      siteId: "default",
      status: "published",
      visibility: "public",
      trackInventory: true,
      sku: "MUG",
      stockQuantity: 105,
      lowStockThreshold: 5,
    };
    const key = `product:${id}:BLUE`;
    const previous = new Set([key]);
    const read = (stockQuantity: number, enabled = true) =>
      inventoryFacts(
        {
          ...product,
          variants: [
            { name: "Blue", sku: "BLUE", stockQuantity, enabled },
            { name: "Red", sku: "RED", stockQuantity: 105, enabled: true },
          ],
        },
        "merch-products",
        previous,
      ).find((row) => row.key === key);
    expect(read(0)).toMatchObject({
      priority: "urgent",
      outcome: "open",
      href: `/admin/collections/merch-products/${id}`,
    });
    expect(read(5)).toMatchObject({ priority: "attention", outcome: "open" });
    expect(read(6)).toMatchObject({ outcome: "resolved" });
    expect(read(6, false)).toMatchObject({ outcome: "retired" });
    expect(
      inventoryFacts({ ...product, visibility: "private" }, "merch-products", previous),
    ).toEqual([
      expect.objectContaining({
        key,
        outcome: "retired",
        evidence: expect.stringContaining("private"),
      }),
    ]);
    // A disappeared option has no positive retirement evidence.
    expect(inventoryFacts(product, "merch-products", previous).some((row) => row.key === key)).toBe(
      false,
    );
  });

  it("closes only the evidenced return stage and starts a fresh receipt deadline at approval", () => {
    const start = "2026-12-01T00:00:00.000Z";
    const decision = "2026-12-02T03:00:00.000Z";
    const now = new Date("2026-12-02T04:00:00.000Z");
    const settings = {
      enabled: true,
      intervalMinutes: 60,
      returnReviewHours: 24,
      returnReceiptHours: 48,
    } as const;
    const request = {
      id,
      orderId,
      status: "requested",
      inventoryOutcome: "pending",
      requestedAt: start,
      updatedAt: start,
      decidedAt: null,
      receivedAt: null,
      detail: "private customer detail",
      operatorNote: "private note",
    } as const;
    const pending = returnFacts(request, settings, now);
    expect(pending).toEqual([
      expect.objectContaining({
        outcome: "open",
        priority: "urgent",
        evidence: expect.stringContaining("28h"),
      }),
    ]);
    const approved = returnFacts(
      { ...request, status: "approved", decidedAt: decision, updatedAt: decision },
      settings,
      now,
    );
    expect(approved).toEqual([
      expect.objectContaining({ key: pending[0].key, outcome: "resolved" }),
      expect.objectContaining({
        key: `return:${orderId}:${id}:receipt`,
        outcome: "open",
        priority: "watch",
        evidence: expect.stringContaining("1h"),
      }),
    ]);
    expect(JSON.stringify(approved)).not.toContain("private");
    for (const [inventoryOutcome, evidence] of [
      ["restocked", "restored the tracked units"],
      ["not-required", "No units required"],
      ["manual-required", "manual reconciliation"],
    ] as const) {
      const received = returnFacts(
        {
          ...request,
          status: "received",
          inventoryOutcome,
          decidedAt: decision,
          receivedAt: decision,
          updatedAt: decision,
        },
        settings,
        now,
      );
      expect(received.find((fact) => fact.key === approved[1].key)).toMatchObject({
        outcome: "resolved",
        evidence: expect.stringContaining(evidence),
      });
      const open = received.filter((fact) => fact.outcome === "open");
      expect(open).toEqual(
        inventoryOutcome === "manual-required"
          ? [
              expect.objectContaining({
                key: `return:${orderId}:${id}:inventory`,
                priority: "urgent",
              }),
            ]
          : [],
      );
    }
    const received = {
      ...request,
      status: "received",
      inventoryOutcome: "manual-required",
      decidedAt: decision,
      receivedAt: decision,
      updatedAt: decision,
    } as const;
    const recordedAt = now.toISOString();
    const reconciled = returnFacts(received, settings, now, recordedAt);
    expect(reconciled.find((fact) => fact.key.endsWith(":inventory"))).toMatchObject({
      outcome: "resolved",
      evidence: expect.stringContaining(recordedAt),
    });
    expect(reconciled.some((fact) => fact.outcome === "open")).toBe(false);
    expect(() =>
      returnFacts(received, settings, now, new Date(now.getTime() + 1).toISOString()),
    ).toThrow();
    expect(
      returnFacts(
        { ...request, status: "cancelled", decidedAt: decision, updatedAt: decision },
        settings,
        now,
      ),
    ).toEqual([expect.objectContaining({ key: pending[0].key, outcome: "retired" })]);
  });

  it("distinguishes each channel's dispatch record, staff retry, send and suppression", () => {
    const event = {
      id,
      orderId,
      kind: "payment.succeeded",
      inboxStatus: "sent",
      emailStatus: "attention",
      attempts: 5,
      nextAttemptAt: null,
    } as const;
    const first = notificationFacts(event);
    expect(first).toEqual([
      expect.objectContaining({ key: expect.stringMatching(/:inbox$/), outcome: "resolved" }),
      expect.objectContaining({
        key: expect.stringMatching(/:email$/),
        outcome: "open",
        priority: "urgent",
      }),
    ]);
    const email = (state: "pending" | "suppressed" | "sent") =>
      notificationFacts({ ...event, emailStatus: state, attempts: 0 }).find(
        (row) => row.key === first[1].key,
      );
    expect(email("pending")).toMatchObject({ outcome: "open", priority: "attention" });
    expect(email("suppressed")).toMatchObject({ outcome: "retired" });
    expect(email("sent")).toMatchObject({ outcome: "resolved" });
  });
});
