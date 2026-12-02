import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import type { NpReportWireRow } from "@nexpress/core/community-contract";
import { createReceipt, readReceipt } from "./community-operations/receipts.js";
import { dismissPilotReport } from "./community-operations/report-dismissal.js";
import { checkPilotQueue } from "./community-operations/queue-follow-up.js";
import { followUpPilotQuestion } from "./community-operations/question-follow-up.js";
import { adoptPilotBoards, pilotBuildBoardIds } from "./community-operations/pilot-boards.js";
import {
  parsePilotDailyReport,
  readPilotDailyReport,
} from "./community-operations/daily-report.js";

const path = "/api/admin/ops/community-daily-report";
const origin = "http://127.0.0.1:3200";
const report = {
  schemaVersion: "np.community-daily-ops.v1",
  siteId: "default",
  asOf: "2026-11-27T00:15:00.000Z",
  cards: [
    {
      id: "questions",
      title: "Questions",
      description: "Among the 50 newest questions.",
      state: "partial",
      count: 0,
      items: [],
      link: { href: "/boards/questions", label: "Questions board" },
    },
    {
      id: "jobs",
      title: "Jobs",
      description: "Background jobs are disabled.",
      state: "unavailable",
      count: null,
    },
  ],
};

test("concurrent plan reservations publish one complete private receipt", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "np-pilot-plan-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "plan.json");
  const plans = [{ requester: "first" }, { requester: "second" }];
  const writes = await Promise.allSettled(plans.map((plan) => createReceipt(path, plan)));
  assert.equal(writes.filter((write) => write.status === "fulfilled").length, 1);
  const loser = writes.find((write) => write.status === "rejected");
  assert.equal(loser?.reason.code, "EEXIST");
  assert.deepEqual(
    await readReceipt(path),
    plans[writes.findIndex((write) => write.status === "fulfilled")],
  );
  assert.equal((await stat(path)).mode & 0o777, 0o600);
  assert.deepEqual(await readdir(dir), ["plan.json"]);
});

const siteJobQueues = ["content.afterSave", "content.afterDelete"];
const queueHref = "/admin/jobs?name=content.afterSave";
function queueReport(
  asOf: string,
  state: "complete" | "partial" | "unavailable",
  count: number | null,
  items?: { href: string; label: string; count?: number }[],
) {
  return parsePilotDailyReport(
    {
      ...report,
      asOf,
      cards: [
        report.cards[0],
        { id: "jobs", title: "Jobs", description: "Delayed jobs", state, count, items },
      ],
    },
    report.siteId,
    origin,
  );
}

async function queueFixture(t: TestContext, dailyReport?: ReturnType<typeof queueReport>) {
  const receipts = await mkdtemp(join(tmpdir(), "np-queue-check-"));
  t.after(() => rm(receipts, { recursive: true, force: true }));
  const deployment = { origin, siteId: report.siteId, buildId: "pilot" };
  const handoff = {
    ...deployment,
    schemaVersion: "np.community-operations-pilot.v1",
    scope: "isolated-community-pilot",
    dailyReport,
  };
  return { ...deployment, receipts, handoff, href: queueHref, siteJobQueues };
}

