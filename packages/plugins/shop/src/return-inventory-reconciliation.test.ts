import { expect, it } from "vitest";

import {
  NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT,
  npShopReturnInventoryReconciliationStorageKey,
  requireShopReturnInventoryReconciliation,
} from "./return-inventory-reconciliation.js";
import { NP_SHOP_RETURN_STORAGE_CONTRACT, type NpShopStoredReturn } from "./return-contract.js";

it("accepts only the complete tracked quantities for the same retained receipt", () => {
  const lines = [
    { lineKey: "cup:red", quantity: 2 },
    { lineKey: "cup:blue", quantity: 1 },
  ];
  const untracked = { lineKey: "untracked", quantity: 3 };
  const receivedAt = "2026-12-03T00:00:00.000Z";
  const returned: NpShopStoredReturn = {
    contract: NP_SHOP_RETURN_STORAGE_CONTRACT,
    id: "323e4567-e89b-42d3-a456-426614174000",
    orderId: "123e4567-e89b-42d3-a456-426614174000",
    ownerSegment: `guest:${"a".repeat(64)}`,
    status: "received",
    revision: 3,
    orderRevision: 3,
    lines: [...lines, untracked],
    reason: "damaged",
    detail: null,
    operatorNote: null,
    inventoryOutcome: "manual-required",
    requestedAt: receivedAt,
    updatedAt: receivedAt,
    decidedAt: receivedAt,
    receivedAt,
    purgeAt: "2027-01-01T00:00:00.000Z",
  };
  const value = {
    contract: NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT,
    orderId: returned.orderId,
    returnId: returned.id,
    returnRevision: returned.revision,
    recordedAt: receivedAt,
    staffUserId: "423e4567-e89b-42d3-a456-426614174000",
    lines: [...lines].reverse(),
    reason: "Matched both stock entries",
  };
  const row = {
    key: npShopReturnInventoryReconciliationStorageKey(returned.orderId),
    value,
    expiresAt: new Date(returned.purgeAt),
  };
  expect(requireShopReturnInventoryReconciliation(row, returned, lines)).toEqual(value);
  for (const invalid of [
    { ...row, expiresAt: null },
    { ...row, value: { ...value, returnId: returned.orderId } },
    { ...row, value: { ...value, returnRevision: 2 } },
    { ...row, value: { ...value, recordedAt: returned.purgeAt } },
    { ...row, value: { ...value, lines: [lines[0]] } },
    { ...row, value: { ...value, lines: [lines[0], lines[0]] } },
    { ...row, value: { ...value, lines: [lines[0], untracked] } },
    { ...row, value: { ...value, lines: [lines[0], { ...lines[1], quantity: 2 }] } },
  ])
    expect(() => requireShopReturnInventoryReconciliation(invalid, returned, lines)).toThrow();
});
