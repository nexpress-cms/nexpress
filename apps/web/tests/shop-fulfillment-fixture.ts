import { randomUUID } from "node:crypto";
import { npRequireStoredShopFulfillment, npShopFulfillmentLimits } from "@nexpress/plugin-shop";

export function fulfillment(ageHours: number, status: "awaiting" | "processing" = "awaiting") {
  const now = Date.now();
  const expiresAt = new Date(now + 60 * 86_400_000);
  const created = now - ageHours * 3_600_000;
  const value = npRequireStoredShopFulfillment({
    contract: "np.shop-fulfillment-storage.v1",
    orderId: randomUUID(),
    ownerSegment: "guest:" + "a".repeat(64),
    status,
    revision: status === "awaiting" ? 1 : 2,
    privateDataStatus: "retained",
    carrier: null,
    trackingNumber: null,
    operatorNote: "Private warehouse note",
    createdAt: new Date(created).toISOString(),
    updatedAt: new Date(status === "awaiting" ? created : now).toISOString(),
    privateExpiresAt: new Date(
      created + npShopFulfillmentLimits.privateRetentionSeconds * 1_000,
    ).toISOString(),
    shippedAt: null,
    purgeAt: expiresAt.toISOString(),
  });
  return {
    pluginId: "shop",
    siteId: "default",
    key: `fulfillment:${value.orderId}`,
    value,
    expiresAt,
  };
}
