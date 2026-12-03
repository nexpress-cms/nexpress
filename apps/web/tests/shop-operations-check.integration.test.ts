import { randomUUID } from "node:crypto";
import {
  dispatchPluginAction,
  npSites,
  registerCollection,
  runPluginScheduledTask,
  withCurrentSite,
} from "@nexpress/core";
import { loadPlugins, resetPlugins } from "@nexpress/core/bootstrap";
import {
  npIsShopCheckState,
  npShopOperationsRecipe as recipe,
} from "@nexpress/core/agent-contract";
import { npAgentProviderCalls, npAgentRuns, npPluginStorage } from "@nexpress/core/db";
import { npCreateEmptyRichTextContent } from "@nexpress/core/fields";
import { shopCollections, shopPlugin } from "@nexpress/plugin-shop";
import { and, eq, ne } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  shopProductsTable,
  shopProductsVariantsTable,
  shopProductsGalleryTable,
  shopProductsCategoriesTable,
} from "@/db/generated/collections";
import {
  ensureMigrated,
  getTestDb,
  registerTestCollections,
  truncateAll,
  closeTestDb,
  skipIfNoTestDb,
} from "./harness.js";

const staff = { kind: "staff", userId: randomUUID() } as const;
function action(id: string, payload?: unknown, site = "default") {
  return withCurrentSite(site, async () => {
    const result = await dispatchPluginAction("shop", id, payload, staff);
    if (!result.ok || !npIsShopCheckState(result.data))
      throw new Error(result.error ?? "Invalid Shop check response");
    return result.data;
  });
}