test("a legacy handoff queue is cleared only by a complete same-site observation", async (t) => {
  const baseline = queueReport(report.asOf, "complete", 3, [
    { href: queueHref, label: "content.afterSave (3)" },
  ]);
  const args = await queueFixture(t, baseline);
  const time = "2026-11-27T01:45:00.000Z";
  const check = (data: Awaited<ReturnType<typeof readPilotDailyReport>>) =>
    checkPilotQueue({ ...args, readReport: () => Promise.resolve(data) });
  const partial = await check(queueReport(time, "partial", 0, []));
  assert.deepEqual(partial.result.before, { asOf: report.asOf, count: 3, coverage: "complete" });
  assert.deepEqual(partial.result.after, { asOf: time, count: 0, coverage: "partial" });
  assert.equal(partial.result.state, "unconfirmed");
  assert.equal(partial.result.change, null);
  const other = { href: "/admin/jobs?name=content.afterDelete", label: "Removed posts", count: 4 };
  const [clear, unknown] = await Promise.all([
    check(queueReport(time, "complete", 4, [other])),
    check({ state: "unavailable", path, httpStatus: 403 }),
  ]);
  assert.deepEqual(clear.result.after, { asOf: time, count: 0, coverage: "complete" });
  assert.equal(clear.result.state, "cleared");
  assert.equal(clear.result.change, -3);
  assert.equal(unknown.result.state, "unconfirmed");
  assert.deepEqual(unknown.result.after, { asOf: null, count: null, coverage: "unavailable" });
  for (const entry of [partial, clear, unknown])
    assert.deepEqual(await readReceipt(entry.path), entry.result);
  await assert.rejects(check({ ...queueReport(time, "complete", 0, []), siteId: "other" }));
  await assert.rejects(check(queueReport(time, "complete", 8, [other])), /account for/);
  await assert.rejects(check(queueReport("2026-11-26T00:00:00Z", "complete", 0, [])), /predates/);
});

test("a queue first observed after handoff keeps its partial baseline across concurrent checks", async (t) => {
  const args = await queueFixture(t);
  const empty = () => Promise.resolve(queueReport(report.asOf, "complete", 0, []));
  await assert.rejects(checkPilotQueue({ ...args, readReport: empty }), /Select a delayed queue/);
  await assert.rejects(
    checkPilotQueue({ ...args, href: queueHref + "&siteId=other", readReport: empty }),
    /Select a queue link/,
  );
  assert.deepEqual(await readdir(args.receipts), []);
  const current = queueReport(report.asOf, "partial", 2, [
    { href: queueHref, label: "Delayed", count: 2 },
  ]);
  const select = () => checkPilotQueue({ ...args, readReport: () => Promise.resolve(current) });
  const [a, b] = await Promise.all([select(), select()]);
  assert.notEqual(a.path, b.path);
  assert.deepEqual(a.result.before, b.result.before);
  assert.equal(a.result.state, "delayed");
  assert.equal(a.result.change, null);
  const later = await checkPilotQueue({
    ...args,
    readReport: () => Promise.resolve(queueReport("2026-11-28T00:00:00Z", "complete", 0, [])),
  });
  assert.equal(later.result.state, "cleared");
  assert.equal(later.result.change, null);
  assert.deepEqual(later.result.before, a.result.before);
});

void test("queue checks retain the latest saved delay through incomplete reads and later closes", async (t) => {
  const delay = (asOf: string, count: number) =>
    queueReport(asOf, "complete", count, [{ href: queueHref, label: "Delayed jobs", count }]);
  const args = await queueFixture(t, delay(report.asOf, 1));
  const saved = delay("2026-11-27T01:00:00.000Z", 3);
  async function close(dailyReport: ReturnType<typeof queueReport>, buildId = args.buildId) {
    const name = `shift-close-${Date.parse(dailyReport.asOf)}.json`;
    await writeFile(
      join(args.receipts, name),
      JSON.stringify({
        schemaVersion: "np.community-shift-close.v1",
        siteId: args.siteId,
        origin,
        buildId,
        dailyReport,
      }),
    );
  }
  let current: Awaited<ReturnType<typeof readPilotDailyReport>> = { state: "unavailable", path };
  const check = () => checkPilotQueue({ ...args, readReport: () => Promise.resolve(current) });
  await close(saved, "other-build");
  await assert.rejects(check(), /invalid or mismatched receipt/);
  assert.equal((await readdir(args.receipts)).length, 1);

  await close(saved);
  const missing = await check();
  assert.deepEqual(missing.result.before, { asOf: saved.asOf, count: 3, coverage: "complete" });
  assert.equal(missing.result.state, "unconfirmed");
  assert.equal(missing.result.after.asOf, null);
  assert.equal(missing.result.change, null);
  const next = "2026-11-27T02:00:00.000Z";
  await close(delay(next, 7));
  current = queueReport(saved.asOf, "complete", 0, []);
  await assert.rejects(check(), /predates/);
  current = queueReport(next, "partial", 0, []);
  const partial = await check();
  assert.equal(partial.result.state, "unconfirmed");
  assert.equal(partial.result.change, null);
  assert.deepEqual(partial.result.before, missing.result.before);
  assert.deepEqual(await readReceipt(missing.path), missing.result);
});

