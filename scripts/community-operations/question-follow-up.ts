import assert from "node:assert/strict";
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { NpCommentListWire } from "@nexpress/core/community-contract";
import { parsePilotDailyReport, type readPilotDailyReport } from "./daily-report.js";
import {
  assertSameDeployment,
  readReceipt,
  receiptId,
  receiptObject,
  receiptTimestamp,
  replaceReceipt,
} from "./receipts.js";

const member = "member-one";
const sampleReply =
  "테스트 전용 데이터베이스를 준비하고 프로젝트의 DATABASE_URL이 그곳을 가리키는지 확인한 뒤 pnpm db:migrate를 실행하세요.";

type Report = Awaited<ReturnType<typeof readPilotDailyReport>>;

export function questionFollowUpName(questionId: string, recordedQuestionId: unknown) {
  return questionId === recordedQuestionId
    ? "question-follow-up.json"
    : `question-follow-up-${encodeURIComponent(questionId)}.json`;
}

export function questionFollowUpRow(
  name: string,
  data: Record<string, unknown>,
  handoff: Record<string, unknown>,
) {
  assertSameDeployment(data, handoff);
  assert.ok(data.state === "pending" || data.state === "verified");
  const verified = data.state === "verified";
  const question = receiptId(data.questionId);
  const href = `/boards/questions/${question}`;
  assert.equal(data.href, href);
  assert.equal(name, questionFollowUpName(question, handoff.unansweredQuestionId));
  assert.ok(typeof data.memberId === "string" && data.memberId);
  const observation = verified ? data.after : data.before;
  receiptObject(observation);
  if (verified) assert.ok(typeof data.replyId === "string" && data.replyId);
  const detail = verified ? "reply verified" : "reply pending verification";
  const observedAt = receiptTimestamp(observation.asOf);
  return {
    card: "questions" as const,
    href,
    verified,
    observedAt,
    detail: `${detail} · report at ${observedAt}`,
  };
}

function questions(report: Report) {
  assert.ok(report.state === "available", "The daily report is unavailable.");
  const card = report.cards.find(({ id }) => id === "questions");
  assert.ok(
    (card?.state === "complete" || card?.state === "partial") && card.items,
    "The questions card is unavailable.",
  );
  const hrefs = card.items.map(({ href }) => href);
  assert.ok(
    typeof card.count === "number" &&
      card.count >= hrefs.length &&
      new Set(hrefs).size === hrefs.length,
    "Invalid questions preview.",
  );
  return { ...observation({ ...card, asOf: report.asOf }), hrefs };
}

function listedQuestion(report: Report, href: string, explicit: boolean) {
  const card = questions(report);
  if (!explicit) {
    assert.equal(
      card.state,
      "complete",
      "The questions card must be complete to use the sample reply.",
    );
    assert.ok(
      card.count === 1 && card.hrefs[0] === href,
      "Expected the pilot question as the only unanswered item. Select a question path and reply file for a multi-question report.",
    );
  }
  assert.ok(card.hrefs.includes(href), "The selected question is not listed in the report.");
  return card;
}

function observation(value: unknown) {
  receiptObject(value);
  assert.ok(
    typeof value.count === "number" && Number.isSafeInteger(value.count) && value.count >= 0,
  );
  assert.ok(typeof value.asOf === "string" && Number.isFinite(Date.parse(value.asOf)));
  const counts = { count: value.count, asOf: value.asOf };
  if (value.state === "partial") {
    assert.ok(
      typeof value.description === "string" && value.description.trim(),
      "Missing question sample scope.",
    );
    return { ...counts, state: "partial" as const, description: value.description };
  }
  // Receipts written before sampled questions were supported always used complete reports.
  assert.ok(value.state === undefined || value.state === "complete", "Invalid question coverage.");
  return { ...counts, state: "complete" as const };
}

async function readReservedReply(
  replyId: string | undefined,
  first: NpCommentListWire,
  readPage: (offset: number) => Promise<NpCommentListWire>,
) {
  if (replyId === undefined) {
    // A lost POST response leaves no ID to distinguish multiple public replies.
    assert.ok(
      first.totalDocs === 1 && first.comments.length === 1,
      "A reply was already reserved. Expected exactly one public reply to recover it.",
    );
    return first.comments[0];
  }
  let page = first;
  for (;;) {
    const reply = page.comments.find((comment) => comment.id === replyId);
    if (reply) return reply;
    const next = page.offset + page.comments.length;
    // Later comments can extend the thread while it is being read.
    if (!page.hasNextPage || page.comments.length === 0 || next >= first.totalDocs) {
      throw new Error("Could not find the recorded reply on the public thread.");
    }
    page = await readPage(next);
    assert.equal(page.offset, next, "Unexpected public comment page.");
  }
}