describe.skipIf(skipIfNoTestDb())("Shop operations recipe", () => {
  beforeAll(async () => {
    await ensureMigrated();
    registerTestCollections();
    registerCollection("shop-products", shopProductsTable, shopCollections[1], {
      childTables: { gallery: shopProductsGalleryTable, variants: shopProductsVariantsTable },
      joinTables: { categories: shopProductsCategoriesTable },
    });
    resetPlugins();
    await loadPlugins([shopPlugin]);
  });
  beforeEach(truncateAll);
  afterAll(async () => {
    resetPlugins();
    await closeTestDb();
  });

  it("persists site-specific shift evidence, rechecks exact subjects and preserves uncertain outcomes", async () => {
    const db = await getTestDb();
    const productId = randomUUID(),
      orderId = randomUUID(),
      returnId = randomUUID(),
      eventId = randomUUID();
    const createdAt = new Date(Date.now() - 27 * 3_600_000).toISOString();
    const expiresAt = new Date(Date.now() + 7 * 86_400_000);
    const privateDetail = "customer-private@example.invalid";
    const returnKey = "return:" + orderId,
      eventKey = "order-notification:" + orderId + ":payment.succeeded";
    const storedReturn = {
      contract: "np.shop-return-storage.v1",
      id: returnId,
      orderId,
      ownerSegment: "guest:" + "a".repeat(64),
      status: "requested",
      revision: 1,
      orderRevision: 1,
      lines: [{ lineKey: "product:variant", quantity: 1 }],
      reason: "defective",
      detail: privateDetail,
      operatorNote: null,
      inventoryOutcome: "pending",
      requestedAt: createdAt,
      updatedAt: createdAt,
      decidedAt: null,
      receivedAt: null,
      purgeAt: expiresAt.toISOString(),
    };
    const notification = {
      contract: "np.shop-order-notification.v1",
      id: eventId,
      orderId,
      ownerSegment: storedReturn.ownerSegment,
      kind: "payment.succeeded",
      orderRevision: 2,
      occurredAt: createdAt,
      status: "attention",
      inboxStatus: "not-applicable",
      emailStatus: "attention",
      notificationId: null,
      attempts: 5,
      claimId: null,
      claimedAt: null,
      leaseExpiresAt: null,
      nextAttemptAt: null,
      lastErrorCode: "email-delivery-failed",
      completedAt: null,
      purgeAt: expiresAt.toISOString(),
    };
    await db.insert(npSites).values({ id: "other-shop", name: "Other Shop" });
    const otherId = randomUUID();
    for (const [siteId, id, stock] of [
      ["default", productId, 20],
      ["other-shop", otherId, 1],
    ] as const) {
      await db.insert(shopProductsTable).values({
        id,
        siteId,
        status: "published",
        visibility: "public",
        name: "Blue mug",
        slug: "blue-mug-" + siteId,
        description: npCreateEmptyRichTextContent(),
        currency: "KRW",
        priceMinor: 2500,
        trackInventory: true,
        stockQuantity: stock,
        lowStockThreshold: 3,
        available: true,
        inventoryState: stock > 3 ? "in-stock" : "low-stock",
        skin: "classic",
        publishedAt: new Date(),
      });
    }
    await db.insert(shopProductsVariantsTable).values([
      {
        parentId: productId,
        order: 0,
        name: "Red",
        sku: "MUG-RED",
        stockQuantity: 20,
        enabled: true,
      },
      {
        parentId: productId,
        order: 1,
        name: "Blue",
        sku: "MUG-BLUE",
        stockQuantity: 0,
        enabled: true,
      },
    ]);
    await db.insert(npPluginStorage).values([
      { pluginId: "shop", siteId: "default", key: returnKey, value: storedReturn, expiresAt },
      { pluginId: "shop", siteId: "default", key: eventKey, value: notification, expiresAt },
    ]);
    const sourceRows = () =>
      db
        .select()
        .from(npPluginStorage)
        .where(ne(npPluginStorage.key, "operations-check:v1"))
        .orderBy(npPluginStorage.key);
    const before = await sourceRows();
    const catalog = () =>
      Promise.all([
        db.select().from(shopProductsTable).orderBy(shopProductsTable.id),
        db.select().from(shopProductsVariantsTable).orderBy(shopProductsVariantsTable.order),
      ]);
    const beforeCatalog = await catalog();
    const tick = () =>
      withCurrentSite("default", () => runPluginScheduledTask("shop", recipe.schedule));
    const initial = await action(recipe.read);
    expect(initial).toMatchObject({ revision: 0, settings: { enabled: false }, report: null });
    await tick();
    expect(
      await db.select().from(npPluginStorage).where(eq(npPluginStorage.key, "operations-check:v1")),
    ).toHaveLength(0);
    const settings = { ...initial.settings, enabled: true };
    await expect(
      action(recipe.configure, { siteId: "default", revision: 0, settings }, "other-shop"),
    ).rejects.toThrow();
    expect(
      await withCurrentSite("default", () =>
        dispatchPluginAction(
          "shop",
          recipe.configure,
          { siteId: "default", revision: 0, settings },
          { kind: "plugin", pluginId: "other" },
        ),
      ),
    ).toMatchObject({ ok: false });
    const enabled = await action(recipe.configure, {
      siteId: initial.siteId,
      revision: 0,
      settings: { ...initial.settings, enabled: true },
    });
    await tick();
    const first = (await action(recipe.read)).report;
    expect(first?.coverage).toEqual({
      inventory: "complete",
      returns: "complete",
      notifications: "complete",
    });
    expect(first?.items).toHaveLength(3);
    expect(first?.items.every((item) => item.status === "new" && item.priority === "urgent")).toBe(
      true,
    );
    expect(JSON.stringify(first)).not.toContain(otherId);
    expect(JSON.stringify(first)).not.toContain(privateDetail);
    expect(JSON.stringify(first)).not.toContain(storedReturn.ownerSegment);
    expect(await sourceRows()).toEqual(before);
    expect(await catalog()).toEqual(beforeCatalog);
    await tick();
    expect((await action(recipe.read)).report).toEqual(first);
    expect(await action(recipe.read, undefined, "other-shop")).toEqual({
      ...initial,
      siteId: "other-shop",
    });

    // Outside the recipe the store restocks and a staff member approves review. Simulate loss
    // of the delivery receipt. Its absence must retain the last verified failed observation.
    await db
      .update(shopProductsTable)
      .set({ stockQuantity: 29, inventoryState: "in-stock" })
      .where(eq(shopProductsTable.id, productId));
    await db
      .update(shopProductsVariantsTable)
      .set({ stockQuantity: 9 })
      .where(
        and(
          eq(shopProductsVariantsTable.parentId, productId),
          eq(shopProductsVariantsTable.sku, "MUG-BLUE"),
        ),
      );
    const decisionTime = new Date().toISOString();
    await db
      .update(npPluginStorage)
      .set({
        value: {
          ...storedReturn,
          status: "approved",
          decidedAt: decisionTime,
          updatedAt: decisionTime,
          revision: 2,
        },
      })
      .where(eq(npPluginStorage.key, returnKey));
    await db.delete(npPluginStorage).where(eq(npPluginStorage.key, eventKey));
    const changed = await sourceRows();
    const changedCatalog = await catalog();
    const request = { siteId: initial.siteId, revision: enabled.revision, sequence: 1 };
    const [second, replay] = await Promise.all([
      action(recipe.run, request),
      action(recipe.run, request),
    ]);
    expect(replay.report).toEqual(second.report);
    expect(second.report?.sequence).toBe(2);
    expect(second.report?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "inventory", status: "resolved" }),
        expect.objectContaining({ source: "returns", status: "resolved" }),
        expect.objectContaining({ source: "returns", status: "new" }),
        expect.objectContaining({
          source: "notifications",
          status: "unconfirmed",
          observedAt: first?.checkedAt,
        }),
      ]),
    );
    expect(second.report?.items).toHaveLength(4);
    expect(await sourceRows()).toEqual(changed);
    expect(await catalog()).toEqual(changedCatalog);
    await db.insert(npPluginStorage).values({
      pluginId: "shop",
      siteId: "default",
      key: eventKey,
      expiresAt,
      value: {
        ...notification,
        status: "completed",
        emailStatus: "sent",
        lastErrorCode: null,
        completedAt: new Date().toISOString(),
      },
    });
    const recovered = await action(recipe.run, {
      siteId: initial.siteId,
      revision: enabled.revision,
      sequence: 2,
    });
    expect(recovered.report?.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "notifications", status: "resolved" }),
        expect.objectContaining({ source: "returns", status: "ongoing" }),
      ]),
    );
    expect(recovered.report?.items).toHaveLength(2);
    expect(await db.$count(npAgentProviderCalls)).toBe(0);
    expect(await db.$count(npAgentRuns)).toBe(0);
    expect(
      await db
        .select()
        .from(npPluginStorage)
        .where(and(eq(npPluginStorage.pluginId, "shop"), eq(npPluginStorage.siteId, "other-shop"))),
    ).toHaveLength(0);
  });

  it("tracks a new stockout through restock while all ordinary inventory slots stay occupied", async () => {
    const db = await getTestDb();
    const product = (sku: string, stockQuantity: number) => ({
      id: randomUUID(),
      sku,
      name: sku,
      slug: sku.toLowerCase(),
      description: npCreateEmptyRichTextContent(),
      status: "published" as const,
      visibility: "public" as const,
      publishedAt: new Date(),
      available: true,
      trackInventory: true,
      stockQuantity,
      inventoryState: stockQuantity > 3 ? "in-stock" : "low-stock",
      lowStockThreshold: 3,
    });
    const lowStock = Array.from({ length: recipe.maxItemsPerSource }, (_, i) =>
      product(`LOW-${i}`, 2),
    );
    const mug = product("MUG", 20);
    await db.insert(shopProductsTable).values([...lowStock, mug]);
    const initial = await action(recipe.read);
    const { siteId, revision } = await action(recipe.configure, {
      siteId: initial.siteId,
      revision: initial.revision,
      settings: { ...initial.settings, enabled: true },
    });
    const check = (sequence: number) => action(recipe.run, { siteId, revision, sequence });
    const { report: first } = await check(0);
    const priorKeys = lowStock.map((row) => "product:" + row.id).sort();
    expect(first?.items.map((item) => item.key).sort()).toEqual(priorKeys);

    await db.insert(shopProductsVariantsTable).values([
      { parentId: mug.id, order: 0, name: "Red", sku: "MUG-RED", stockQuantity: 20 },
      { parentId: mug.id, order: 1, name: "Blue", sku: "MUG-BLUE", stockQuantity: 0 },
    ]);
    const stockoutKey = `product:${mug.id}:MUG-BLUE`;
    const { report: second } = await check(1);
    expect(second?.items[0]).toMatchObject({
      key: stockoutKey,
      status: "new",
      priority: "urgent",
      evidence: expect.stringContaining("0 units on hand"),
      href: `/admin/collections/shop-products/${mug.id}`,
    });
    await db
      .update(shopProductsVariantsTable)
      .set({ stockQuantity: 8 })
      .where(
        and(
          eq(shopProductsVariantsTable.parentId, mug.id),
          eq(shopProductsVariantsTable.sku, "MUG-BLUE"),
        ),
      );
    await check(2);
    const { report: third } = await action(recipe.read);
    expect(third?.sequence).toBe(3);
    expect(third?.items.find((item) => item.key === stockoutKey)).toMatchObject({
      status: "resolved",
      firstSeenAt: second?.checkedAt,
      evidence: expect.stringContaining("8 units on hand"),
    });
    for (const report of [second, third]) {
      expect(report?.items).toHaveLength(priorKeys.length + 1);
      const ongoing = report?.items.filter((item) => item.status === "ongoing");
      expect(ongoing?.map((item) => item.key).sort()).toEqual(priorKeys);
      expect(ongoing?.every((item) => item.firstSeenAt === first?.checkedAt)).toBe(true);
    }
  });
});
