import assert from "node:assert/strict";
import { open, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import {
  npAgentActions,
  npAgentEvents,
  npAgentIncidentSignals,
  npAgentProviderCalls,
  npAgentSignals,
  npComments,
  npJobLogs,
  npReports,
} from "@nexpress/core";
import {
  npAgentModeratorCommentReportSourceKeyV1,
  npAgentModeratorWindowStartedAtV1,
} from "@nexpress/core/agents";
import {
  npRequireAgentApprovalChallengeOutputV1,
  npRequireAgentApprovalDetailV1,
  npRequireAgentIncidentEvidenceV1,
  npRequireAgentIncidentNotificationsV1,
  npRequireAgentIncidentStudioDetailV1,
  npRequireAgentRuntimeStudioMutationResultV1,
  type NpAgentIncidentResponseCapabilityV1,
} from "@nexpress/core/agent-contract";
import {
  npRequireCommentCreateRequest,
  npRequireCommentListWire,
  npRequireCommentRow,
  npRequireCommentWireRow,
  npRequireReportRow,
  npToReportWireRow,
  npRequireReportWireRow,
  npRequireModerationReportPageWire,
} from "@nexpress/core/community-contract";
import { npRequireMemberSelf, npRequireStaffSessionUser } from "@nexpress/core/auth-contract";
import { npCreateEmptyRichTextContent } from "@nexpress/core/fields";
import { NP_OPERATOR_SITE_JOB_QUEUES_V1 } from "@nexpress/core/jobs";
import { getSiteById } from "@nexpress/core/sites";
import { and, asc, count, desc, eq, gt, inArray, lte, ne, sql } from "drizzle-orm";
import { communityPilot, ensureFor, getDb, shutdownBootstrap } from "../../src/lib/bootstrap.js";
import {
  communityPilotCollectionLog,
  communityPilotUnchangedLog,
  communityPilotWindowMs,
} from "../../src/lib/community-operations-moderation-schedule.js";
import { createReceipt, readReceipt as readOptionalReceipt } from "./receipts.js";
import { finishPlanKey, readFinishRecovery, reviewFinishPlan } from "./finish-recovery.js";
import { checkPilotQuestion } from "./question-check.js";
import { checkPilotReport } from "./report-check.js";
import { dismissPilotReport } from "./report-dismissal.js";
import { checkPilotQueue } from "./queue-follow-up.js";
import { followUpPilotQuestion } from "./question-follow-up.js";
import { createPilotHttpClient, type Session } from "./pilot-http.js";
import { readPilotDailyReport } from "./daily-report.js";

const [phase, directory, ...args] = process.argv.slice(2);
const recheck = phase === "check-question" || phase === "check-report" || phase === "check-queue";
const password = process.env.NP_COMMUNITY_PILOT_PASSWORD;
const configuredOrigin = process.env.SITE_URL;
if (
  !directory ||
  (phase !== "check-question" && !password) ||
  !configuredOrigin ||
  !communityPilot ||
  !(
    (phase === "record" &&
      (args.length === 0 || (args.length === 1 && args[0] === "--two-questions"))) ||
    (phase === "finish" && args.length === 0) ||
    (phase === "answer" && (args.length === 0 || args.length === 2)) ||
    ((phase === "dismiss-report" || recheck) && args.length === 1)
  )
) {
  throw new Error(
    "Use the configured pilot with record <directory> [--two-questions], finish <directory>, answer <directory> [<question-path> <reply-file>], check-question <directory> <question-path>, dismiss-report <directory> <report-path>, check-report <directory> <report-path>, or check-queue <directory> <queue-path>.",
  );
}
const origin = configuredOrigin;
const pilot = communityPilot;
const receipts = resolve(directory);
const { request, login } = createPilotHttpClient(origin, password);

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid receipt or response.");
  return Object.fromEntries(Object.entries(value));
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) throw new Error("Missing receipt value.");
  return value;
}

function uuid(value: unknown): string {
  const id = text(value);
  assert.match(id, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/u);
  return id;
}

function questionIdFromPath(href: string) {
  const prefix = "/boards/questions/";
  assert.ok(href.startsWith(prefix), "Select a public question path from the pilot.");
  return uuid(href.slice(prefix.length));
}

async function readReceipt(name: string) {
  return record(JSON.parse(await readFile(resolve(receipts, name), "utf8")));
}

async function saveReceipt(name: string, value: Record<string, unknown>) {
  await createReceipt(resolve(receipts, name), value);
}

