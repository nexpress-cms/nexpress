import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { link, lstat, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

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

export async function fromReceipt<T>(
  dir: string,
  name: string,
  project: (data: Record<string, unknown>) => T,
) {
  try {
    const path = join(dir, name);
    assert.ok((await lstat(path)).isFile());
    const data = await readReceipt(path);
    assert.ok(data);
    return project(data);
  } catch {
    throw new Error(`Check ${JSON.stringify(name)} for a missing, invalid or mismatched receipt.`);
  }
}

export function assertSameDeployment(
  data: Record<string, unknown>,
  handoff: Record<string, unknown>,
) {
  assert.ok(
    data.siteId === handoff.siteId &&
      data.origin === handoff.origin &&
      data.buildId === handoff.buildId,
  );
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
