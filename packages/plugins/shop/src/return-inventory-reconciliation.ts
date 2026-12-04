import {
  npIsShopReturnInventoryEvidence,
  type NpShopReturnInventoryEvidence,
} from "@nexpress/core/agent-contract";
import { npAuthUuidPattern } from "@nexpress/core/auth-contract";
import { npPluginStorage } from "@nexpress/core/db";
import { sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import type { NpShopReturnLine, NpShopStoredReturn } from "./return-contract.js";

export const NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT =
  "np.shop-return-inventory-reconciliation.v1" as const;
export const npShopReturnInventoryReconciliationKeyPrefix = "return-inventory-reconciliation:";
const uuid = new RegExp(npAuthUuidPattern, "u");

export function npShopReturnInventoryReconciliationStorageKey(orderId: string): string {
  return npShopReturnInventoryReconciliationKeyPrefix + orderId;
}

export interface NpShopStoredReturnInventoryReconciliation extends NpShopReturnInventoryEvidence {
  contract: typeof NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT;
  orderId: string;
  returnId: string;
  returnRevision: number;
  recordedAt: string;
  staffUserId: string;
}

export function shopReturnInventoryLinesMatch(
  submitted: readonly NpShopReturnLine[],
  expected: readonly NpShopReturnLine[],
): boolean {
  if (submitted.length !== expected.length || !expected.length) return false;
  const quantities = new Map(submitted.map((line) => [line.lineKey, line.quantity]));
  return expected.every((line) => quantities.get(line.lineKey) === line.quantity);
}

export function requireShopReturnInventoryReconciliation(
  row: { key: string; value: unknown; expiresAt: Date | null },
  returned: NpShopStoredReturn,
  expectedLines: readonly NpShopReturnLine[],
): NpShopStoredReturnInventoryReconciliation {
  const value = row.value;
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid Shop return inventory reconciliation.");
  const record = value as Record<string, unknown>;
  const evidence = { lines: record.lines, reason: record.reason };
  if (
    Object.keys(record).length !== 8 ||
    returned.status !== "received" ||
    returned.inventoryOutcome !== "manual-required" ||
    returned.receivedAt === null ||
    row.key !== npShopReturnInventoryReconciliationStorageKey(returned.orderId) ||
    row.expiresAt?.toISOString() !== returned.purgeAt ||
    record.contract !== NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT ||
    record.orderId !== returned.orderId ||
    record.returnId !== returned.id ||
    record.returnRevision !== returned.revision ||
    typeof record.staffUserId !== "string" ||
    !uuid.test(record.staffUserId) ||
    typeof record.recordedAt !== "string" ||
    !Number.isFinite(Date.parse(record.recordedAt)) ||
    new Date(record.recordedAt).toISOString() !== record.recordedAt ||
    record.recordedAt < returned.receivedAt ||
    record.recordedAt >= returned.purgeAt ||
    !npIsShopReturnInventoryEvidence(evidence) ||
    !shopReturnInventoryLinesMatch(evidence.lines, expectedLines)
  )
    throw new Error("Invalid Shop return inventory reconciliation.");
  return {
    contract: NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT,
    orderId: returned.orderId,
    returnId: returned.id,
    returnRevision: returned.revision,
    recordedAt: record.recordedAt,
    staffUserId: record.staffUserId,
    ...evidence,
  };
}

/** Correlate on the outer return row when counting or discovering outstanding inventory work. */
export function hasShopReturnInventoryReconciliation() {
  const evidence = alias(npPluginStorage, "return_inventory_reconciliation");
  return sql`exists (select 1 from ${npPluginStorage} as ${sql.identifier("return_inventory_reconciliation")}
    where ${evidence.pluginId} = ${npPluginStorage.pluginId}
      and ${evidence.siteId} = ${npPluginStorage.siteId}
      and ${evidence.key} = ${npShopReturnInventoryReconciliationKeyPrefix} || (${npPluginStorage.value}->>'orderId')
      and ${evidence.expiresAt} = ${npPluginStorage.expiresAt}
      and ${evidence.value}->>'contract' = ${NP_SHOP_RETURN_INVENTORY_RECONCILIATION_CONTRACT}
      and ${evidence.value}->'orderId' = ${npPluginStorage.value}->'orderId'
      and ${evidence.value}->'returnId' = ${npPluginStorage.value}->'id'
      and ${evidence.value}->'returnRevision' = ${npPluginStorage.value}->'revision')`;
}
