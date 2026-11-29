import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { NpCommentListWire } from "@nexpress/core/community-contract";
import { parsePilotDailyReport, type readPilotDailyReport } from "./daily-report.js";

const member = "member-one";
const reply =
  "테스트 전용 데이터베이스를 준비하고 프로젝트의 DATABASE_URL이 그곳을 가리키는지 확인한 뒤 pnpm db:migrate를 실행하세요.";

type Report = Awaited<ReturnType<typeof readPilotDailyReport>>;

function receiptObject(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value && typeof value === "object" && !Array.isArray(value), "Invalid pilot receipt.");
}

function questions(report: Report) {
  assert.ok(report.state === "available", "The daily report is unavailable.");
  const card = report.cards.find(({ id }) => id === "questions");
  assert.ok(card?.state === "complete" && card.items, "The questions card must be complete.");
  return { count: card.count, items: card.items, asOf: report.asOf };
}

function singleQuestion(report: Report, href: string) {
  const card = questions(report);
  assert.ok(
    card.count === 1 && card.items.length === 1 && card.items[0].href === href,
    "Expected the pilot question as the only unanswered item.",
  );
  return card;
}

export async function followUpPilotQuestion(input: {
  receipts: string;
  siteId: string;
  origin: string;
  buildId: string;
  questionId: string;
  handoff: Record<string, unknown>;
  readReport: () => Promise<Report>;
  openThread: (href: string) => Promise<Response>;
  publicComments: () => Promise<NpCommentListWire>;
  loginForReply: (
    handle: string,
  ) => Promise<{ memberId: string; post: (body: string) => Promise<string> }>;
}) {
  const { handoff, siteId, origin, buildId, questionId } = input;
  assert.equal(handoff.schemaVersion, "np.community-operations-pilot.v1");
  assert.equal(handoff.scope, "isolated-community-pilot");
  assert.deepEqual(
    [handoff.siteId, handoff.origin, handoff.buildId, handoff.unansweredQuestionId],
    [siteId, origin, buildId, questionId],
  );
  const snapshot = handoff.dailyReport;
  receiptObject(snapshot);
  assert.equal(snapshot.state, "available", "The handoff has no available daily report.");
  const original = parsePilotDailyReport(snapshot, siteId, origin);
  const item = singleQuestion(original, `/boards/questions/${questionId}`).items[0];
  const thread = await input.openThread(item.href);
  assert.equal(thread.status, 200, "The report link must open the public question.");
  await thread.body?.cancel();

  const resultPath = join(input.receipts, "question-follow-up.json");
  const identity = { siteId, origin, buildId, questionId, href: item.href };
  const replies = await input.publicComments();
  let beforeAsOf: string;
  let memberId: string;
  let postedId: string | undefined;
  let previouslyVerified = false;
  if (replies.totalDocs === 0) {
    beforeAsOf = singleQuestion(await input.readReport(), item.href).asOf;
    const session = await input.loginForReply(member);
    memberId = session.memberId;
    // The ordinary member endpoint has no idempotency key. Reserve before sending,
    // including when a response could be lost after its database commit.
    try {
      await writeFile(
        resultPath,
        JSON.stringify({
          state: "pending",
          ...identity,
          memberId,
          before: { count: 1, asOf: beforeAsOf },
        }) + "\n",
        {
          flag: "wx",
          mode: 0o600,
        },
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      throw new Error(
        "A reply was already reserved. Check the public thread and rerun verification once the reply is visible.",
        { cause: error },
      );
    }
    postedId = await session.post(reply);
  } else {
    const reservation = await readFile(resultPath, "utf8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT")
        throw new Error("The question already has a reply outside this follow-up.", {
          cause: error,
        });
      throw error;
    });
    const prior: unknown = JSON.parse(reservation);
    receiptObject(prior);
    assert.ok(
      prior.state === "pending" || prior.state === "verified",
      "Missing the original reply reservation.",
    );
    for (const [field, expected] of Object.entries(identity)) assert.equal(prior[field], expected);
    assert.ok(typeof prior.memberId === "string" && prior.memberId);
    memberId = prior.memberId;
    receiptObject(prior.before);
    assert.equal(prior.before.count, 1);
    assert.ok(
      typeof prior.before.asOf === "string" && Number.isFinite(Date.parse(prior.before.asOf)),
    );
    beforeAsOf = prior.before.asOf;
    if (prior.state === "verified") {
      assert.equal(
        prior.replyId,
        replies.comments[0]?.id,
        "The previously verified reply has changed.",
      );
      previouslyVerified = true;
    }
  }
  const visible = postedId === undefined ? replies : await input.publicComments();
  const [comment] = visible.comments;
  assert.ok(
    visible.totalDocs === 1 && visible.comments.length === 1 && comment,
    "Expected exactly one public reply.",
  );
  assert.ok(
    comment.status === "visible" &&
      comment.siteId === siteId &&
      comment.targetType === "forum-posts" &&
      comment.targetId === questionId &&
      comment.parentId === null &&
      comment.memberId === memberId &&
      comment.author?.handle === member &&
      comment.bodyMd === reply,
    "The public reply does not match the pilot member and answer.",
  );
  if (postedId !== undefined) assert.equal(comment.id, postedId);
  const card = questions(await input.readReport());
  assert.ok(
    card.count === 0 && card.items.length === 0,
    "The live report still contains unanswered questions.",
  );
  assert.ok(
    Date.parse(card.asOf) >= Date.parse(beforeAsOf),
    "The report predates the reply reservation.",
  );
  const result = {
    state: "verified",
    ...identity,
    replyId: comment.id,
    member,
    memberId,
    before: { count: 1, asOf: beforeAsOf },
    after: { count: card.count, asOf: card.asOf },
  };
  if (previouslyVerified) return result;
  const temporary = `${resultPath}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(result, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    await rename(temporary, resultPath);
  } finally {
    await rm(temporary, { force: true });
  }
  return result;
}
