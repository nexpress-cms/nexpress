import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { link, readFile, rename, rm, writeFile } from "node:fs/promises";

export function receiptObject(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value && typeof value === "object" && !Array.isArray(value), "Invalid pilot receipt.");
}

export async function readReceipt(path: string) {
  const contents = await readFile(path, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  if (contents === undefined) return undefined;
  const receipt: unknown = JSON.parse(contents);
  receiptObject(receipt);
  return receipt;
}

export function replaceReceipt(path: string, receipt: Record<string, unknown>) {
  return publishReceipt(path, receipt, rename);
}

export function createReceipt(path: string, receipt: Record<string, unknown>) {
  return publishReceipt(path, receipt, link);
}

async function publishReceipt(
  path: string,
  receipt: Record<string, unknown>,
  publish: typeof rename,
) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(receipt, null, 2) + "\n", {
      mode: 0o600,
      flag: "wx",
    });
    await publish(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
