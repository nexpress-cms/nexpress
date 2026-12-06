import { expect, it } from "vitest";
import { npIsShopDeliveryReview } from "./shop-operations.js";

it("accepts only redacted carrier evidence for an exact shipment", () => {
  const order = "11111111-1111-4111-8111-111111111111";
  const shipment = "22222222-2222-4222-8222-222222222222";
  const subject = { siteId: "default", key: `tracking:${order}:${shipment}` };
  const current = { status: "exception", occurredAt: "2026-12-01T09:00:00.000Z" };

  expect(npIsShopDeliveryReview({ ...subject, current })).toBe(true);
  expect(npIsShopDeliveryReview({ ...subject, current: null })).toBe(true);
  const caseId = "33333333-3333-4333-8333-333333333333";
  for (const prefix of ["return-tracking", "exchange-tracking"]) {
    const key = `${prefix}:${order}:${caseId}:${shipment}`;
    expect(npIsShopDeliveryReview({ ...subject, key, current })).toBe(true);
    expect(npIsShopDeliveryReview({ ...subject, key: key + ":extra", current })).toBe(false);
  }
  for (const invalid of [
    { ...subject, current: { ...current, trackingNumber: "private" } },
    { ...subject, current: { ...current, status: "shipped" } },
    { ...subject, current: { ...current, occurredAt: "yesterday" } },
    { ...subject, key: `exchange-tracking:${order}:${shipment}`, current },
    { ...subject, key: `tracking:${order}`, current },
    { ...subject, siteId: "", current },
    { ...subject, bookingReference: "private", current },
  ])
    expect(npIsShopDeliveryReview(invalid)).toBe(false);
});