export async function followUpPilotQuestion(input: {
  receipts: string;
  siteId: string;
  origin: string;
  buildId: string;
  recordedQuestionId: string;
  selection?: { questionId: string; bodyMd: string };
  handoff: Record<string, unknown>;
  readReport: () => Promise<Report>;
  openThread: (href: string) => Promise<Response>;
  publicComments: (questionId: string, offset: number) => Promise<NpCommentListWire>;
  loginForReply: (
    handle: string,
    questionId: string,
  ) => Promise<{ memberId: string; post: (body: string) => Promise<string> }>;
}) {
  const { handoff, siteId, origin, buildId, selection } = input;
  const questionId = selection?.questionId ?? input.recordedQuestionId;
  const href = `/boards/questions/${questionId}`;
  const reply = selection?.bodyMd ?? sampleReply;
  assert.equal(handoff.schemaVersion, "np.community-operations-pilot.v1");
  assert.equal(handoff.scope, "isolated-community-pilot");
  assert.deepEqual(
    [handoff.siteId, handoff.origin, handoff.buildId, handoff.unansweredQuestionId],
    [siteId, origin, buildId, input.recordedQuestionId],
  );
  const snapshot = handoff.dailyReport;
  receiptObject(snapshot);
  if (snapshot.state === "available") {
    const original = parsePilotDailyReport(snapshot, siteId, origin);
    // Only the canned reply is tied to the sole question in the original report.
    if (!selection) listedQuestion(original, href, false);
  } else {
    assert.ok(
      snapshot.state === "unavailable" && selection,
      "The handoff has no available daily report.",
    );
  }
  const thread = await input.openThread(href);
  assert.equal(thread.status, 200, "The report link must open the public question.");
  await thread.body?.cancel();

  // Keep the original file for the primary question, including old reservations.
  const primary = questionId === input.recordedQuestionId;
  const name = questionFollowUpName(questionId, input.recordedQuestionId);
  const resultPath = join(input.receipts, name);
  const identity = { siteId, origin, buildId, questionId, href };
  const readPage = (offset: number) => input.publicComments(questionId, offset);
  let replies = await readPage(0);
  // Only the submitting process writes the response. A late HTTP response must
  // never replace a verified receipt published by a concurrent retry.
  const responsePath = `${resultPath}.response`;
  let response = await readReceipt(responsePath);
  let prior = await readReceipt(resultPath);
  if (prior === undefined) {
    assert.ok(!response, "Missing the original reply reservation.");
    assert.equal(replies.totalDocs, 0, "The question already has a reply outside this follow-up.");
    const before = listedQuestion(await input.readReport(), href, !!selection);
    const session = await input.loginForReply(member, questionId);
    const pending = {
      state: "pending",
      ...identity,
      memberId: session.memberId,
      bodyMd: reply,
      before,
    };
    // The ordinary member endpoint has no idempotency key. Reserve before sending,
    // including when a response could be lost after its database commit.
    try {
      await writeFile(resultPath, JSON.stringify(pending) + "\n", { flag: "wx", mode: 0o600 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      throw new Error(
        "A reply was already reserved. Check the public thread and rerun verification once the reply is visible.",
        { cause: error },
      );
    }
    const replyId = await session.post(reply);
    assert.ok(typeof replyId === "string" && replyId, "Missing submitted reply ID.");
    response = { ...pending, replyId };
    await replaceReceipt(responsePath, response);
    replies = await readPage(0);
    prior = await readReceipt(resultPath);
  }
  assert.ok(prior, "Missing the original reply reservation.");
  let replyId: string | undefined;
  if (response) {
    const { replyId: submittedId, ...reserved } = response;
    assert.ok(typeof submittedId === "string" && submittedId, "Missing submitted reply ID.");
    if (prior.state === "verified") {
      assert.equal(
        prior.replyId,
        submittedId,
        "The verified reply differs from the POST response.",
      );
    } else {
      assert.deepEqual(reserved, prior, "The POST response differs from the reservation.");
    }
    replyId = submittedId;
  }
  assert.ok(
    prior.state === "pending" || prior.state === "verified",
    "Missing the original reply reservation.",
  );
  for (const [field, expected] of Object.entries(identity)) assert.equal(prior[field], expected);
  assert.ok(typeof prior.memberId === "string" && prior.memberId);
  const memberId = prior.memberId;
  assert.ok(
    (prior.bodyMd ?? (primary ? sampleReply : undefined)) === reply,
    "The reply differs from the reservation.",
  );
  const saved = observation(prior.before);
  assert.ok(
    selection || saved.state === "complete",
    "Select the sampled question explicitly to verify its reply.",
  );
  receiptObject(prior.before);
  const hrefs =
    prior.before.hrefs ??
    (primary && saved.state === "complete" && saved.count === 1 ? [href] : undefined);
  assert.ok(
    Array.isArray(hrefs) &&
      hrefs.every((item: unknown) => typeof item === "string") &&
      hrefs.includes(href) &&
      new Set(hrefs).size === hrefs.length &&
      hrefs.length <= saved.count,
    "Invalid question reservation.",
  );
  const before = { ...saved, hrefs };
  let verifiedAfter: ReturnType<typeof observation> | undefined;
  if (prior.state === "verified") {
    assert.ok(typeof prior.replyId === "string" && prior.replyId, "Missing verified reply ID.");
    replyId = prior.replyId;
    verifiedAfter = observation(prior.after);
    assert.ok(Date.parse(verifiedAfter.asOf) >= Date.parse(before.asOf));
  }
  const comment = await readReservedReply(replyId, replies, readPage);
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
  const { hrefs: currentHrefs, ...current } = questions(await input.readReport());
  assert.ok(!currentHrefs.includes(href), "The selected question is still listed as unanswered.");
  assert.ok(
    Date.parse(current.asOf) >= Date.parse(before.asOf),
    "The report predates the reply reservation.",
  );
  const after = verifiedAfter ?? current;
  // Other questions can arrive or be answered while an operator verifies an explicit selection.
  if (!selection && after.state === "complete") {
    assert.equal(after.count, before.count - 1, "Expected one fewer unanswered question.");
    if (!verifiedAfter) {
      assert.ok(
        before.hrefs.every((other) => other === href || currentHrefs.includes(other)),
        "Another previously listed question is no longer unanswered.",
      );
    }
  }
  const result = {
    state: "verified",
    ...identity,
    replyId: comment.id,
    member,
    memberId,
    bodyMd: reply,
    before,
    after,
  };
  if (!verifiedAfter) await replaceReceipt(resultPath, result);
  if (response) await rm(responsePath, { force: true });
  return result;
}