async function readData(path: string, session?: Session, body?: Record<string, unknown>) {
  try {
    return await readOnce();
  } catch (error) {
    if (phase !== "finish" || body || !(error instanceof Error) || error.name !== "TimeoutError")
      throw error;
    return readOnce();
  }
  async function readOnce() {
    const response = await request(path, session, body);
    const value = record(await response.json());
    if (!response.ok) {
      const code = record(value.error ?? {}).code;
      throw new Error(
        `${path} returned HTTP ${response.status}${typeof code === "string" ? ` (${code})` : ""}.`,
      );
    }
    return value;
  }
}

// Only attached signals from the actual collection may identify the recorded report's Incident.
async function reportIncident(
  siteId: string,
  windowStartedAt: string,
  eventId: string,
  candidates?: string[],
) {
  if (candidates?.length === 0) return undefined;
  const matches = await getDb()
    .selectDistinct({ id: npAgentIncidentSignals.incidentId })
    .from(npAgentIncidentSignals)
    .innerJoin(
      npAgentSignals,
      and(
        eq(npAgentSignals.siteId, npAgentIncidentSignals.siteId),
        eq(npAgentSignals.id, npAgentIncidentSignals.signalId),
      ),
    )
    .where(
      and(
        eq(npAgentIncidentSignals.siteId, siteId),
        eq(npAgentSignals.windowStartedAt, new Date(windowStartedAt)),
        candidates && inArray(npAgentIncidentSignals.incidentId, candidates),
        sql`${npAgentSignals.evidence} @> ${JSON.stringify([{ kind: "event", eventId }])}::jsonb`,
      ),
    )
    .limit(2);
  assert.ok(matches.length < 2, "The report event belongs to multiple collected Incidents.");
  return matches[0]?.id;
}

async function* staffPages<T extends { nextCursor: string | null }>(
  path: string,
  session: Session,
  parse: (data: unknown) => T,
) {
  let cursor: string | null = null;
  do {
    const page: T = parse(
      await readData(cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path, session),
    );
    yield page;
    cursor = page.nextCursor;
  } while (cursor);
}

async function waitForWorkerCollection(
  siteId: string,
  windowStartedAt: string,
  eventId: string,
  beforePlan?: Date,
  recordedJobs?: Record<string, unknown>,
) {
  const deadline = Date.now() + 180_000;
  const window = and(
    beforePlan && lte(npJobLogs.createdAt, beforePlan),
    sql`${npJobLogs.context}->>'siteId' = ${siteId}`,
    sql`${npJobLogs.context}->>'windowStartedAt' = ${windowStartedAt}`,
  );
  while (Date.now() < deadline) {
    const [collection] = await getDb()
      .select()
      .from(npJobLogs)
      .where(
        and(
          window,
          eq(npJobLogs.message, communityPilotCollectionLog),
          recordedJobs && eq(npJobLogs.jobId, uuid(recordedJobs.collected)),
        ),
      )
      .orderBy(desc(npJobLogs.createdAt), desc(npJobLogs.id))
      .limit(1);
    if (collection?.context?.complete === true) {
      const { observations, sourceDigest } = collection.context;
      assert.ok(Array.isArray(observations));
      const candidates = observations
        .map(record)
        .filter((item) => item.disposition !== "suppressed")
        .map((item) => uuid(item.incidentId));
      const incidentId = await reportIncident(siteId, windowStartedAt, eventId, candidates);
      if (incidentId) {
        const [skip] = await getDb()
          .select({ jobId: npJobLogs.jobId })
          .from(npJobLogs)
          .where(
            and(
              window,
              eq(npJobLogs.message, communityPilotUnchangedLog),
              ne(npJobLogs.jobId, collection.jobId),
              recordedJobs && eq(npJobLogs.jobId, uuid(recordedJobs.skipped)),
              gt(npJobLogs.createdAt, collection.createdAt),
              sql`${npJobLogs.context}->>'sourceDigest' = ${text(sourceDigest)}`,
            ),
          )
          .orderBy(asc(npJobLogs.createdAt), asc(npJobLogs.id))
          .limit(1);
        if (skip)
          return { incidentId, workerJobs: { collected: collection.jobId, skipped: skip.jobId } };
      }
    }
    if (beforePlan) break;
    await setTimeout(1000);
  }
  throw new Error("No matching collection and unchanged-window skip from the scheduled Worker.");
}

