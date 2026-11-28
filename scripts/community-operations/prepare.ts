import { npRequireSiteBuildSeedArtifactV1 } from "@nexpress/app/lib/site-build-seed";
import { hashPassword, npMembers, npUsers, withDeferredPostCommit } from "@nexpress/core";
import { npParseBuildJsonV1 } from "@nexpress/core/agent-contract";
import { npRequireAuthUser, type NpAuthUser } from "@nexpress/core/auth-contract";
import { findDocuments, saveDocument, type NpTransaction } from "@nexpress/core/collections";
import { getSiteById, withCurrentSite } from "@nexpress/core/sites";
import { eq } from "drizzle-orm";
import { open, readFile, unlink } from "node:fs/promises";
import { adoptPilotBoards, pilotBoards, pilotBuildBoardIds } from "./pilot-boards.js";
import { communityPilot, ensureFor, getDb, shutdownBootstrap } from "../../src/lib/bootstrap.js";

const password = process.env.NP_COMMUNITY_PILOT_PASSWORD;
const staffId = process.env.NP_COMMUNITY_PILOT_STAFF_ID;
const [output, flag, seedPath, ...extra] = process.argv.slice(2);
if (flag !== undefined && (flag !== "--from-build" || !seedPath || extra.length))
  throw new Error("Usage: prepare.ts <site.json> [--from-build <site-build.seed.json>]");

if (!communityPilot || !password || !staffId || !output)
  throw new Error("Pilot setup is incomplete.");

async function preparePilotBoards(
  siteId: string,
  user: NpAuthUser,
  tx: NpTransaction,
  buildIds?: ReadonlyMap<string, string>,
) {
  const collection = "forum-boards";
  if (buildIds || (await findDocuments(collection, { limit: 1 }, user, { tx })).totalDocs > 0) {
    const documents = [];
    for (const { key } of pilotBoards) {
      const { docs } = await findDocuments(collection, { where: { key }, limit: 1 }, user, { tx });
      documents.push(...docs);
    }
    return { boardSource: "adopted", boards: adoptPilotBoards(siteId, documents, buildIds) };
  }
  const boards = [];
  for (const { key, name, writeMode } of pilotBoards) {
    const { doc } = await saveDocument(
      collection,
      null,
      {
        key,
        name,
        writeMode,
        skin: "community-full",
        audience: "public",
        moderation: "published",
        commentsEnabled: true,
      },
      user,
      { status: "published", tx },
    );
    if (typeof doc.id !== "string") throw new Error(`Missing created board ID for "${key}".`);
    boards.push({ key, id: doc.id });
  }
  return { boardSource: "created", boards };
}

try {
  await ensureFor("write");
  const db = getDb();
  const site = await getSiteById("default");
  if (!site?.settings.siteUrl || new URL(site.settings.siteUrl).origin !== process.env.SITE_URL) {
    throw new Error("The prepared site does not match the pilot deployment.");
  }
  const [staff] = await db.select().from(npUsers).where(eq(npUsers.id, staffId));
  if (!staff || staff.email !== "requester@example.test")
    throw new Error("Pilot staff is unavailable.");
  const user = npRequireAuthUser({
    id: staff.id,
    email: staff.email,
    name: staff.name,
    role: staff.role,
    tokenVersion: staff.tokenVersion,
  });
  const buildIds = seedPath
    ? pilotBuildBoardIds(
        npRequireSiteBuildSeedArtifactV1(npParseBuildJsonV1(await readFile(seedPath, "utf8"))).seed
          .documents,
      )
    : undefined;
  const hash = await hashPassword(password);
  // Keep the private receipt exclusive and roll back all fixture writes on a conflict.
  const receipt = await open(output, "wx", 0o600);
  try {
    await withCurrentSite(site.id, () =>
      withDeferredPostCommit(() =>
        db.transaction(
          async (tx) => {
            // The collection facade accepts the caller's Drizzle transaction as its opaque handle.
            const prepared = await preparePilotBoards(
              site.id,
              user,
              tx as unknown as NpTransaction,
              buildIds,
            );
            await tx.insert(npUsers).values({
              email: "approver@example.test",
              name: "Pilot Approver",
              password: hash,
              role: "admin",
              isSuperAdmin: true,
            });
            await tx.insert(npMembers).values(
              ["member-one", "member-two", "member-three", "reporter"].map((handle) => ({
                handle,
                email: `${handle}@example.test`,
                displayName: handle,
                password: hash,
                status: "active" as const,
                emailVerified: true,
              })),
            );
            await receipt.writeFile(
              `${JSON.stringify({ siteId: site.id, origin: process.env.SITE_URL, ...prepared }, null, 2)}\n`,
            );
          },
          { isolationLevel: "repeatable read" },
        ),
      ),
    );
  } catch (error) {
    await unlink(output);
    throw error;
  } finally {
    await receipt.close();
  }
} finally {
  await shutdownBootstrap();
}