test("handoff preserves partial zero, unavailable counts and the staff-visible selection", async () => {
  const result = await readPilotDailyReport("default", origin, (requested) => {
    assert.equal(requested, path);
    return Promise.resolve(Response.json(report));
  });
  assert.deepEqual(result, { state: "available", path, ...report });
});

test("an unreadable report leaves a retry path without evidence from another site or an error body", async () => {
  const read = (response: Response) =>
    readPilotDailyReport("default", origin, () => Promise.resolve(response));
  const unavailable = { state: "unavailable", path };
  assert.deepEqual(await read(new Response(null, { status: 403 })), {
    ...unavailable,
    httpStatus: 403,
  });
  assert.deepEqual(await read(Response.json({ ...report, siteId: "other" })), unavailable);
  const questions = {
    ...report.cards[0],
    link: { href: "//other.test/questions", label: "Other" },
  };
  assert.deepEqual(
    await read(Response.json({ ...report, cards: [questions, report.cards[1]] })),
    unavailable,
  );
});

test("adopts the built board identities in pilot order and reports conflicting or missing boards", () => {
  const documents = [
    { key: "general", id: "general-id", writeMode: "members" },
    { key: "notice", id: "notice-id", writeMode: "staff" },
    { key: "questions", id: "questions-id", writeMode: "members" },
  ].map((doc) => ({
    ...doc,
    siteId: "default",
    slug: doc.key,
    status: "published",
    visibility: "public",
    audience: "public",
    moderation: "published",
    commentsEnabled: doc.key === "questions",
    skin: "classic",
  }));
  const seed = documents.map(({ key, id }) => ({
    collection: "forum-boards",
    data: { key },
    documentId: id,
  }));
  const ids = pilotBuildBoardIds(seed);
  assert.deepEqual(adoptPilotBoards("default", documents, ids), [
    { key: "notice", id: "notice-id" },
    { key: "questions", id: "questions-id" },
    { key: "general", id: "general-id" },
  ]);
  assert.throws(() => pilotBuildBoardIds([...seed, seed[0]]), /exactly one.*general/);
  const incompatible = [
    { ...documents[1], writeMode: "members" },
    {
      ...documents[2],
      siteId: "other",
      id: "replacement",
      commentsEnabled: false,
      audience: "members",
    },
  ];
  assert.throws(
    () => adoptPilotBoards("default", incompatible, ids),
    (error: Error) => {
      for (const field of [
        "notice.writeMode",
        "questions.siteId",
        "questions.id",
        "questions.commentsEnabled",
        "questions.audience",
        "general: missing",
      ]) {
        assert.ok(error.message.includes(field), field);
      }
      return true;
    },
  );
});

test("only the handed-off question can reserve a reply, even across an ambiguous submission and retry", async (t) => {
  const receipts = await mkdtemp(join(tmpdir(), "np-pilot-reply-"));
  t.after(() => rm(receipts, { recursive: true, force: true }));
  const siteId = "default",
    buildId = "build",
    questionId = "00000000-0000-4000-8000-000000000042";
  const href = `/boards/questions/${questionId}`;
  function observation(state: string, link = href) {
    return parsePilotDailyReport(
      {
        ...report,
        cards: [
          { ...report.cards[0], state, count: 1, items: [{ href: link, label: "Question" }] },
          report.cards[1],
        ],
      },
      siteId,
      origin,
    );
  }
  const handoff = {
    schemaVersion: "np.community-operations-pilot.v1",
    scope: "isolated-community-pilot",
    siteId,
    origin,
    buildId,
    unansweredQuestionId: questionId,
    dailyReport: observation("complete"),
  };
  let live = observation("partial"),
    posts = 0;
  const input = {
    receipts,
    siteId,
    origin,
    buildId,
    recordedQuestionId: questionId,
    handoff,
    readReport: async () => live,
    openThread: async (link: string) => {
      assert.equal(link, href);
      return new Response();
    },
    publicComments: async () => ({
      comments: [],
      totalDocs: 0,
      limit: 20,
      offset: 0,
      hasNextPage: false,
      hasPrevPage: false,
    }),
    loginForReply: async () => ({
      memberId: "fixture-member",
      post: async () => {
        posts++;
        throw new Error("Response lost");
      },
    }),
  };
  await assert.rejects(followUpPilotQuestion(input), /must be complete/);
  live = observation("complete", "/boards/questions/other");
  await assert.rejects(followUpPilotQuestion(input), /only unanswered item/);
  assert.equal(posts, 0);
  live = observation("complete");
  const results = await Promise.allSettled([
    followUpPilotQuestion(input),
    followUpPilotQuestion(input),
  ]);
  const errors = results.map((result) => {
    assert.ok(result.status === "rejected");
    return String(result.reason);
  });
  assert.ok(errors.some((message) => message.includes("Response lost")));
  assert.ok(errors.some((message) => message.includes("already reserved")));
  await assert.rejects(followUpPilotQuestion(input), /already reserved/);
  assert.equal(posts, 1);
  assert.equal(
    JSON.parse(await readFile(join(receipts, "question-follow-up.json"), "utf8")).state,
    "pending",
  );
});

