import { npAgentProviderCalls, npReports } from "@nexpress/core";
import { npCreateEmptyRichTextContent } from "@nexpress/core/fields";
import { PgBossAdapter } from "@nexpress/core/jobs";
import { createSite, grantSiteMembership, withCurrentSite } from "@nexpress/core/sites";
import { createForum } from "@nexpress/plugin-forum";
import { count, eq, sql } from "drizzle-orm";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as collectionGET, POST as collectionPOST } from "@/app/api/collections/[slug]/route";
import {
  DELETE as collectionDELETE,
  GET as collectionDetailGET,
  PATCH as collectionPATCH,
} from "@/app/api/collections/[slug]/[id]/route";
import {
  GET as commentsGET,
  POST as commentsPOST,
} from "@/app/api/collections/[slug]/[id]/comments/route";
import { GET as dailyReportGET } from "@/app/api/admin/ops/community-daily-report/route";
import { GET as adminReportsGET } from "@/app/api/admin/community/reports/route";
import { POST as resolveReportPOST } from "@/app/api/admin/community/reports/[id]/resolve/route";
import { GET as reactionsGET } from "@/app/api/reactions/route";
import { POST as reportPOST } from "@/app/api/reports/route";
import { POST as viewPOST } from "@/app/api/views/route";
import {
  forumBoardsTable,
  forumPostsAttachmentsTable,
  forumPostsTable,
} from "@/db/generated/collections";
import type { ForumPostsDocument } from "@/db/generated/documents";
import { NextRequest } from "next/server";

// eslint-disable-next-line import-x/no-relative-packages
import { readCommunityDailyOps } from "../../../packages/app/src/lib/community-daily-ops.js";
import {
  closeTestDb,
  ensureMigrated,
  getTestDb,
  getTestDatabaseUrl,
  readJson,
  registerTestCollections,
  seedActiveMember,
  seedUser,
  skipIfNoTestDb,
  truncateAll,
} from "./harness.js";

const contextProductId = "123e4567-e89b-42d3-a456-426614174000";
const forumDefinition = createForum({
  contextualQuestions: {
    boardKey: "product-questions",
    sources: [
      {
        type: "shop-product",
        resolve: (ids) =>
          Promise.resolve(
            ids.includes(contextProductId)
              ? [
                  {
                    id: contextProductId,
                    label: "문의 대상 상품",
                    href: "/shop/products/question-product",
                  },
                ]
              : [],
          ),
      },
    ],
  },
});
const forumCollections = forumDefinition.collections;

const officialAnswer = {
  version: 1,
  document: {
    root: {
      type: "root",
      version: 1,
      direction: null,
      format: "",
      indent: 0,
      children: [
        {
          type: "paragraph",
          version: 1,
          direction: null,
          format: "",
          indent: 0,
          children: [{ type: "text", version: 1, text: "내일 출고됩니다." }],
        },
      ],
    },
  },
} as const;

function request(
  path: string,
  session: { cookie: string; csrfCookie: string; csrfHeader: string },
  init: RequestInit,
): NextRequest {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  headers.set("cookie", `${session.cookie}; ${session.csrfCookie}`);
  headers.set("x-csrf-token", session.csrfHeader);
  return new NextRequest(`http://localhost:3000${path}`, { ...init, headers });
}

