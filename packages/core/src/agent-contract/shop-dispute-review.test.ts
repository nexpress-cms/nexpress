import { describe, expect, it } from "vitest";
import {
  npIsShopDisputeReview,
  npShopDisputeReviewReason,
  type NpShopDisputeReview,
} from "./shop-operations.js";

const subject = {
  siteId: "default",
  key: `payment-dispute:stripe:${"a".repeat(64)}`,
  orderId: "11111111-1111-4111-8111-111111111111",
};
const won = { status: "won", reason: "duplicate", updatedAt: "2026-12-01T12:00:00.000Z" } as const;
const loss = { status: "lost", reason: "other" } as const;
const review = {
  ...subject,
  dispute: won,
  orderHold: "blocked",
  otherBlockers: [loss],
} satisfies NpShopDisputeReview;

describe("Shop dispute review", () => {
  it("distinguishes a closed dispute, a known blocker and incomplete order evidence", () => {
    expect(npIsShopDisputeReview(review)).toBe(true);
    for (const hold of ["cleared", "unknown"]) {
      expect(npIsShopDisputeReview({ ...review, orderHold: hold, otherBlockers: [] })).toBe(true);
      expect(npIsShopDisputeReview({ ...review, orderHold: hold })).toBe(false);
      expect(
        npIsShopDisputeReview({
          ...review,
          dispute: { ...won, ...loss },
          otherBlockers: [],
          orderHold: hold,
        }),
      ).toBe(false);
    }
    expect(npIsShopDisputeReview({ ...review, otherBlockers: [] })).toBe(false);
    expect(
      npIsShopDisputeReview({ ...review, dispute: null, orderHold: "unknown", otherBlockers: [] }),
    ).toBe(true);
    expect(npIsShopDisputeReview({ ...review, dispute: null })).toBe(false);
  });

  it("accepts only bounded, redacted subjects and blocking reasons", () => {
    expect(npShopDisputeReviewReason("merchant-private-note")).toBe("other");
    for (const invalid of [
      { ...review, key: "payment-dispute:stripe:raw-reference" },
      { ...review, orderId: "customer-order" },
      { ...review, dispute: { ...won, reason: "merchant-private-note" } },
      { ...review, dispute: { ...won, updatedAt: "yesterday" } },
      { ...review, dispute: { ...won, paymentReference: "private" } },
      { ...review, otherBlockers: [{ ...loss, reason: "private" }] },
      { ...review, otherBlockers: [{ ...loss, status: "won" }] },
      { ...review, otherBlockers: Array(20).fill(loss) },
    ])
      expect(npIsShopDisputeReview(invalid)).toBe(false);
  });
});