async function verifySelectedReply(t: TestContext, coverage: "complete" | "partial") {
  const receipts = await mkdtemp(join(tmpdir(), "np-pilot-selection-"));
  t.after(() => rm(receipts, { recursive: true, force: true }));
  const primary = "00000000-0000-4000-8000-000000000001";
  const selected = "00000000-0000-4000-8000-000000000002";
  const href = (id: string) => `/boards/questions/${id}`;
  function observe(ids: string[], state = coverage) {
    return parsePilotDailyReport(
      {
        ...report,
        cards: [
          {
            ...report.cards[0],
            state,
            count: ids.length,
            items: ids.map((id) => ({ href: href(id), label: id })),
          },
          report.cards[1],
        ],
      },
      "default",
      origin,
    );
  }
  const bodyMd = "First step.\n\nSecond step.";
  const handoff = {
    schemaVersion: "np.community-operations-pilot.v1",
    scope: "isolated-community-pilot",
    siteId: "default",
    origin,
    buildId: "build",
    unansweredQuestionId: primary,
    dailyReport: observe([primary], "complete"),
  };
  const reply = {
    id: "reply",
    targetType: "forum-posts",
    targetId: selected,
    parentId: null,
    memberId: "member-id",
    bodyMd,
    bodyHtml: "<p>First step.</p><p>Second step.</p>",
    status: "visible" as const,
    hiddenByUserId: null,
    hiddenByMemberId: null,
    hiddenReason: null,
    editedAt: null,
    siteId: "default",
    createdAt: report.asOf,
    author: { handle: "member-one", displayName: "Pilot member", avatarUrl: null },
    reactions: { counts: {}, mine: [] },
  };
  const other = {
    ...reply,
    id: "another-reply",
    memberId: "another-member",
    author: { ...reply.author, handle: "member-two" },
  };
  function publicThread(comments: (typeof reply)[]) {
    return (id: string, offset: number) => {
      assert.equal(id, selected);
      return Promise.resolve({
        comments: comments.slice(offset, offset + 1),
        totalDocs: comments.length,
        limit: 1,
        offset,
        hasNextPage: offset + 1 < comments.length,
        hasPrevPage: offset > 0,
      });
    };
  }
  let ids = [primary];
  const visible: (typeof reply)[] = [];
  let posts = 0;
  const input = {
    receipts,
    siteId: "default",
    origin,
    buildId: "build",
    recordedQuestionId: primary,
    handoff,
    selection: { questionId: selected, bodyMd },
    readReport: async () => observe(ids),
    openThread: async (link: string) => {
      assert.equal(link, href(selected));
      return new Response();
    },
    publicComments: publicThread(visible),
    loginForReply: async (handle: string, id: string) => {
      assert.equal(handle, reply.author.handle);
      assert.equal(id, selected);
      return {
        memberId: reply.memberId,
        post: async (body: string) => {
          assert.equal(body, bodyMd);
          posts++;
          visible.push(reply);
          ids = ["unrelated", "new-question"];
          return reply.id;
        },
      };
    },
  };
  await assert.rejects(
    followUpPilotQuestion({
      ...input,
      handoff: { ...handoff, dailyReport: observe([primary, selected], "complete") },
      selection: undefined,
    }),
    /only unanswered/,
  );
  await assert.rejects(followUpPilotQuestion(input), /not listed/);
  assert.deepEqual(await readdir(receipts), []);
  ids = [primary, selected];
  await assert.rejects(
    followUpPilotQuestion({
      ...input,
      readReport: async () => parsePilotDailyReport(report, "default", origin),
    }),
    /not listed/,
  );
  assert.equal(posts, 0);
  const receipt = `question-follow-up-${selected}.json`;
  if (coverage === "complete") {
    await assert.rejects(
      followUpPilotQuestion({
        ...input,
        publicComments: (id, offset) =>
          posts
            ? Promise.reject(new Error("Connection interrupted"))
            : input.publicComments(id, offset),
      }),
      /Connection interrupted/,
    );
    await assert.rejects(
      followUpPilotQuestion({
        ...input,
        publicComments: publicThread([{ ...reply, id: other.id }]),
      }),
      /could not find the recorded reply/i,
    );
    visible.push(other);
    await assert.rejects(
      followUpPilotQuestion({ ...input, readReport: async () => observe([selected]) }),
      /still listed as unanswered/,
    );
  } else {
    // A retry can finish while the original HTTP response is still in flight.
    let recoveredReceipt: string | undefined;
    const sender = await followUpPilotQuestion({
      ...input,
      loginForReply: async (handle, id) => {
        const session = await input.loginForReply(handle, id);
        return {
          ...session,
          post: async (body) => {
            const replyId = await session.post(body);
            assert.deepEqual(await readdir(receipts), [receipt]);
            await assert.rejects(
              followUpPilotQuestion({ ...input, publicComments: publicThread([reply, other]) }),
              /exactly one public reply/,
            );
            await followUpPilotQuestion(input);
            recoveredReceipt = await readFile(join(receipts, receipt), "utf8");
            ids = [];
            return replyId;
          },
        };
      },
    });
    assert.equal(sender.after.count, 2);
    assert.equal(await readFile(join(receipts, receipt), "utf8"), recoveredReceipt);
  }
  const result = await followUpPilotQuestion(input);
  assert.deepEqual(
    [result.questionId, result.replyId, result.before.count, result.after.count],
    [selected, reply.id, 2, 2],
  );
  assert.equal(result.before.state, coverage);
  assert.equal(result.after.state, coverage);
  assert.deepEqual(await readdir(receipts), [receipt]);
  const replay = (comments: (typeof reply)[]) =>
    followUpPilotQuestion({
      ...input,
      publicComments: publicThread(comments),
      loginForReply: () => assert.fail("Replay must not start a member write session"),
      readReport: () =>
        Promise.resolve(observe([], coverage === "complete" ? "partial" : "complete")),
      handoff: { ...handoff, dailyReport: { state: "unavailable", path, httpStatus: 503 } },
    });
  const saved = await readFile(join(receipts, receipt), "utf8");
  assert.deepEqual(await replay([reply, other]), result);
  assert.deepEqual(await replay([other, reply]), result);
  await assert.rejects(replay([other, { ...reply, bodyMd: "edited" }]), /does not match/);
  await assert.rejects(replay([{ ...other, id: reply.id }]), /does not match/);
  await assert.rejects(replay([{ ...reply, id: other.id }]), /could not find the recorded reply/i);
  await assert.rejects(replay([]), /could not find the recorded reply/i);
  assert.equal(await readFile(join(receipts, receipt), "utf8"), saved);
  await assert.rejects(
    followUpPilotQuestion({
      ...input,
      handoff: { ...handoff, dailyReport: { ...handoff.dailyReport, siteId: "other" } },
    }),
    assert.AssertionError,
  );
  await assert.rejects(
    followUpPilotQuestion({
      ...input,
      selection: { questionId: selected, bodyMd: "different" },
    }),
    /differs from the reservation/,
  );
  if (coverage === "complete") {
    // Older verified receipts stored counts without coverage.
    const legacy = JSON.parse(await readFile(join(receipts, receipt), "utf8"));
    delete legacy.before.state;
    delete legacy.after.state;
    legacy.after.count = 1;
    await writeFile(join(receipts, receipt), JSON.stringify(legacy));
    assert.deepEqual((await replay([reply])).after, { ...result.after, count: 1 });
  }
  assert.equal(posts, 1);
}