describe.skipIf(skipIfNoTestDb())("forum board member policy", () => {
  beforeAll(async () => {
    await ensureMigrated();
    registerTestCollections();
    const { registerCollection } = await import("@nexpress/core");
    registerCollection("forum-boards", forumBoardsTable as never, forumCollections[0]);
    registerCollection("forum-posts", forumPostsTable as never, forumCollections[1], {
      childTables: { attachments: forumPostsAttachmentsTable as never },
    });
  });

  beforeEach(async () => {
    await truncateAll();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  async function createBoard(input: {
    key: string;
    moderation?: "published" | "pending";
    commentsEnabled?: boolean;
    status?: "draft" | "published";
    writeMode?: "members" | "staff" | "closed";
    audience?: "public" | "members" | "private";
  }): Promise<{ id: string; staff: Awaited<ReturnType<typeof seedUser>> }> {
    const staff = await seedUser({ role: "editor" });
    const response = await collectionPOST(
      request(
        "/api/collections/forum-boards",
        {
          cookie: `np-session=${staff.accessToken}`,
          csrfCookie: `np-csrf=${staff.csrfToken}`,
          csrfHeader: staff.csrfToken,
        },
        {
          method: "POST",
          body: JSON.stringify({
            key: input.key,
            name: input.key,
            skin: "classic",
            audience: input.audience ?? "public",
            writeMode: input.writeMode ?? "members",
            moderation: input.moderation ?? "published",
            commentsEnabled: input.commentsEnabled ?? true,
            pageSize: 20,
            categories: [{ key: "question", label: "질문" }],
            _status: input.status ?? "published",
          }),
        },
      ),
      { params: Promise.resolve({ slug: "forum-boards" }) },
    );
    const result = await readJson<{ id: string }>(response);
    expect(result.status).toBe(201);
    return { id: result.body.id, staff };
  }

  async function createPost(
    boardId: string,
    body: Record<string, unknown> = {},
  ): Promise<{ response: Response; member: Awaited<ReturnType<typeof seedActiveMember>> }> {
    const member = await seedActiveMember({
      handle: `writer-${Math.random().toString(36).slice(2)}`,
    });
    const response = await collectionPOST(
      request(
        "/api/collections/forum-posts",
        {
          cookie: `np-mb-session=${member.sessionCookie}`,
          csrfCookie: `np-mb-csrf=${member.csrfCookie}`,
          csrfHeader: member.csrfCookie,
        },
        {
          method: "POST",
          body: JSON.stringify({
            board: boardId,
            title: "한글 제목은 URL 계약과 분리됩니다",
            body: npCreateEmptyRichTextContent(),
            category: "question",
            ...body,
          }),
        },
      ),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    return { response, member };
  }

  it("refreshes the community report after a public reply, report resolution and delayed job cancellation", async () => {
    const { id: boardId } = await createBoard({ key: "questions" });
    const { response, member: author } = await createPost(boardId);
    const post = await readJson<{ id: string }>(response);
    expect(post.status).toBe(201);
    const postId = post.body.id;
    expect((await createPost(boardId, { audience: "private" })).response.status).toBe(201);
    const reporter = await seedActiveMember({ handle: "daily-ops-reporter" });
    const memberSession = {
      cookie: `np-mb-session=${reporter.sessionCookie}`,
      csrfCookie: `np-mb-csrf=${reporter.csrfCookie}`,
      csrfHeader: reporter.csrfCookie,
    };
    const report = await readJson<{ id: string }>(
      await reportPOST(
        request("/api/reports", memberSession, {
          method: "POST",
          body: JSON.stringify({
            targetType: "forum-posts",
            targetId: postId,
            reason: "Review this question",
          }),
        }),
      ),
    );
    expect(report.status).toBe(201);
    const reportId = report.body.id;
    const db = await getTestDb();
    await db
      .update(npReports)
      .set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) })
      .where(eq(npReports.id, reportId));
    await db.insert(npReports).values({
      reporterId: author.memberId,
      targetType: "forum-posts",
      targetId: postId,
      reason: "A recent report outside the daily queue cutoff",
    });
    const staff = await seedUser();
    const actor = {
      id: staff.userId,
      email: staff.email,
      name: staff.name,
      role: staff.role,
      tokenVersion: 0,
    };
    const staffSession = {
      cookie: `np-session=${staff.accessToken}`,
      csrfCookie: `np-csrf=${staff.csrfToken}`,
      csrfHeader: staff.csrfToken,
    };
    const reportPath = "/api/admin/ops/community-daily-report";
    const getReport = () => dailyReportGET(request(reportPath, staffSession, { method: "GET" }));
    expect(
      (await dailyReportGET(new NextRequest(`http://localhost:3000${reportPath}`))).status,
    ).toBe(401);
    const url = getTestDatabaseUrl();
    if (!url) throw new Error("TEST_DATABASE_URL not set");
    const adapter = new PgBossAdapter(url, { supervise: false, schedule: false });

    try {
      await adapter.startProducer();
      const queue = "content.afterSave";
      await adapter.getBoss().createQueue(queue);
      await adapter.getBoss().createQueue("content.afterDelete");
      const target = {
        siteId: "default",
        collection: "forum-posts",
        documentId: postId,
        userId: null,
        memberId: author.memberId,
      };
      const payload = { ...target, operation: "create" };
      const queued = await db.execute(sql`
        insert into pgboss.job (name, state, created_on, start_after, data) values
          (${queue}, 'created', now()-interval '25 minutes', now()-interval '20 minutes', ${JSON.stringify(payload)}::jsonb),
          ('content.afterDelete', 'retry', now()-interval '25 minutes', now()-interval '20 minutes', ${JSON.stringify(target)}::jsonb),
          (${queue}, 'created', now(), now()+interval '30 minutes', ${JSON.stringify(payload)}::jsonb),
          (${queue}, 'retry', now()-interval '25 minutes', now()-interval '20 minutes', ${JSON.stringify({ ...payload, siteId: "other" })}::jsonb)
        returning id`);
      const jobId = queued.rows[0]?.id;
      expect(typeof jobId).toBe("string");

      vi.stubEnv("NP_ENABLE_JOBS", "1");
      const apiResponse = await getReport();
      expect(apiResponse.headers.get("cache-control")).toBe("private, no-store");
      const { status, body: before } =
        await readJson<NonNullable<Awaited<ReturnType<typeof readCommunityDailyOps>>>>(apiResponse);
      expect(status).toBe(200);
      expect(before.schemaVersion).toBe("np.community-daily-ops.v1");
      expect(before.siteId).toBe("default");
      expect(before).toEqual(await readCommunityDailyOps(actor, new Date(before.asOf)));
      expect(before.cards).toMatchObject([
        {
          id: "questions",
          state: "complete",
          count: 1,
          items: [{ href: `/boards/questions/${postId}` }],
        },
        {
          id: "reports",
          state: "complete",
          count: 1,
          items: [{ href: `/admin/community/reports?reportId=${reportId}` }],
        },
        {
          id: "jobs",
          state: "complete",
          count: 2,
          items: [
            { href: "/admin/jobs?name=content.afterDelete", count: 1 },
            { href: "/admin/jobs?name=content.afterSave", count: 1 },
          ],
        },
      ]);
      const otherSite = "daily-ops-private";
      await createSite({ id: otherSite, name: "Daily Ops private site" });
      const readOtherSite = () => withCurrentSite(otherSite, getReport);
      expect((await readOtherSite()).status).toBe(403);
      await grantSiteMembership(otherSite, staff.userId, "editor");
      expect((await readOtherSite()).status).toBe(403);
      await grantSiteMembership(otherSite, staff.userId, "admin");
      expect(await readJson(await readOtherSite())).toMatchObject({
        status: 200,
        body: {
          siteId: otherSite,
          cards: [
            { id: "questions", state: "unavailable", count: null },
            { id: "reports", state: "complete", count: 0 },
            { id: "jobs", state: "complete", count: 0, items: [] },
          ],
        },
      });
      const filtered = await readJson<{ docs: { id: string }[] }>(
        await adminReportsGET(
          request(`/api/admin/community/reports?reportId=${reportId}`, staffSession, {
            method: "GET",
          }),
        ),
      );
      expect(filtered.status).toBe(200);
      expect(filtered.body.docs.map(({ id }) => id)).toEqual([reportId]);
      expect(await adapter.listJobs({ name: queue, source: "archive", state: "expired" })).toEqual({
        jobs: [],
        total: 0,
      });
      expect(
        await adapter.listJobs({ name: queue, source: "live", state: "created" }),
      ).toMatchObject({
        total: 2,
        jobs: expect.arrayContaining([expect.objectContaining({ id: jobId })]),
      });
      // The following writes exercise the existing handlers and queue owner.
      vi.stubEnv("NP_ENABLE_JOBS", "0");
      const reply = await commentsPOST(
        request(`/api/collections/forum-posts/${postId}/comments`, memberSession, {
          method: "POST",
          body: JSON.stringify({ bodyMd: "Use the development guide.", parentId: null }),
        }),
        { params: Promise.resolve({ slug: "forum-posts", id: postId }) },
      );
      expect(reply.status).toBe(201);
      const resolved = await resolveReportPOST(
        request(`/api/admin/community/reports/${reportId}/resolve`, staffSession, {
          method: "POST",
          body: JSON.stringify({ action: "dismiss" }),
        }),
        { params: Promise.resolve({ id: reportId }) },
      );
      expect(resolved.status).toBe(200);
      await adapter.cancelJob(String(jobId));

      vi.stubEnv("NP_ENABLE_JOBS", "1");
      expect((await readJson(await getReport())).body).toMatchObject({
        cards: [
          { id: "questions", state: "complete", count: 0 },
          { id: "reports", state: "complete", count: 0 },
          {
            id: "jobs",
            state: "complete",
            count: 1,
            items: [{ href: "/admin/jobs?name=content.afterDelete", count: 1 }],
          },
        ],
      });
      // The 50 newest questions are answered. An older question lies outside the sample.
      await db.insert(forumPostsTable).values(
        Array.from({ length: 50 }, (_, index) => ({
          board: boardId,
          title: `Answered question ${index}`,
          status: "published" as const,
          body: npCreateEmptyRichTextContent(),
          answeredAt: new Date(),
        })),
      );
      // A busy queue times out independently of the other two sources.
      const degraded = await db.transaction(async (tx) => {
        await tx.execute(sql`lock table pgboss.job in access exclusive mode`);
        return readJson(await getReport());
      });
      expect(degraded.status).toBe(200);
      expect(degraded.body).toMatchObject({
        cards: [
          { id: "questions", state: "partial", count: 0 },
          { id: "reports", state: "complete", count: 0 },
          { id: "jobs", state: "unavailable", count: null },
        ],
      });
      expect(await db.select({ count: count() }).from(npAgentProviderCalls)).toEqual([
        { count: 0 },
      ]);
    } finally {
      vi.unstubAllEnvs();
      await adapter.stop();
      await db.execute(sql`drop schema if exists pgboss cascade`);
    }
  });

  it("persists a proof-bound product question and staff-owned official answer", async () => {
    const { id: boardId, staff } = await createBoard({ key: "product-questions" });
    const member = await seedActiveMember({ handle: "product-question-author" });
    const adapter = forumDefinition.contextualQuestions;
    expect(adapter).not.toBeNull();
    const markup = renderToStaticMarkup(
      await adapter!.renderContextQuestions({
        contextType: "shop-product",
        contextId: contextProductId,
        memberId: member.memberId,
      }),
    );
    const proof = /[?&]context=([^"&]+)/u.exec(markup)?.[1];
    expect(proof).toBeDefined();

    const create = await collectionPOST(
      request(
        "/api/collections/forum-posts",
        {
          cookie: `np-mb-session=${member.sessionCookie}`,
          csrfCookie: `np-mb-csrf=${member.csrfCookie}`,
          csrfHeader: member.csrfCookie,
        },
        {
          method: "POST",
          body: JSON.stringify({
            board: boardId,
            title: "언제 출고되나요?",
            body: npCreateEmptyRichTextContent(),
            category: "question",
            contextType: "shop-product",
            contextId: contextProductId,
            contextLabel: "문의 대상 상품",
            contextHref: "/shop/products/question-product",
            contextProof: decodeURIComponent(proof!),
          }),
        },
      ),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    const created = await readJson<{ id: string }>(create);
    expect(created.status).toBe(201);

    const answer = await collectionPATCH(
      request(
        `/api/collections/forum-posts/${created.body.id}`,
        {
          cookie: `np-session=${staff.accessToken}`,
          csrfCookie: `np-csrf=${staff.csrfToken}`,
          csrfHeader: staff.csrfToken,
        },
        { method: "PATCH", body: JSON.stringify({ answerBody: officialAnswer }) },
      ),
      { params: Promise.resolve({ slug: "forum-posts", id: created.body.id }) },
    );
    expect(answer.status).toBe(200);

    const db = await getTestDb();
    const [row] = await db
      .select({
        contextType: forumPostsTable.contextType,
        contextId: forumPostsTable.contextId,
        contextProof: forumPostsTable.contextProof,
        answerBody: forumPostsTable.answerBody,
        answeredAt: forumPostsTable.answeredAt,
        answeredByUserId: forumPostsTable.answeredByUserId,
      })
      .from(forumPostsTable)
      .where(eq(forumPostsTable.id, created.body.id));
    expect(row).toMatchObject({
      contextType: "shop-product",
      contextId: contextProductId,
      contextProof: null,
      answerBody: officialAnswer,
      answeredAt: expect.any(Date),
      answeredByUserId: staff.userId,
    });
  });

  it("rejects member writes to operator-only fields before persistence", async () => {
    const { id: boardId } = await createBoard({ key: "free" });
    const { response } = await createPost(boardId, { pinned: true });
    const result = await readJson<{ error: { details: Array<{ field: string }> } }>(response);
    expect(result.status).toBe(400);
    expect(result.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "pinned" })]),
    );
  });

  it("derives pending status and comment locking from the selected board", async () => {
    const { id: boardId } = await createBoard({
      key: "questions",
      moderation: "pending",
      commentsEnabled: false,
    });
    const { response } = await createPost(boardId);
    const result = await readJson<{ status: string; locked: boolean }>(response);
    expect(result.status).toBe(201);
    expect(result.body).toMatchObject({ status: "pending", locked: true });
  });

  it("prevents an author from moving a post between boards", async () => {
    const { id: sourceBoard } = await createBoard({ key: "source" });
    const { id: targetBoard } = await createBoard({ key: "target" });
    const { response, member } = await createPost(sourceBoard);
    const created = await readJson<{ id: string }>(response);
    expect(created.status).toBe(201);

    const update = await collectionPATCH(
      request(
        `/api/collections/forum-posts/${created.body.id}`,
        {
          cookie: `np-mb-session=${member.sessionCookie}`,
          csrfCookie: `np-mb-csrf=${member.csrfCookie}`,
          csrfHeader: member.csrfCookie,
        },
        {
          method: "PATCH",
          body: JSON.stringify({ board: targetBoard }),
        },
      ),
      { params: Promise.resolve({ slug: "forum-posts", id: created.body.id }) },
    );
    expect(update.status).toBe(403);
  });

  it("enforces public, member, and private audiences across read and engagement APIs", async () => {
    const { id: boardId } = await createBoard({ key: "audience" });
    const memberOnly = await createPost(boardId, { audience: "members", title: "회원 글" });
    const memberOnlyResult = await readJson<{ id: string }>(memberOnly.response);
    expect(memberOnlyResult.status).toBe(201);
    const privatePost = await createPost(boardId, { audience: "private", title: "비공개 글" });
    const privateResult = await readJson<{ id: string }>(privatePost.response);
    expect(privateResult.status).toBe(201);
    const reader = await seedActiveMember({
      handle: `reader-${Math.random().toString(36).slice(2)}`,
    });
    const readerSession = {
      cookie: `np-mb-session=${reader.sessionCookie}`,
      csrfCookie: `np-mb-csrf=${reader.csrfCookie}`,
      csrfHeader: reader.csrfCookie,
    };
    const ownerSession = {
      cookie: `np-mb-session=${privatePost.member.sessionCookie}`,
      csrfCookie: `np-mb-csrf=${privatePost.member.csrfCookie}`,
      csrfHeader: privatePost.member.csrfCookie,
    };

    const anonymousList = await collectionGET(
      new NextRequest("http://localhost:3000/api/collections/forum-posts"),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    const anonymousListResult = await readJson<{ docs: Array<{ id: string }> }>(anonymousList);
    expect(anonymousListResult.body.docs).toEqual([]);

    const memberList = await collectionGET(
      request("/api/collections/forum-posts", readerSession, { method: "GET" }),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    const memberListResult = await readJson<{ docs: Array<{ id: string }> }>(memberList);
    expect(memberListResult.body.docs.map((doc) => doc.id)).toEqual([memberOnlyResult.body.id]);

    const ownerWhere = encodeURIComponent(
      JSON.stringify({ memberAuthorId: privatePost.member.memberId }),
    );
    const ownerList = await collectionGET(
      request(`/api/collections/forum-posts?where=${ownerWhere}`, ownerSession, {
        method: "GET",
      }),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    const ownerListResult = await readJson<{ docs: Array<{ id: string }> }>(ownerList);
    expect(ownerListResult.body.docs.map((doc) => doc.id)).toEqual([privateResult.body.id]);

    const anonymousMemberDetail = await collectionDetailGET(
      new NextRequest(
        `http://localhost:3000/api/collections/forum-posts/${memberOnlyResult.body.id}`,
      ),
      {
        params: Promise.resolve({ slug: "forum-posts", id: memberOnlyResult.body.id }),
      },
    );
    expect(anonymousMemberDetail.status).toBe(404);
    const readerMemberDetail = await collectionDetailGET(
      request(`/api/collections/forum-posts/${memberOnlyResult.body.id}`, readerSession, {
        method: "GET",
      }),
      {
        params: Promise.resolve({ slug: "forum-posts", id: memberOnlyResult.body.id }),
      },
    );
    expect(readerMemberDetail.status).toBe(200);

    const readerPrivateDetail = await collectionDetailGET(
      request(`/api/collections/forum-posts/${privateResult.body.id}`, readerSession, {
        method: "GET",
      }),
      { params: Promise.resolve({ slug: "forum-posts", id: privateResult.body.id }) },
    );
    expect(readerPrivateDetail.status).toBe(404);
    const ownerPrivateDetail = await collectionDetailGET(
      request(`/api/collections/forum-posts/${privateResult.body.id}`, ownerSession, {
        method: "GET",
      }),
      { params: Promise.resolve({ slug: "forum-posts", id: privateResult.body.id }) },
    );
    expect(ownerPrivateDetail.status).toBe(200);

    const anonymousComments = await commentsGET(
      new NextRequest(
        `http://localhost:3000/api/collections/forum-posts/${memberOnlyResult.body.id}/comments`,
      ),
      { params: Promise.resolve({ slug: "forum-posts", id: memberOnlyResult.body.id }) },
    );
    expect(anonymousComments.status).toBe(404);
    const memberComments = await commentsGET(
      request(`/api/collections/forum-posts/${memberOnlyResult.body.id}/comments`, readerSession, {
        method: "GET",
      }),
      { params: Promise.resolve({ slug: "forum-posts", id: memberOnlyResult.body.id }) },
    );
    expect(memberComments.status).toBe(200);

    const readerReactions = await reactionsGET(
      request(
        `/api/reactions?targetType=forum-posts&targetId=${privateResult.body.id}`,
        readerSession,
        { method: "GET" },
      ),
    );
    expect(readerReactions.status).toBe(404);
    const ownerReactions = await reactionsGET(
      request(
        `/api/reactions?targetType=forum-posts&targetId=${privateResult.body.id}`,
        ownerSession,
        { method: "GET" },
      ),
    );
    expect(ownerReactions.status).toBe(200);

    const anonymousView = await viewPOST(
      new NextRequest("http://localhost:3000/api/views", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          targetType: "forum-posts",
          targetId: memberOnlyResult.body.id,
        }),
      }),
    );
    expect(anonymousView.status).toBe(404);
  });

  it("requires posts to be narrowed before their board audience", async () => {
    const { id: boardId, staff } = await createBoard({ key: "narrowing" });
    const post = await createPost(boardId);
    const created = await readJson<{ id: string }>(post.response);
    expect(created.status).toBe(201);
    const staffSession = {
      cookie: `np-session=${staff.accessToken}`,
      csrfCookie: `np-csrf=${staff.csrfToken}`,
      csrfHeader: staff.csrfToken,
    };

    const rejected = await collectionPATCH(
      request(`/api/collections/forum-boards/${boardId}`, staffSession, {
        method: "PATCH",
        body: JSON.stringify({ audience: "members" }),
      }),
      { params: Promise.resolve({ slug: "forum-boards", id: boardId }) },
    );
    expect(rejected.status).toBe(400);

    const authorSession = {
      cookie: `np-mb-session=${post.member.sessionCookie}`,
      csrfCookie: `np-mb-csrf=${post.member.csrfCookie}`,
      csrfHeader: post.member.csrfCookie,
    };
    const narrowedPost = await collectionPATCH(
      request(`/api/collections/forum-posts/${created.body.id}`, authorSession, {
        method: "PATCH",
        body: JSON.stringify({ audience: "members" }),
      }),
      { params: Promise.resolve({ slug: "forum-posts", id: created.body.id }) },
    );
    expect(narrowedPost.status).toBe(200);

    const narrowedBoard = await collectionPATCH(
      request(`/api/collections/forum-boards/${boardId}`, staffSession, {
        method: "PATCH",
        body: JSON.stringify({ audience: "members" }),
      }),
      { params: Promise.resolve({ slug: "forum-boards", id: boardId }) },
    );
    expect(narrowedBoard.status).toBe(200);
  });

  it("lets an exact board moderator read and follow a private board", async () => {
    const { id: boardId, staff } = await createBoard({
      key: "private-board",
      audience: "private",
    });
    const moderator = await seedActiveMember({
      handle: `board-mod-${Math.random().toString(36).slice(2)}`,
    });
    const ordinary = await seedActiveMember({
      handle: `ordinary-${Math.random().toString(36).slice(2)}`,
    });
    const { follow, grantMemberRole } = await import("@nexpress/core");
    await grantMemberRole({
      memberId: moderator.memberId,
      role: "category-mod",
      scopeType: "category",
      scopeId: boardId,
      grantedByUserId: staff.userId,
    });
    const moderatorSession = {
      cookie: `np-mb-session=${moderator.sessionCookie}`,
      csrfCookie: `np-mb-csrf=${moderator.csrfCookie}`,
      csrfHeader: moderator.csrfCookie,
    };
    const ordinarySession = {
      cookie: `np-mb-session=${ordinary.sessionCookie}`,
      csrfCookie: `np-mb-csrf=${ordinary.csrfCookie}`,
      csrfHeader: ordinary.csrfCookie,
    };

    const moderatorRead = await collectionDetailGET(
      request(`/api/collections/forum-boards/${boardId}`, moderatorSession, { method: "GET" }),
      { params: Promise.resolve({ slug: "forum-boards", id: boardId }) },
    );
    expect(moderatorRead.status).toBe(200);
    const ordinaryRead = await collectionDetailGET(
      request(`/api/collections/forum-boards/${boardId}`, ordinarySession, { method: "GET" }),
      { params: Promise.resolve({ slug: "forum-boards", id: boardId }) },
    );
    expect(ordinaryRead.status).toBe(404);
    await expect(
      follow({
        followerId: moderator.memberId,
        targetType: "forum-boards",
        targetId: boardId,
      }),
    ).resolves.toMatchObject({ followerId: moderator.memberId, targetId: boardId });
  });

  it("reports malformed persisted audiences through Doctor", async () => {
    const { id: boardId } = await createBoard({ key: "doctor-audience" });
    const post = await createPost(boardId);
    const created = await readJson<{ id: string }>(post.response);
    expect(created.status).toBe(201);
    const db = await getTestDb();
    await db.execute(
      sql`update ${forumPostsTable} set audience = 'friends' where id = ${created.body.id}`,
    );

    const databaseUrl = getTestDatabaseUrl();
    expect(databaseUrl).not.toBeNull();
    const { collectDoctorChecks } =
      await import("../../../packages/app/src/scripts/doctor-core.js");
    const checks = await collectDoctorChecks({
      env: { DATABASE_URL: databaseUrl ?? undefined },
      nodeVersion: process.versions.node,
    });
    expect(checks.find((check) => check.id === "collections.contract")).toEqual(
      expect.objectContaining({
        state: "error",
        detail: expect.stringContaining("audience"),
      }),
    );
  });

  it("lets staff manage posts on draft boards while validating their categories", async () => {
    const { id: boardId, staff } = await createBoard({ key: "staff", status: "draft" });
    const staffSession = {
      cookie: `np-session=${staff.accessToken}`,
      csrfCookie: `np-csrf=${staff.csrfToken}`,
      csrfHeader: staff.csrfToken,
    };
    const invalid = await collectionPOST(
      request("/api/collections/forum-posts", staffSession, {
        method: "POST",
        body: JSON.stringify({
          board: boardId,
          title: "Invalid category",
          body: npCreateEmptyRichTextContent(),
          category: "missing",
          _status: "draft",
        }),
      }),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    expect(invalid.status).toBe(400);

    const valid = await collectionPOST(
      request("/api/collections/forum-posts", staffSession, {
        method: "POST",
        body: JSON.stringify({
          board: boardId,
          title: "Draft-board post",
          body: npCreateEmptyRichTextContent(),
          category: "question",
          _status: "draft",
        }),
      }),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    const result = await readJson<{ boardKey: string }>(valid);
    expect(result.status).toBe(201);
    expect(result.body.boardKey).toBe("staff");
  });

  it("prevents staff and members from creating new posts on a closed board", async () => {
    const { id: boardId, staff } = await createBoard({ key: "closed", writeMode: "closed" });
    const staffResponse = await collectionPOST(
      request(
        "/api/collections/forum-posts",
        {
          cookie: `np-session=${staff.accessToken}`,
          csrfCookie: `np-csrf=${staff.csrfToken}`,
          csrfHeader: staff.csrfToken,
        },
        {
          method: "POST",
          body: JSON.stringify({
            board: boardId,
            title: "Closed",
            body: npCreateEmptyRichTextContent(),
            category: "question",
            _status: "published",
          }),
        },
      ),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    expect(staffResponse.status).toBe(403);

    const { response: memberResponse } = await createPost(boardId);
    expect(memberResponse.status).toBe(403);
  });

  it("reports the board deletion invariant before the database foreign key", async () => {
    const { id: boardId, staff } = await createBoard({ key: "kept" });
    const created = await collectionPOST(
      request(
        "/api/collections/forum-posts",
        {
          cookie: `np-session=${staff.accessToken}`,
          csrfCookie: `np-csrf=${staff.csrfToken}`,
          csrfHeader: staff.csrfToken,
        },
        {
          method: "POST",
          body: JSON.stringify({
            board: boardId,
            title: "Keep board",
            body: npCreateEmptyRichTextContent(),
            category: "question",
            _status: "published",
          }),
        },
      ),
      { params: Promise.resolve({ slug: "forum-posts" }) },
    );
    expect(created.status).toBe(201);

    const removed = await collectionDELETE(
      request(
        `/api/collections/forum-boards/${boardId}`,
        {
          cookie: `np-session=${staff.accessToken}`,
          csrfCookie: `np-csrf=${staff.csrfToken}`,
          csrfHeader: staff.csrfToken,
        },
        { method: "DELETE" },
      ),
      { params: Promise.resolve({ slug: "forum-boards", id: boardId }) },
    );
    const result = await readJson<{ error: { message: string } }>(removed);
    expect(result.status).toBe(400);
    expect(result.body.error.message).toMatch(/still has posts/u);
  });

  it("keeps full-text discovery inside the selected board and category", async () => {
    const { id: sourceBoard } = await createBoard({ key: "search-source" });
    const { id: otherBoard } = await createBoard({ key: "search-other" });
    const source = await createPost(sourceBoard, { title: "한글 검색 가이드" });
    const uncategorized = await createPost(sourceBoard, {
      title: "한글 검색 가이드",
      category: null,
    });
    const other = await createPost(otherBoard, { title: "한글 검색 가이드" });
    expect(source.response.status).toBe(201);
    expect(uncategorized.response.status).toBe(201);
    expect(other.response.status).toBe(201);

    const { findDocuments } = await import("@nexpress/core");
    const found = await findDocuments<ForumPostsDocument>("forum-posts", {
      search: "검색 가이드",
      where: {
        board: sourceBoard,
        category: "question",
        status: "published",
        pinned: false,
      },
      page: 1,
      limit: 20,
    });
    const created = await readJson<{ id: string }>(source.response);

    expect(found.totalDocs).toBe(1);
    expect(found.docs.map((post) => post.id)).toEqual([created.body.id]);
  });

  it("deduplicates daily views and aggregates document comments and reactions without orphans", async () => {
    const { id: boardId } = await createBoard({ key: "engagement" });
    const { response, member: author } = await createPost(boardId, {
      title: "참여 계약",
    });
    const created = await readJson<{ id: string }>(response);
    expect(created.status).toBe(201);
    const reactor = await seedActiveMember({
      handle: `reactor-${Math.random().toString(36).slice(2)}`,
    });
    const {
      addReaction,
      createComment,
      npContentViews,
      npListContentEngagement,
      npRecordContentView,
    } = await import("@nexpress/core");

    await createComment({
      targetType: "forum-posts",
      targetId: created.body.id,
      memberId: reactor.memberId,
      bodyMd: "집계되는 댓글",
    });
    await addReaction({
      targetType: "forum-posts",
      targetId: created.body.id,
      memberId: reactor.memberId,
      kind: "like",
    });

    const viewerHash = "a".repeat(64);
    expect(
      await npRecordContentView(
        { targetType: "forum-posts", targetId: created.body.id, viewerHash },
        { now: new Date("2026-07-20T01:00:00.000Z") },
      ),
    ).toEqual({ counted: true, viewCount: 1 });
    expect(
      await npRecordContentView(
        { targetType: "forum-posts", targetId: created.body.id, viewerHash },
        { now: new Date("2026-07-20T23:59:59.000Z") },
      ),
    ).toEqual({ counted: false, viewCount: 1 });
    expect(
      await npRecordContentView(
        { targetType: "forum-posts", targetId: created.body.id, viewerHash },
        { now: new Date("2026-07-21T00:00:00.000Z") },
      ),
    ).toEqual({ counted: true, viewCount: 2 });

    await expect(npListContentEngagement("forum-posts", [created.body.id])).resolves.toEqual([
      {
        targetType: "forum-posts",
        targetId: created.body.id,
        viewCount: 2,
        commentCount: 1,
        reactionCount: 1,
        reactions: { like: 1 },
      },
    ]);
    const db = await getTestDb();
    const persistedViews = await db.select().from(npContentViews);
    expect(persistedViews).toHaveLength(2);
    expect(persistedViews.every((row) => row.viewerHash !== viewerHash)).toBe(true);
    expect(new Set(persistedViews.map((row) => row.viewerHash))).toHaveProperty("size", 2);

    const removed = await collectionDELETE(
      request(
        `/api/collections/forum-posts/${created.body.id}`,
        {
          cookie: `np-mb-session=${author.sessionCookie}`,
          csrfCookie: `np-mb-csrf=${author.csrfCookie}`,
          csrfHeader: author.csrfCookie,
        },
        { method: "DELETE" },
      ),
      { params: Promise.resolve({ slug: "forum-posts", id: created.body.id }) },
    );
    expect(removed.status).toBe(204);
    expect(await db.select().from(npContentViews)).toHaveLength(0);
  });

  it("keeps the anonymous visitor id HttpOnly and returns a stable daily view receipt", async () => {
    const { id: boardId } = await createBoard({ key: "view-api" });
    const { response } = await createPost(boardId, { title: "조회 API" });
    const created = await readJson<{ id: string }>(response);
    expect(created.status).toBe(201);
    const body = JSON.stringify({ targetType: "forum-posts", targetId: created.body.id });

    const first = await viewPOST(
      new NextRequest("http://localhost:3000/api/views", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      }),
    );
    const firstResult = await readJson<{ counted: boolean; viewCount: number }>(first);
    expect(firstResult).toEqual({ status: 200, body: { counted: true, viewCount: 1 } });
    const setCookie = first.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/^np-visitor=[^;]+;/u);
    expect(setCookie).toContain("HttpOnly");
    const visitorCookie = setCookie.split(";", 1)[0];

    const second = await viewPOST(
      new NextRequest("http://localhost:3000/api/views", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: visitorCookie ?? "" },
        body,
      }),
    );
    await expect(readJson<{ counted: boolean; viewCount: number }>(second)).resolves.toEqual({
      status: 200,
      body: { counted: false, viewCount: 1 },
    });
    expect(second.headers.get("set-cookie")).toBeNull();
  });
});
