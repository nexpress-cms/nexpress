import { npPluginStorage, type getDb } from "@nexpress/core/db";
import { and, eq, inArray } from "drizzle-orm";

import { npRequireStoredShopOrder, type NpShopStoredOrder } from "./order-contract.js";
import { NP_SHOP_PLUGIN_ID, type NpShopTransaction } from "./order-draft-service.js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
const guestOwnerSegmentPattern = /^guest:[0-9a-f]{64}$/u;

function isOwnerSegment(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (guestOwnerSegmentPattern.test(value) ||
      (value.startsWith("member:") && uuidPattern.test(value.slice("member:".length))))
  );
}

function lookupStorageKey(orderId: string): string {
  return `order-lookup:${orderId}`;
}

function orderStorageKey(ownerSegment: string, orderId: string): string {
  return `order:${ownerSegment}:${orderId}`;
}

function readLookupIdentity(row: {
  key: string;
  value: unknown;
  expiresAt: Date | null;
}): { orderId: string; ownerSegment: string; purgeAt: string } | null {
  try {
    if (typeof row.value !== "object" || row.value === null || Array.isArray(row.value)) {
      return null;
    }
    const value = row.value as Record<string, unknown>;
    if (
      Object.getPrototypeOf(value) !== Object.prototype ||
      Object.keys(value).length !== 4 ||
      value.contract !== "np.shop-order-lookup.v1" ||
      typeof value.orderId !== "string" ||
      !uuidPattern.test(value.orderId) ||
      !isOwnerSegment(value.ownerSegment) ||
      typeof value.purgeAt !== "string" ||
      row.key !== lookupStorageKey(value.orderId) ||
      row.expiresAt?.toISOString() !== value.purgeAt ||
      new Date(value.purgeAt).toISOString() !== value.purgeAt
    ) {
      return null;
    }
    return {
      orderId: value.orderId,
      ownerSegment: value.ownerSegment,
      purgeAt: value.purgeAt,
    };
  } catch {
    return null;
  }
}

/** Batch the same canonical lookup and order binding for health and shift observations. */
export async function readShopOrderBindings(
  db: ReturnType<typeof getDb> | NpShopTransaction,
  siteId: string,
  orderIds: string[],
) {
  const lookupKeys = [...new Set(orderIds.map(lookupStorageKey))];
  const lookups = lookupKeys.length
    ? await db
        .select({
          key: npPluginStorage.key,
          value: npPluginStorage.value,
          expiresAt: npPluginStorage.expiresAt,
        })
        .from(npPluginStorage)
        .where(
          and(
            eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
            eq(npPluginStorage.siteId, siteId),
            inArray(npPluginStorage.key, lookupKeys),
          ),
        )
    : [];
  const lookupByOrderId = new Map(
    lookups
      .map(readLookupIdentity)
      .filter((value): value is NonNullable<typeof value> => value !== null)
      .map((value) => [value.orderId, value]),
  );
  const lookupRowKeys = new Set(lookups.map((row) => row.key));
  const lookupByOrderKey = new Map(
    [...lookupByOrderId.values()].map((lookup) => [
      orderStorageKey(lookup.ownerSegment, lookup.orderId),
      lookup,
    ]),
  );
  const orderKeys = [...lookupByOrderKey.keys()];
  const orderRows = orderKeys.length
    ? await db
        .select({
          key: npPluginStorage.key,
          value: npPluginStorage.value,
          expiresAt: npPluginStorage.expiresAt,
        })
        .from(npPluginStorage)
        .where(
          and(
            eq(npPluginStorage.pluginId, NP_SHOP_PLUGIN_ID),
            eq(npPluginStorage.siteId, siteId),
            inArray(npPluginStorage.key, orderKeys),
          ),
        )
    : [];
  // A missing entry is an orphan; null preserves evidence of a malformed binding.
  const bound = new Map<string, NpShopStoredOrder | null>();
  for (const id of orderIds) {
    if (!lookupByOrderId.has(id) && lookupRowKeys.has(lookupStorageKey(id))) bound.set(id, null);
  }
  for (const row of orderRows) {
    const lookup = lookupByOrderKey.get(row.key)!;
    try {
      const order = npRequireStoredShopOrder(row.value);
      bound.set(
        lookup.orderId,
        order.id === lookup.orderId &&
          order.ownerSegment === lookup.ownerSegment &&
          row.expiresAt?.toISOString() === order.purgeAt &&
          order.purgeAt === lookup.purgeAt
          ? order
          : null,
      );
    } catch {
      bound.set(lookup.orderId, null);
    }
  }
  return bound;
}