test("a selected reply verifies and replays when other questions change and the complete count stays at two", (t) =>
  verifySelectedReply(t, "complete"));

test("an explicit reply in a moving sample verifies the thread and replays the observed counts", (t) =>
  verifySelectedReply(t, "partial"));

test("only a currently listed report can be dismissed, and a lost response is recovered from the staff queue", async (t) => {
  const receipts = await mkdtemp(join(tmpdir(), "np-pilot-dismiss-"));
  t.after(() => rm(receipts, { recursive: true, force: true }));
  const siteId = "default";
  const buildId = "build";
  const reportId = "00000000-0000-4000-8000-000000000021";
  const staffUserId = "staff-requester";
  const otherId = "00000000-0000-4000-8000-000000000022";
  const handoff = {
    schemaVersion: "np.community-operations-pilot.v1",
    scope: "isolated-community-pilot",
    siteId,
    origin,
    buildId,
  };
  let listed = [otherId];
  let row: NpReportWireRow = {
    siteId,
    id: reportId,
    reporterId: "private-reporter",
    targetType: "forum-posts",
    targetId: "post",
    reason: "Private report text",
    createdAt: "2026-11-25T00:00:00.000Z",
    resolvedAt: null,
    resolvedByMemberId: null,
    resolvedByUserId: null,
    resolution: null,
  };
  let posts = 0;
  const input = {
    receipts,
    siteId,
    origin,
    buildId,
    reportId,
    staffUserId,
    handoff,
    readReport: async () =>
      parsePilotDailyReport(
        {
          ...report,
          cards: [
            ...report.cards,
            {
              id: "reports",
              title: "Older unresolved reports",
              description: "",
              state: "complete",
              count: listed.length,
              items: listed.map((id) => ({
                href: `/admin/community/reports?reportId=${id}`,
                label: "Content report",
              })),
            },
          ],
        },
        siteId,
        origin,
      ),
    readRow: async () => row,
    dismiss: async () => {
      posts++;
      row = {
        ...row,
        resolvedByUserId: staffUserId,
        resolvedAt: report.asOf,
        resolution: "dismiss",
      };
      throw new Error("Response lost");
    },
  };
  await assert.rejects(dismissPilotReport(input), /current reports card/);
  listed = [otherId, reportId];
  await assert.rejects(
    dismissPilotReport({ ...input, readReport: async () => ({ state: "unavailable", path }) }),
    /unavailable/,
  );
  assert.equal(posts, 0);
  assert.deepEqual(await readdir(receipts), []);
  await assert.rejects(dismissPilotReport(input), /Response lost/);
  await assert.rejects(dismissPilotReport(input), /still listed/);
  listed = [otherId];
  await assert.rejects(
    dismissPilotReport({
      ...input,
      readRow: async () => ({ ...row, resolvedByUserId: "other-staff" }),
    }),
    /selected staff user/,
  );
  const verified = await dismissPilotReport(input);
  assert.deepEqual(verified, {
    siteId,
    origin,
    buildId,
    reportId,
    targetType: row.targetType,
    targetId: row.targetId,
    action: "dismiss",
    state: "verified",
    resolvedByUserId: staffUserId,
    resolvedAt: report.asOf,
  });
  const pathToReceipt = join(receipts, `report-dismissal-${reportId}.json`);
  const saved = await readFile(pathToReceipt, "utf8");
  assert.deepEqual(JSON.parse(saved), verified);
  assert.deepEqual(await dismissPilotReport(input), verified);
  assert.equal(await readFile(pathToReceipt, "utf8"), saved);
  assert.equal(posts, 1);
});
