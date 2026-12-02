import assert from "node:assert/strict";
import type { NpCommentListWire } from "@nexpress/core/community-contract";
import { questionFollowUpName, questionFollowUpRow } from "./question-follow-up.js";
import {
  assertSameDeployment,
  createMatchingReceipt,
  fromReceipt,
  receiptId,
  receiptTimestamp,
} from "./receipts.js";
import { findSavedListing } from "./saved-reports.js";

type Outcome =
  | { state: "unanswered" | "unconfirmed" }
  | { state: "official-answer" | "public-reply"; answeredAt: string };

function checkName(questionId: string, checkedAt: string) {
  return `question-check-${questionId}-${Date.parse(checkedAt)}.json`;
}

export function questionCheckRow(
  name: string,
  data: Record<string, unknown>,
  handoff: Record<string, unknown>,
) {
  assertSameDeployment(data, handoff);
  const questionId = receiptId(data.questionId);
  const { checkedAt, state, answeredAt } = data;
  assert.ok(typeof checkedAt === "string" && receiptTimestamp(checkedAt) === checkedAt);
  assert.equal(checkName(questionId, checkedAt), name);
  const verified = state === "official-answer" || state === "public-reply";
  let detail: string;
  if (verified) {
    assert.ok(typeof answeredAt === "string" && receiptTimestamp(answeredAt) === answeredAt);
    detail = `${state === "official-answer" ? "official answer" : "public reply"} at ${answeredAt}`;
  } else {
    assert.ok(state === "unanswered" || state === "unconfirmed");
    assert.equal(answeredAt, undefined);
    detail = state === "unanswered" ? "awaiting a reply" : "question status unconfirmed";
  }
  return {
    href: `/boards/questions/${questionId}`,
    card: "questions" as const,
    verified,
    observedAt: checkedAt,
    detail: `${detail} · checked at ${checkedAt}`,
  };
}

type PublicReads = {
  readDocument: (
    collection: "forum-posts" | "forum-boards",
    id: string,
  ) => Promise<Record<string, unknown>>;
  readComments: (questionId: string) => Promise<NpCommentListWire>;
};

async function readAnswer(
  siteId: string,
  questionId: string,
  { readDocument, readComments }: PublicReads,
): Promise<Outcome> {
  async function publicDocument(collection: "forum-posts" | "forum-boards", id: string) {
    const doc = await readDocument(collection, id);
    assert.ok(
      doc.id === id &&
        doc.siteId === siteId &&
        doc.status === "published" &&
        doc.visibility === "public" &&
        doc.audience === "public",
    );
    return doc;
  }
  const post = await publicDocument("forum-posts", questionId);
  assert.equal(post.moderationHidden, false);
  const board = await publicDocument("forum-boards", receiptId(post.board));
  assert.equal(board.slug, "questions");
  if (post.answeredAt !== null) {
    const answeredAt = receiptTimestamp(post.answeredAt);
    assert.equal(answeredAt, post.answeredAt);
    return { state: "official-answer", answeredAt };
  }
  const page = await readComments(questionId);
  assert.equal(page.offset, 0);
  assert.equal(page.comments.length, Math.min(1, page.totalDocs));
  const [reply] = page.comments;
  if (!reply) return { state: "unanswered" };
  assert.ok(
    reply.siteId === siteId &&
      reply.targetType === "forum-posts" &&
      reply.targetId === questionId &&
      reply.status === "visible",
  );
  return { state: "public-reply", answeredAt: receiptTimestamp(reply.createdAt) };
}

export async function checkPilotQuestion(
  input: PublicReads & {
    receipts: string;
    siteId: string;
    origin: string;
    buildId: string;
    questionId: string;
    handoff: Record<string, unknown>;
  },
) {
  const { receipts, siteId, origin, buildId, questionId, handoff } = input;
  const deployment = { siteId, origin, buildId };
  const href = `/boards/questions/${receiptId(questionId)}`;
  const { listed, names } = await findSavedListing(
    receipts,
    deployment,
    handoff,
    "questions",
    href,
  );
  if (!listed) {
    const name = questionFollowUpName(questionId, handoff.unansweredQuestionId);
    assert.ok(names.includes(name), "Select a question from the recorded shift summary.");
    await fromReceipt(receipts, name, (data) => questionFollowUpRow(name, data, handoff));
  }
  const checkedAt = new Date().toISOString();
  const outcome = await readAnswer(siteId, questionId, input).catch(() => ({
    state: "unconfirmed" as const,
  }));
  const name = checkName(questionId, checkedAt);
  const saved = { ...deployment, questionId, checkedAt, ...outcome };
  const row = questionCheckRow(name, saved, handoff);
  await createMatchingReceipt(
    receipts,
    name,
    saved,
    "Conflicting observations at the same time. Check the question again.",
  );
  return row;
}