try {
  await ensureFor("read");
  const db = getDb();
  const site = await readReceipt("site.json");
  const siteId = text(site.siteId);
  const deployed = await getSiteById(siteId);
  assert.equal(siteId, "default");
  assert.equal(site.origin, origin);
  assert.ok(
    deployed?.settings.siteUrl && new URL(deployed.settings.siteUrl).origin === origin,
    "Site identity does not match the deployment.",
  );
  // Read-only rechecks use their own source even when overall readiness is degraded.
  if (!recheck) assert.equal((await request("/api/health/ready")).status, 200);
  const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
  assert.ok(buildId);

  if (phase === "record") {
    assert.ok(Array.isArray(site.boards));
    const boards = site.boards.map((item: unknown) => {
      const board = record(item);
      return { key: text(board.key), id: uuid(board.id) };
    });
    assert.deepEqual(
      boards.map(({ key }) => key),
      ["notice", "questions", "general"],
    );
    assert.ok(
      site.boardSource === undefined ||
        site.boardSource === "created" ||
        site.boardSource === "adopted",
    );
    const reservation = await open(resolve(receipts, "record.lock"), "wx", 0o600);
    await reservation.close();
    for (const { key } of boards) {
      assert.equal((await request(`/boards/${key}`)).status, 200);
    }
    const board = boards.find((item) => item.key === "questions");
    assert.ok(board);
    const authors = await Promise.all(
      ["member-one", "member-two", "member-three"].map((user) => login(user, true)),
    );
    const reporter = await login("reporter", true);
    const body = npCreateEmptyRichTextContent();
    body.document.root.children[0].children = [
      {
        type: "text",
        version: 1,
        text: "로컬 개발 환경을 구성하는 방법이 궁금합니다.",
        format: 0,
        detail: 0,
        mode: "normal",
        style: "",
      },
    ];
    const post = record(
      await readData("/api/collections/forum-posts", authors[0], {
        board: board.id,
        title: "개발 환경 설정 질문",
        body,
        audience: "public",
      }),
    );
    const postId = uuid(post.id);
    const thread = `/boards/questions/${postId}`;
    const publicThread = await request(thread);
    assert.equal(publicThread.status, 200);
    assert.ok((await publicThread.text()).includes("개발 환경 설정 질문"));
    const unanswered = await readData("/api/collections/forum-posts", reporter, {
      board: board.id,
      title: "테스트 데이터베이스를 어떻게 초기화하나요?",
      body,
      audience: "public",
    });
    if (args[0] === "--two-questions") {
      await readData("/api/collections/forum-posts", authors[1], {
        board: board.id,
        title: "로컬 개발 서버는 어떤 명령으로 시작하나요?",
        body,
        audience: "public",
      });
    }
    const commentsPath = `/api/collections/forum-posts/${postId}/comments`;
    // Each observation must belong to the same real detector window.
    const remaining = communityPilotWindowMs - (Date.now() % communityPilotWindowMs);
    if (remaining < 30_000) await setTimeout(remaining + 1_000);
    const comments = [];
    for (let index = 0; index < 5; index++) {
      comments.push(
        npRequireCommentWireRow(
          await readData(commentsPath, authors[index % authors.length], {
            bodyMd: `합성 관측 ${index + 1} https://offers.example.test/resource/${index + 1}`,
            parentId: null,
          }),
        ),
      );
    }
    const target = comments[0];
    const report = npRequireReportWireRow(
      await readData("/api/reports", reporter, {
        targetType: "comment",
        targetId: target.id,
        reason: "반복 링크 검토 요청",
      }),
    );
    const windowStartedAt = npAgentModeratorWindowStartedAtV1(report.createdAt);
    assert.ok(
      comments.every(
        (comment) => npAgentModeratorWindowStartedAtV1(comment.createdAt) === windowStartedAt,
      ),
    );
    await saveReceipt("recorded.json", {
      siteId,
      origin,
      buildId,
      postId,
      boards,
      ...(site.boardSource !== undefined && { boardSource: site.boardSource }),
      unansweredQuestionId: uuid(unanswered.id),
      reportId: report.id,
      targetId: target.id,
      windowStartedAt,
    });
    console.log("One report and five original comment observations recorded.");
  } else if (phase === "check-queue") {
    const handoff = await readReceipt("operations-handoff.json");
    const requester = await login("requester", false);
    const { result, path } = await checkPilotQueue({
      siteJobQueues: NP_OPERATOR_SITE_JOB_QUEUES_V1,
      siteId,
      origin,
      buildId,
      receipts,
      handoff,
      href: args[0],
      readReport: () => readPilotDailyReport(siteId, origin, (path) => request(path, requester)),
    });
    const describe = (observation: typeof result.after) => {
      if (observation.count === null) return "unavailable";
      return observation.coverage === "partial"
        ? `at least ${observation.count} (partial)`
        : String(observation.count);
    };
    console.log(
      `${result.subject.queue} — ${result.state}. Baseline ${describe(result.before)}. Current observation ${describe(result.after)} (${result.after.asOf ?? "report time unavailable"}). Saved ${path}`,
    );
  } else if (phase === "dismiss-report" || phase === "check-report") {
    const prefix = "/admin/community/reports?reportId=";
    assert.ok(args[0].startsWith(prefix), "Select a report link from the report queue.");
    const reportId = uuid(args[0].slice(prefix.length));
    const handoff = await readReceipt("operations-handoff.json");
    async function readRow(requester: Session) {
      const page = npRequireModerationReportPageWire(
        await readData(`/api/admin/community/reports?reportId=${reportId}&status=all`, requester),
      );
      assert.ok(
        page.totalDocs === 1 && page.docs.length === 1,
        "The selected report is missing from the queue.",
      );
      return page.docs[0];
    }
    if (phase === "check-report") {
      const checked = await checkPilotReport({
        receipts,
        siteId,
        origin,
        buildId,
        reportId,
        handoff,
        readRow: async () => readRow(await login("requester", false)),
      });
      console.log(`${checked.href} — ${checked.detail}`);
    } else {
      const requester = await login("requester", false);
      const staff = npRequireStaffSessionUser((await readData("/api/auth/me", requester)).user);
      assert.equal(staff.id, process.env.NP_COMMUNITY_PILOT_STAFF_ID);
      const result = await dismissPilotReport({
        siteId,
        origin,
        buildId,
        receipts,
        reportId,
        staffUserId: staff.id,
        handoff,
        readReport: () => readPilotDailyReport(siteId, origin, (path) => request(path, requester)),
        readRow: () => readRow(requester),
        dismiss: async () =>
          npRequireReportWireRow(
            await readData(`/api/admin/community/reports/${reportId}/resolve`, requester, {
              action: "dismiss",
            }),
          ),
      });
      console.log(
        `Verified dismissal of report ${result.reportId} by ${result.resolvedByUserId} at ${result.resolvedAt}.`,
      );
    }
  } else if (phase === "check-question") {
    const checked = await checkPilotQuestion({
      receipts,
      siteId,
      origin,
      buildId,
      questionId: questionIdFromPath(args[0]),
      handoff: await readReceipt("operations-handoff.json"),
      readDocument: (collection, id) => readData(`/api/collections/${collection}/${id}`),
      readComments: async (id) =>
        npRequireCommentListWire(
          await readData(`/api/collections/forum-posts/${id}/comments?order=oldest&limit=1`),
        ),
    });
    console.log(`${checked.href} — ${checked.detail}`);
  } else if (phase === "answer") {
    const saved = await readReceipt("recorded.json");
    assert.deepEqual([saved.siteId, saved.origin, saved.buildId], [siteId, origin, buildId]);
    const recordedQuestionId = uuid(saved.unansweredQuestionId);
    let selection;
    if (args.length) {
      const [href, file] = args;
      const selectedId = questionIdFromPath(href);
      const { bodyMd } = npRequireCommentCreateRequest({
        bodyMd: (await readFile(file, "utf8")).replace(/\r?\n$/u, ""),
      });
      selection = { questionId: selectedId, bodyMd };
    }
    const commentsPath = (id: string) => `/api/collections/forum-posts/${id}/comments`;
    const requester = await login("requester", false);
    const result = await followUpPilotQuestion({
      receipts,
      siteId,
      origin,
      buildId,
      recordedQuestionId,
      selection,
      handoff: await readReceipt("operations-handoff.json"),
      readReport: () => readPilotDailyReport(siteId, origin, (path) => request(path, requester)),
      openThread: (href) => request(href),
      publicComments: async (id, offset) =>
        npRequireCommentListWire(
          await readData(`${commentsPath(id)}?order=oldest&offset=${offset}`),
        ),
      loginForReply: async (handle, id) => {
        const session = await login(handle, true);
        const self = npRequireMemberSelf((await readData("/api/members/me", session)).member);
        assert.equal(self.handle, handle);
        return {
          memberId: self.id,
          post: async (bodyMd) =>
            npRequireCommentWireRow(
              await readData(commentsPath(id), session, { bodyMd, parentId: null }),
            ).id,
        };
      },
    });
    const counts = [result.before, result.after].map((observed) =>
      observed.state === "partial"
        ? `${observed.count} (${observed.description.replace(/\.$/u, "")})`
        : String(observed.count),
    );
    console.log(
      `Verified public reply ${result.replyId}. Unanswered questions: ${counts.join(" → ")}.`,
    );
  } else {
    const saved = await readReceipt("recorded.json");
    assert.deepEqual([saved.siteId, saved.origin, saved.buildId], [siteId, origin, buildId]);
    if (saved.boardSource !== undefined) assert.equal(saved.boardSource, site.boardSource);
    if (saved.boards !== undefined) assert.deepEqual(saved.boards, site.boards);
    const windowStartedAt = text(saved.windowStartedAt);
    const postId = uuid(saved.postId);
    const targetId = uuid(saved.targetId);
    const reportId = uuid(saved.reportId);
    const windowClosedAt = Date.parse(windowStartedAt) + communityPilotWindowMs;
    assert.ok(
      Number.isFinite(windowClosedAt) && windowClosedAt <= Date.now() + communityPilotWindowMs,
    );
    if (windowClosedAt > Date.now()) {
      console.log("Waiting for the existing detector's observation window to close.");
      await setTimeout(windowClosedAt - Date.now() + 100);
    }

    const reports = await db
      .select()
      .from(npReports)
      .where(and(eq(npReports.siteId, siteId), eq(npReports.id, reportId)));
    assert.equal(reports.length, 1, "The recorded report is missing from this site.");
    assert.deepEqual(
      [reports[0].id, reports[0].targetId, reports[0].targetType],
      [reportId, targetId, "comment"],
    );
    assert.equal(
      npAgentModeratorWindowStartedAtV1(reports[0].createdAt.toISOString()),
      windowStartedAt,
    );
    const [comment] = await db
      .select()
      .from(npComments)
      .where(and(eq(npComments.siteId, siteId), eq(npComments.id, targetId)));
    assert.ok(
      comment && comment.targetType === "forum-posts" && comment.targetId === postId,
      "The recorded comment must belong to the recorded thread.",
    );
    const requester = await login("requester", false);
    const staff = npRequireStaffSessionUser((await readData("/api/auth/me", requester)).user);
    assert.equal(staff.id, process.env.NP_COMMUNITY_PILOT_STAFF_ID);
    const recovery = await readFinishRecovery(db, siteId, staff.id, reportId, targetId);
    const previousHandoff = await readOptionalReceipt(resolve(receipts, "operations-handoff.json"));
    assert.ok(
      !previousHandoff || (recovery?.restore && reports[0].resolvedAt),
      "The handoff requires both retained verified actions.",
    );
    let sourceComment = npRequireCommentRow(comment);
    if (recovery && !recovery.restore) {
      // The source key binds the pre-quarantine comment. Use only the four fields
      // the containment owner changed; any independent edit still breaks the match.
      const original = recovery.containment.originalState;
      assert.equal(original.schemaVersion, "np.community-content-original-state.v1");
      assert.equal(original.siteId, siteId);
      assert.deepEqual(original.target, recovery.containment.targetRef);
      const state = record(original.state);
      assert.equal(state.kind, "comment");
      assert.equal(state.status, "visible");
      assert.equal(sourceComment.status, "hidden");
      sourceComment = npRequireCommentRow({
        ...sourceComment,
        status: state.status,
        hiddenByUserId: state.hiddenByUserId,
        hiddenByMemberId: state.hiddenByMemberId,
        hiddenReason: state.hiddenReason,
      });
    }
    const [event] = await db
      .select({ id: npAgentEvents.id })
      .from(npAgentEvents)
      .where(
        and(
          eq(npAgentEvents.siteId, siteId),
          eq(npAgentEvents.sourceKind, "community"),
          eq(npAgentEvents.sourceComponent, "community.comment-reports"),
          eq(npAgentEvents.kind, "community.content.reported"),
          eq(
            npAgentEvents.deduplicationKey,
            npAgentModeratorCommentReportSourceKeyV1(npRequireReportRow(reports[0]), sourceComment),
          ),
        ),
      );
    assert.ok(event, "The recorded report has no matching comment report event.");
    const commentsPath = `/api/collections/forum-posts/${postId}/comments`;
    async function hasPublicComment() {
      let offset = 0;
      while (true) {
        const page = npRequireCommentListWire(
          await readData(`${commentsPath}?order=oldest&offset=${offset}`),
        );
        if (page.comments.some((item) => item.id === targetId)) return true;
        if (!page.hasNextPage) return false;
        assert.ok(page.comments.length > 0);
        offset += page.comments.length;
      }
    }

    let incidentId: string;
    let workerJobs: { collected: string; skipped: string } | undefined;
    if (pilot.moderationSchedule) {
      console.log("Waiting for scheduled Worker collection and the unchanged-window skip.");
      ({ incidentId, workerJobs } = await waitForWorkerCollection(
        siteId,
        windowStartedAt,
        event.id,
        recovery?.plannedAt,
        previousHandoff && record(previousHandoff.workerJobs),
      ));
    } else if (recovery) {
      incidentId = recovery.incidentId;
    } else {
      const observation = await pilot.collect(windowStartedAt);
      assert.notEqual(observation.complete, false, "Collection must be complete before handoff.");
      const candidates = observation.observations
        .filter((item) => item.disposition !== "suppressed")
        .map((item) => item.incidentId);
      const selected = await reportIncident(siteId, windowStartedAt, event.id, candidates);
      assert.ok(selected, "No collected Incident contains the recorded report event.");
      incidentId = selected;
      const replay = await pilot.collect(windowStartedAt);
      assert.notEqual(replay.complete, false);
      const replayed = replay.observations
        .filter((item) => item.disposition === "replayed")
        .map((item) => item.incidentId);
      assert.equal(await reportIncident(siteId, windowStartedAt, event.id, replayed), incidentId);
    }
    if (recovery) {
      assert.equal(incidentId, recovery.incidentId);
      assert.equal(
        await reportIncident(siteId, windowStartedAt, event.id),
        incidentId,
        "The retained report event must still identify this one Incident.",
      );
    }
    let approvalSession: Session | undefined;
    const incidentPath = `/api/admin/agents/incidents/${incidentId}`;
    let reportEvidence;
    for await (const evidence of staffPages(
      `${incidentPath}/evidence`,
      requester,
      npRequireAgentIncidentEvidenceV1,
    )) {
      assert.equal(evidence.incidentId, incidentId);
      reportEvidence = evidence.items.find((item) => item.eventId === event.id);
      if (reportEvidence) break;
    }
    assert.ok(reportEvidence);
    assert.deepEqual(reportEvidence.target, {
      kind: "comment",
      collection: "forum-posts",
      id: targetId,
    });
    assert.equal(reportEvidence?.observed?.reportFiled, true);
    const alreadyDismissed = reports[0].resolvedAt !== null;
    if (alreadyDismissed) {
      assert.ok(
        recovery?.restore &&
          reports[0].resolution === "dismiss" &&
          reports[0].resolvedByUserId === staff.id,
        "This report was resolved outside the verified handoff.",
      );
    }
    assert.equal(
      reportEvidence.current?.report?.status,
      alreadyDismissed ? "resolved" : "unresolved",
    );
    if (!recovery) assert.ok(reportEvidence.responseEligible);
    const incident = async (responseCursor?: string) =>
      npRequireAgentIncidentStudioDetailV1(
        await readData(
          responseCursor
            ? `${incidentPath}?responseCursor=${encodeURIComponent(responseCursor)}`
            : incidentPath,
          requester,
        ),
      );
    let openedNotifications = 0;
    for await (const feed of staffPages(
      "/api/admin/agents/incidents/notifications",
      requester,
      npRequireAgentIncidentNotificationsV1,
    )) {
      openedNotifications += feed.items.filter(
        (item) => item.incidentId === incidentId && item.transition === "opened",
      ).length;
    }
    assert.equal(openedNotifications, 1, "Replay must not duplicate the Admin notification.");
    assert.equal(
      await hasPublicComment(),
      !recovery || Boolean(recovery.restore),
      "Public visibility differs from the retained actions.",
    );

    async function approveResponse(capability: NpAgentIncidentResponseCapabilityV1) {
      let detail = await incident();
      const restoring = capability === "moderation.restore";
      const matches = (item: {
        capabilityId: string;
        target: { id: string; kind: string; collection: string };
      }) =>
        item.capabilityId === capability &&
        item.target.kind === "comment" &&
        item.target.collection === "forum-posts" &&
        item.target.id === targetId;
      const priorPlan = detail.response?.plans.find(matches);
      if (priorPlan) reviewFinishPlan(incidentId, priorPlan.approvalId);
      let choice = detail.response?.choices.find(matches);
      while (!choice && detail.response?.nextCursor) {
        detail = await incident(detail.response.nextCursor);
        choice = detail.response?.choices.find(matches);
      }
      assert.ok(choice, `Missing authorized ${capability} choice for the filed report.`);
      if (restoring && recovery) assert.equal(choice.containmentId, recovery.containment.id);
      const approver = (approvalSession ??= await login("approver", false));
      const key = finishPlanKey(reportId, restoring);
      // Across processes the requester session changes. Only the process that
      // reserves the plan can send its POST, including when the response is lost.
      const reservation = `finish-${restoring ? "restore" : "quarantine"}-plan.json`;
      try {
        await saveReceipt(reservation, { siteId, origin, buildId, reportId, targetId, incidentId });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        throw new Error(
          `A plan request is already reserved. Review /admin/agents/incidents/${incidentId} before continuing.`,
          { cause: error },
        );
      }
      await readData(`${incidentPath}/response-plan`, requester, {
        schemaVersion: "np.agent-incident-response-plan-input.v1",
        expectedVersion: detail.incident.versionNumber,
        capabilityId: capability,
        proposal: restoring
          ? {
              containmentKind: "content_quarantine",
              containmentId: uuid(choice.containmentId),
              expectedVersionDigest: choice.expectedVersionDigest,
            }
          : {
              incidentId,
              target: choice.target,
              expectedVersionDigest: choice.expectedVersionDigest,
              reasonCode: "REPEATED_LINK_REVIEW",
            },
        idempotencyKey: `${key}:plan`,
      });
      assert.equal(
        await hasPublicComment(),
        !restoring,
        "Planning must not change public visibility.",
      );
      const plans = await db
        .select({
          actionId: npAgentActions.id,
          approvalId: npAgentActions.approvalId,
          proposalHash: npAgentActions.inputHash,
        })
        .from(npAgentActions)
        .where(
          and(
            eq(npAgentActions.siteId, siteId),
            eq(npAgentActions.capabilityId, capability),
            eq(npAgentActions.idempotencyKey, `${key}:plan`),
          ),
        )
        .limit(2);
      const [plan] = plans;
      assert.ok(
        plans.length === 1 && plan?.approvalId,
        "Expected the unique plan for this report.",
      );
      const approvalPath = `/api/admin/agents/approvals/${plan.approvalId}`;
      const { item: approval } = npRequireAgentApprovalDetailV1(
        await readData(approvalPath, approver),
      );
      assert.ok(approval.allowedDecisions.includes("approve"));
      const challengeInput = {
        schemaVersion: "np.agent-approval-challenge-request.v1",
        purpose: "approve",
        expectedApprovalVersion: approval.version,
        statementHash: approval.statementHash,
        idempotencyKey: `${key}:challenge`,
      };
      const self = await request(`${approvalPath}/decision-challenge`, requester, {
        ...challengeInput,
        idempotencyKey: `${key}:self`,
      });
      assert.ok([403, 404, 409].includes(self.status), `Self approval returned ${self.status}.`);
      const challenge = npRequireAgentApprovalChallengeOutputV1(
        await readData(`${approvalPath}/decision-challenge`, approver, challengeInput),
      );
      const approved = npRequireAgentApprovalDetailV1(
        await readData(`${approvalPath}/approve`, approver, {
          schemaVersion: "np.agent-approval-decision-input.v1",
          expectedApprovalVersion: challenge.approvalVersion,
          statementHash: approval.statementHash,
          challengeGeneration: challenge.challengeGeneration,
          challenge: challenge.challenge,
          idempotencyKey: `${key}:approve`,
          reason: "Scoped community pilot review",
        }),
      );
      assert.equal(approved.item.approval.state, "approved");
      assert.equal(await hasPublicComment(), !restoring, "Approval must not execute the action.");
      const ready = await incident();
      assert.ok(
        ready.response?.plans.find((entry) => entry.actionId === plan.actionId)?.canExecute,
        "The current requester's session must be able to execute the approved plan.",
      );
      const execution = {
        schemaVersion: "np.agent-incident-response-execute-input.v1",
        expectedVersion: ready.incident.versionNumber,
        actionId: plan.actionId,
        approvalId: plan.approvalId,
        proposalHash: plan.proposalHash,
        idempotencyKey: `${key}:execute`,
      };
      const route = restoring ? "restore" : "response-plan/execute";
      for (const replayed of [false, true]) {
        const applied = npRequireAgentRuntimeStudioMutationResultV1(
          await readData(`${incidentPath}/${route}`, requester, execution),
        );
        assert.equal(applied.resourceId, incidentId);
        assert.equal(applied.replayed, replayed);
      }
      assert.equal(await hasPublicComment(), restoring);
      return { actionId: plan.actionId, approvalId: plan.approvalId };
    }

    const quarantine = recovery?.quarantine ?? (await approveResponse("moderation.quarantine"));
    const restore = recovery?.restore ?? (await approveResponse("moderation.restore"));
    const actions = await db
      .select({ verification: npAgentActions.verificationState })
      .from(npAgentActions)
      .where(inArray(npAgentActions.id, [quarantine.actionId, restore.actionId]));
    assert.equal(actions.length, 2);
    assert.ok(actions.every((action) => action.verification === "passed"));
    const dismissed = alreadyDismissed
      ? npToReportWireRow(reports[0])
      : npRequireReportWireRow(
          await readData(`/api/admin/community/reports/${reportId}/resolve`, requester, {
            action: "dismiss",
          }),
        );
    assert.deepEqual(
      [
        dismissed.siteId,
        dismissed.id,
        dismissed.targetId,
        dismissed.targetType,
        dismissed.resolution,
        dismissed.resolvedByUserId,
      ],
      [siteId, reportId, targetId, "comment", "dismiss", staff.id],
    );
    const dismissedAt = dismissed.resolvedAt;
    assert.ok(dismissedAt);
    assert.ok(await hasPublicComment());
    const incidentPage = `/admin/agents/incidents/${incidentId}`;
    assert.equal((await request(incidentPage, requester)).status, 200);
    const [usage] = await db.select({ calls: count() }).from(npAgentProviderCalls);
    assert.equal(usage?.calls, 0);
    const proof = {
      ...saved,
      schemaVersion: "np.community-operations-pilot.v1",
      scope: "isolated-community-pilot",
      incidentId,
      incidentPath: incidentPage,
      reports: reports.length,
      reportEventId: reportEvidence.eventId,
      reportResolvedAt: dismissedAt,
      openedNotifications,
      ...(workerJobs && { workerJobs }),
      quarantine,
      restore,
      verification: {
        removedFromPublicComments: true,
        restoredToPublicComments: true,
        providerCalls: 0,
      },
    };
    function verifyHandoff(existing: Record<string, unknown>) {
      for (const [key, value] of Object.entries(proof))
        assert.deepEqual(existing[key], value, "The handoff differs from retained evidence.");
      assert.deepEqual(existing.workerJobs, workerJobs);
    }
    if (previousHandoff) {
      verifyHandoff(previousHandoff);
      console.log("Verified the existing handoff and public restoration.");
    } else {
      const dailyReport = await readPilotDailyReport(siteId, origin, (path) =>
        request(path, requester),
      );
      try {
        await saveReceipt("operations-handoff.json", {
          ...proof,
          dailyReport,
          nextAction:
            "Run shift-summary.ts with this receipt directory to review recorded follow-ups. Use --live to compare the current daily report and --close at shift end to save the next comparison baseline. " +
            (dailyReport.state === "available"
              ? "Review the two verified decisions in Agent Studio. Open the current daily report to choose an unanswered question. Run journey.ts answer with this receipt directory, its question path and a reply file. Use journey.ts check-question with a saved question link to check for an existing answer. Use journey.ts check-report with a saved report link to look up its current status. To dismiss one, run journey.ts dismiss-report with this receipt directory and the selected report path. To recheck a delayed queue, run journey.ts check-queue with this receipt directory and the selected Jobs link. Follow the report links to check sources with incomplete coverage."
              : "Review the two verified decisions in Agent Studio. Open the daily report path with a staff session to check remaining work."),
        });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        verifyHandoff(await readReceipt("operations-handoff.json"));
      }
      console.log(
        "Verified the recorded report's Incident and notification, both approvals and public restoration.",
      );
    }
  }
} finally {
  await shutdownBootstrap();
}
