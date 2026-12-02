import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { readRequesterDailyReport } from "./community-operations/daily-report.js";
import { checkPilotQuestion } from "./community-operations/question-check.js";
import { checkPilotReport } from "./community-operations/report-check.js";
import { checkPilotQueue } from "./community-operations/queue-follow-up.js";
import { createPilotHttpClient } from "./community-operations/pilot-http.js";

const script = fileURLToPath(new URL("./community-operations/shift-summary.ts", import.meta.url));
const run = promisify(execFile);
const deployment = { siteId: "default", origin: "http://127.0.0.1:3200", buildId: "local-build" };
const handoff = {
  ...deployment,
  schemaVersion: "np.community-operations-pilot.v1",
  scope: "isolated-community-pilot",
};
const asOf = "2026-12-01T09:00:00.000Z";
const later = "2026-12-01T09:30:00.000Z";
const firstId = "00000000-0000-4000-8000-000000000001";
const secondId = "00000000-0000-4000-8000-000000000002";
const queue = "content.afterSave";
const queueDir = `queue-follow-up-${queue}`;
const subject = { ...deployment, queue, href: `/admin/jobs?name=${queue}` };

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "np-shift-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return {
    dir,
    write: (name: string, value: unknown) => writeFile(join(dir, name), JSON.stringify(value)),
    summary: (liveOrigin?: string, mode: "--live" | "--close" = "--live") =>
      run(
        process.execPath,
        ["--import", import.meta.resolve("tsx"), script, dir, ...(liveOrigin ? [mode] : [])],
        {
          cwd: dir,
          env: {
            NODE_ENV: "test",
            ...(liveOrigin && {
              SITE_URL: liveOrigin,
              NP_COMMUNITY_OPERATIONS_PILOT: "1",
              NP_COMMUNITY_PILOT_PASSWORD: "test-fixture",
            }),
            PATH: process.env.PATH,
            ESBUILD_BINARY_PATH: process.env.ESBUILD_BINARY_PATH,
          },
        },
      ),
  };
}

async function serveReport(
  t: TestContext,
  dir: string,
  reply: () => { status: number; body: unknown },
  allowLogin = () => true,
) {
  const requests: string[] = [];
  const server = createServer((req, res) => {
    requests.push(`${req.method} ${req.url}`);
    if (req.method === "POST" && req.url === "/api/auth/login") {
      if (!allowLogin()) {
        res.writeHead(403).end();
        return;
      }
      res.setHeader("set-cookie", ["np-access=test-staff; HttpOnly", "np-csrf=test-csrf"]);
      res.end("{}");
    } else if (
      req.method === "GET" &&
      req.url === "/api/admin/ops/community-daily-report" &&
      req.headers.cookie === "np-access=test-staff; np-csrf=test-csrf"
    ) {
      const { status, body } = reply();
      res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    } else res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(
    () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  );
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const origin = `http://127.0.0.1:${address.port}`;
  await mkdir(join(dir, ".next"));
  await writeFile(join(dir, ".next/BUILD_ID"), deployment.buildId + "\n");
  return { origin, requests };
}

void test("a shift reads mixed historical outcomes and reservations without modifying private receipts", async (t) => {
  const { dir, write, summary } = await fixture(t);
  const question = `/boards/questions/${firstId}`;
  const other = `/boards/questions/${secondId}`;
  const report = `/admin/community/reports?reportId=${firstId}`;
  const snapshot = {
    state: "available",
    schemaVersion: "np.community-daily-ops.v1",
    siteId: deployment.siteId,
    asOf,
    cards: [
      {
        id: "questions",
        title: "Questions",
        description: "Sample",
        state: "partial",
        count: 3,
        items: [
          { href: question, label: "private title" },
          { href: other, label: "another private title" },
        ],
      },
      { id: "jobs", title: "Jobs", description: "", state: "unavailable", count: null },
    ],
  };
  await write("operations-handoff.json", {
    ...handoff,
    unansweredQuestionId: firstId,
    reportId: firstId,
    reportResolvedAt: asOf,
    dailyReport: snapshot,
  });
  await write("question-follow-up.json", {
    ...deployment,
    state: "verified",
    questionId: firstId,
    href: question,
    memberId: "test-member",
    replyId: "reply",
    before: { asOf, count: 1 },
    after: { asOf: later, count: 0 },
  });
  await write(`report-dismissal-${secondId}.json`, {
    ...deployment,
    state: "pending",
    reportId: secondId,
    action: "dismiss",
    requestedByUserId: "private-staff",
  });
  const dismissed = "00000000-0000-4000-8000-000000000003";
  await write(`report-dismissal-${dismissed}.json`, {
    ...deployment,
    state: "verified",
    reportId: dismissed,
    action: "dismiss",
    resolvedAt: later,
    resolvedByUserId: "private-staff",
  });
  await mkdir(join(dir, queueDir));
  const before = { asOf, count: 2, coverage: "complete" };
  await write(join(queueDir, "first.json"), {
    subject,
    before,
    checkedAt: asOf,
    state: "cleared",
    after: { asOf, count: 0, coverage: "complete" },
  });
  await write(join(queueDir, `${later.replaceAll(":", "-")}-${secondId}.json`), {
    subject,
    before,
    checkedAt: later,
    state: "unconfirmed",
    after: { asOf: null, count: null, coverage: "unavailable" },
  });
  const files = () => readdir(dir, { recursive: true }).then((entries) => entries.sort());
  const entries = await files();
  const contents = () =>
    Promise.all(
      entries
        .filter((name) => name.endsWith(".json"))
        .map((name) => readFile(join(dir, name), "utf8")),
    );
  const original = await contents();
  const { stdout, stderr } = await summary();
  assert.equal(stderr, "");
  const [needs, verified] = stdout.split("Verified outcomes");
  assert.ok(needs.includes(other) && needs.includes("no follow-up recorded"));
  assert.ok(needs.includes("questions: at least 3 (partial)"));
  assert.ok(needs.includes("dismissal pending verification · time unrecorded"));
  assert.ok(
    needs.includes(
      `unconfirmed · count unknown (unavailable) · report time unrecorded · checked at ${later}`,
    ),
  );
  assert.ok(
    verified.includes(question) && verified.includes(`reply verified · report at ${later}`),
  );
  assert.ok(verified.includes(report) && verified.includes(`resolved at ${asOf}`));
  assert.ok(
    verified.includes(`reportId=${dismissed}`) &&
      verified.includes(`dismissed · resolved at ${later}`),
  );
  assert.doesNotMatch(stdout, /private title|private-staff|cleared/);
  assert.deepEqual(await files(), entries);
  assert.deepEqual(await contents(), original);
});

void test("simultaneous conflicting queue checks and an unverified reply remain open; foreign evidence prevents a summary", async (t) => {
  const { dir, write, summary } = await fixture(t);
  await write("operations-handoff.json", { ...handoff, unansweredQuestionId: secondId });
  const pending = {
    ...deployment,
    state: "pending",
    questionId: firstId,
    href: `/boards/questions/${firstId}`,
    before: { count: 1, asOf },
    memberId: "test-member",
    bodyMd: "private reply",
  };
  const name = `question-follow-up-${firstId}.json`;
  await write(name, pending);
  await write(name + ".response", { ...pending, replyId: "returned-but-unverified" });
  await mkdir(join(dir, queueDir));
  const before = { count: 1, coverage: "complete", asOf };
  const clear = {
    subject,
    before,
    checkedAt: later,
    state: "cleared",
    after: { asOf: later, count: 0, coverage: "complete" },
  };
  await write(join(queueDir, "first.json"), clear);
  const cleared = (await summary()).stdout.split("Verified outcomes")[1];
  assert.ok(cleared.includes(`cleared · 0 delayed (complete) · report time ${later}`));
  await write(join(queueDir, `${later.replaceAll(":", "-")}-${firstId}.json`), {
    ...clear,
    state: "delayed",
    after: { asOf: later, count: 2, coverage: "partial" },
  });
  const { stdout } = await summary();
  assert.ok(stdout.includes(`conflicting checks at ${later}`));
  assert.ok(stdout.includes(`reply pending verification · report at ${asOf}`));
  assert.doesNotMatch(stdout, /private reply|returned-but-unverified/);
  assert.ok(stdout.includes("Verified outcomes\n  No recorded items"));
  await write(name, { ...pending, buildId: "foreign-private-build" });
  await assert.rejects(summary(), (err: Error & { stdout?: string; stderr?: string }) => {
    assert.equal(err.stdout, "");
    assert.ok(typeof err.stderr === "string" && err.stderr.includes(name));
    assert.doesNotMatch(err.stderr, /private reply|foreign-private-build/);
    return true;
  });
});

void test("a live shift compares one authenticated preview with recorded actions and keeps missing or unreadable work unconfirmed", async (t) => {
  const { dir, write, summary } = await fixture(t);
  const question = `/boards/questions/${firstId}`;
  const newQuestion = `/boards/questions/${secondId}`;
  const report = `/admin/community/reports?reportId=${secondId}`;
  const job = "/admin/jobs?name=content.afterDelete";
  const card = (id: string, href: string) => ({
    id,
    title: id,
    description: "test card",
    state: "complete",
    count: 1,
    items: [{ href, label: "private label" }],
  });
  const baseline = {
    state: "available",
    schemaVersion: "np.community-daily-ops.v1",
    siteId: deployment.siteId,
    asOf,
    cards: [card("questions", question), card("reports", report), card("jobs", subject.href)],
  };
  const current = {
    ...baseline,
    asOf: later,
    cards: [
      { ...card("questions", newQuestion), count: 4 },
      card("reports", report),
      {
        ...card("jobs", job),
        state: "partial",
        count: 2,
        items: [{ href: job, label: "private label", count: 2 }],
      },
    ],
  };
  let response: unknown = current;
  let status = 200;
  const { origin, requests } = await serveReport(t, dir, () => ({ status, body: response }));
  const saved = {
    ...handoff,
    origin,
    dailyReport: baseline,
    unansweredQuestionId: firstId,
    reportId: secondId,
    reportResolvedAt: asOf,
  };
  await write("operations-handoff.json", saved);
  await write("question-follow-up.json", {
    ...deployment,
    origin,
    state: "pending",
    questionId: firstId,
    href: question,
    memberId: "member",
    bodyMd: "private body",
    before: { asOf, count: 1 },
  });
  const inputs = async () =>
    Promise.all(
      (await readdir(dir))
        .filter((name) => name.endsWith(".json"))
        .sort()
        .map(async (name) => [name, await readFile(join(dir, name), "utf8")]),
    );
  const original = await inputs();
  const fetchOnce = async () => {
    requests.length = 0;
    const { stdout, stderr } = await summary(origin);
    assert.equal(stderr, "");
    assert.deepEqual(requests, [
      "POST /api/auth/login",
      "GET /api/admin/ops/community-daily-report",
    ]);
    assert.doesNotMatch(stdout, /test-fixture|test-staff|private label|private body/);
    return stdout;
  };

  const [listed, needs] = (await fetchOnce()).split("Needs confirmation");
  assert.ok(
    listed.includes(`"${newQuestion}" — new to the preview`) &&
      listed.includes(`"${job}" — new to the preview · at least 2 delayed`),
  );
  assert.ok(
    listed.includes(
      `"${report}" — still listed · recheck previous outcome · recorded: dismissed at handoff`,
    ),
  );
  assert.ok(
    needs.includes(
      `"${question}" — absent from the current preview · recorded: reply pending verification`,
    ),
  );
  assert.ok(needs.includes("only 1 of 4") && needs.includes("partial coverage"));
  response = {
    ...current,
    cards: [
      current.cards[0],
      { ...current.cards[2], state: "unavailable", count: null, items: [] },
    ],
  };
  const limited = await fetchOnce();
  assert.ok(
    limited.includes(`"${report}" — card not included`) &&
      limited.includes(`"${subject.href}" — source unavailable`),
  );
  assert.ok(!limited.includes("Verified outcomes"));
  status = 403;
  response = { error: "private body" };
  const unavailable = await fetchOnce();
  assert.ok(
    unavailable.includes("Current report unavailable (HTTP 403)") &&
      unavailable.includes("recorded: dismissed at handoff"),
  );
  assert.doesNotMatch(
    unavailable,
    /new to the preview|Listed in current preview|Verified outcomes/,
  );
  status = 200;
  response = { ...current, siteId: "other-site" };
  assert.doesNotMatch(await fetchOnce(), /other-site|new to the preview|Listed in current preview/);
  response = { ...current, asOf: "2026-11-30T00:00:00Z" };
  assert.match(await fetchOnce(), /predates the handoff/);
  assert.deepEqual(await inputs(), original);
  response = current;
  await write("operations-handoff.json", { ...saved, dailyReport: { state: "unavailable" } });
  assert.ok(
    (await fetchOnce()).includes(`"${newQuestion}" — listed now; handoff preview unavailable`),
  );
  await write("operations-handoff.json", {
    ...saved,
    reportResolvedAt: "2026-12-01T10:00:00.000Z",
  });
  const [fresh, stale] = (await fetchOnce()).split("Needs confirmation");
  assert.ok(fresh.includes(newQuestion) && !fresh.includes(report));
  assert.ok(
    stale.includes(`"${report}" — report predates recorded evidence · recorded: dismissed`),
  );
  requests.length = 0;
  await writeFile(join(dir, ".next/BUILD_ID"), "other-build");
  await assert.rejects(summary(origin), /different build/);
  assert.deepEqual(requests, []);
});

void test("a shift close becomes the next comparison, and a failed or conflicting close preserves the last report", async (t) => {
  const { dir, write, summary } = await fixture(t);
  const first = `/boards/questions/${firstId}`;
  const second = `/boards/questions/${secondId}`;
  const snapshot = (at: string, links: string[]) => ({
    state: "available",
    schemaVersion: "np.community-daily-ops.v1",
    siteId: deployment.siteId,
    asOf: at,
    cards: [
      {
        id: "questions",
        title: "Questions",
        description: "",
        count: links.length,
        state: "complete",
        items: links.map((href) => ({ href, label: "private question title" })),
      },
      { id: "jobs", title: "Jobs", description: "", count: null, state: "unavailable" },
    ],
  });
  let body: unknown = snapshot(later, [first]);
  let status = 200;
  const { origin, requests } = await serveReport(t, dir, () => ({ status, body }));
  await write("operations-handoff.json", { ...handoff, origin, dailyReport: snapshot(asOf, []) });
  const original = await readFile(join(dir, "operations-handoff.json"), "utf8");
  const close = () => summary(origin, "--close");
  const closes = () =>
    readdir(dir).then((names) => names.filter((name) => name.startsWith("shift-close-")).sort());
  const [a, b] = await Promise.all([close(), close()]);
  assert.ok([a.stdout, b.stdout].some((line) => line.includes("Saved shift close")));
  assert.ok([a.stdout, b.stdout].some((line) => line.includes("Shift already closed")));
  assert.equal(
    requests.filter((req) => req === "GET /api/admin/ops/community-daily-report").length,
    2,
  );
  const [firstClose] = await closes();
  assert.deepEqual(await closes(), [firstClose]);
  assert.equal((await stat(join(dir, firstClose))).mode & 0o777, 0o600);
  const nextAt = "2026-12-01T10:00:00.000Z";
  body = snapshot(nextAt, [first, second]);
  const comparison = (await summary(origin)).stdout;
  assert.ok(comparison.includes(`Previous shift close at ${later}`));
  assert.ok(comparison.includes(`"${first}" — still listed`));
  assert.ok(comparison.includes(`"${second}" — new to the preview`));
  assert.doesNotMatch(comparison, /private question title/);
  assert.deepEqual(await closes(), [firstClose]);
  assert.match((await close()).stdout, /Saved shift close/);

  const saved = await closes();
  assert.equal(saved.length, 2);
  const contents = async () =>
    Promise.all((await closes()).map((name) => readFile(join(dir, name), "utf8")));
  const savedBytes = await contents();
  status = 503;
  await assert.rejects(close(), /No shift close saved/);
  status = 200;
  body = snapshot(asOf, []);
  await assert.rejects(close(), /predates recorded evidence/);
  body = snapshot(nextAt, []);
  await assert.rejects(close(), /different shift close already exists/);
  body = { ...snapshot(nextAt, []), siteId: "other" };
  await assert.rejects(close(), /No shift close saved/);
  const readable = snapshot("2026-12-01T11:00:00Z", [second]);
  body = {
    ...readable,
    cards: readable.cards.map((card) => ({ ...card, count: null, state: "unavailable" })),
  };
  await assert.rejects(close(), /No shift close saved/);
  assert.deepEqual(await closes(), saved);
  assert.deepEqual(await contents(), savedBytes);
  body = readable;
  const afterFailure = (await summary(origin)).stdout;
  assert.ok(afterFailure.includes(`Previous shift close at ${nextAt}`));
  assert.ok(
    afterFailure.includes(`"${second}" — still listed`) &&
      afterFailure.includes(`"${first}" — absent from the current preview`),
  );
  requests.length = 0;
  const offline = (await summary()).stdout;
  assert.ok(
    offline.includes(`Previous shift close at ${nextAt}`) &&
      offline.includes(first) &&
      offline.includes(second),
  );
  assert.ok(offline.includes("unavailable coverage at shift close"));
  assert.deepEqual(requests, []);
  assert.equal(await readFile(join(dir, "operations-handoff.json"), "utf8"), original);

  const foreign: unknown = JSON.parse(savedBytes[0]);
  assert.ok(foreign && typeof foreign === "object");
  await write(firstClose, { ...foreign, buildId: "foreign-build" });
  await assert.rejects(summary(origin), /invalid or mismatched receipt/);
  await assert.rejects(close(), /invalid or mismatched receipt/);
  assert.deepEqual(requests, []);
});

void test("a third shift carries earlier listings until a later verified outcome, and rechecks a recurring delay", async (t) => {
  const { dir, write, summary } = await fixture(t);
  const question = `/boards/questions/${firstId}`;
  const report = `/admin/community/reports?reportId=${firstId}`;
  const other = `/boards/questions/${secondId}`;
  const card = (id: string, hrefs: string[]) => ({
    id,
    title: id,
    description: "",
    state: "complete",
    count: hrefs.length,
    items: hrefs.map((href) => ({ href, label: "private title" })),
  });
  const snapshot = (at: string, cards: ReturnType<typeof card>[]) => ({
    schemaVersion: "np.community-daily-ops.v1",
    siteId: deployment.siteId,
    asOf: at,
    cards,
  });
  const first = snapshot(later, [
    card("questions", [question]),
    card("reports", [report]),
    {
      ...card("jobs", [subject.href]),
      count: 2,
      items: [{ href: subject.href, label: "content.afterSave (2)" }],
    },
  ]);
  const nextAt = "2026-12-01T10:00:00.000Z";
  const last = snapshot(nextAt, [
    { ...card("questions", [other]), count: 5 },
    { ...card("jobs", []), state: "partial" },
  ]);
  let body = first;
  let allowLogin = true;
  const { origin, requests } = await serveReport(
    t,
    dir,
    () => ({ status: 200, body }),
    () => allowLogin,
  );
  const initial = {
    ...handoff,
    origin,
    unansweredQuestionId: firstId,
    dailyReport: {
      state: "available",
      ...snapshot(asOf, [card("questions", []), card("jobs", [])]),
    },
  };
  await write("operations-handoff.json", initial);
  await summary(origin, "--close");
  body = last;
  await summary(origin, "--close");
  const subjects = new Map([
    [question, "reply verified"],
    [report, "dismissed"],
    [subject.href, "cleared"],
  ]);
  // The third operator opens the two saved closes before checking the current report.
  requests.length = 0;
  const offline = (await summary()).stdout;
  assert.deepEqual(requests, []);
  const [open] = offline.split("Verified outcomes");
  for (const href of subjects.keys()) {
    assert.ok(open.includes(`"${href}" — no follow-up recorded · last listed at ${later}`));
  }
  assert.ok(open.includes("questions: 5 (complete)") && open.includes("lists 1 of 5"));
  const live = (await summary(origin)).stdout;
  assert.ok(live.includes(`"${other}" — still listed`));
  const needs = live.split("Needs confirmation")[1];
  for (const href of subjects.keys()) {
    assert.ok(needs.split("\n").some((line) => line.includes(href) && line.includes(later)));
  }

  await write("question-follow-up.json", {
    ...deployment,
    origin,
    state: "verified",
    questionId: firstId,
    href: question,
    memberId: "member",
    replyId: "reply",
    after: { asOf: nextAt },
  });
  await write(`report-dismissal-${firstId}.json`, {
    ...deployment,
    origin,
    state: "verified",
    reportId: firstId,
    action: "dismiss",
    resolvedAt: nextAt,
    resolvedByUserId: "staff",
  });
  body = snapshot("2026-12-01T10:30:00.000Z", [
    card("questions", [other]),
    card("reports", []),
    card("jobs", []),
  ]);
  const client = createPilotHttpClient(origin, "test-fixture");
  const checkQueue = () =>
    checkPilotQueue({
      receipts: dir,
      siteId: deployment.siteId,
      origin,
      buildId: deployment.buildId,
      href: subject.href,
      siteJobQueues: [queue],
      handoff: initial,
      readReport: () => readRequesterDailyReport(deployment.siteId, origin, client),
    });
  const { result } = await checkQueue();
  assert.deepEqual(result.before, { asOf: later, count: 2, coverage: "complete" });
  assert.equal(result.state, "cleared");
  assert.equal(result.change, -2);
  for (const result of [await summary(), await summary(origin)]) {
    const [pending, outcomes] = result.stdout.split("Verified outcomes");
    for (const [href, outcome] of subjects) {
      assert.ok(!pending.includes(href));
      assert.ok(outcomes.split("\n").some((line) => line.includes(href) && line.includes(outcome)));
      assert.equal(result.stdout.split(href).length - 1, 1);
    }
  }

  allowLogin = false;
  requests.length = 0;
  const denied = await checkQueue();
  assert.equal(denied.result.state, "unconfirmed");
  assert.deepEqual(denied.result.after, { asOf: null, coverage: "unavailable", count: null });
  const failed = (await summary(origin)).stdout;
  assert.deepEqual(requests, ["POST /api/auth/login", "POST /api/auth/login"]);
  assert.doesNotMatch(failed, /Verified outcomes/);
  const pending = failed.split("Needs confirmation")[1];
  for (const [href, outcome] of subjects) {
    assert.equal(failed.split(href).length - 1, 1);
    const line = pending.split("\n").find((line) => line.includes(href));
    assert.ok(line?.includes(outcome) && line.includes("current report unavailable"));
  }
  assert.ok(pending.includes(denied.result.checkedAt) && pending.includes(result.checkedAt));
  allowLogin = true;
  assert.equal((await checkQueue()).result.state, "cleared");

  const again = "2026-12-01T11:00:00.000Z";
  body = snapshot(again, [card("questions", [other]), card("jobs", [subject.href])]);
  const reappeared = (await summary(origin)).stdout;
  assert.ok(
    reappeared.includes(`"${subject.href}" — new to the preview · recheck previous outcome`),
  );
  assert.equal(reappeared.split(subject.href).length - 1, 1);
  await summary(origin, "--close");
  const [recheck, outcomes] = (await summary()).stdout.split("Verified outcomes");
  const recurrence = recheck.split("\n").find((line) => line.includes(subject.href));
  assert.ok(recurrence?.includes(again) && recurrence.includes("recheck previous outcome"));
  assert.ok(!outcomes.includes(subject.href));
  assert.doesNotMatch(reappeared, /private title/);
});

void test("read-only checks distinguish open, unreadable and externally resolved carried reports", async (t) => {
  const { dir, write, summary } = await fixture(t);
  const href = `/admin/community/reports?reportId=${firstId}`;
  const closeName = `shift-close-${Date.parse(asOf)}.json`;
  const close = {
    ...deployment,
    schemaVersion: "np.community-shift-close.v1",
    dailyReport: {
      state: "available",
      schemaVersion: "np.community-daily-ops.v1",
      siteId: deployment.siteId,
      asOf,
      cards: [
        { id: "questions", title: "", description: "", state: "unavailable", count: null },
        { id: "jobs", title: "", description: "", state: "unavailable", count: null },
        {
          id: "reports",
          title: "",
          description: "",
          state: "complete",
          count: 1,
          items: [{ href, label: "private label" }],
        },
      ],
    },
  };
  await write("operations-handoff.json", handoff);
  await write(closeName, close);
  const open = {
    id: firstId,
    siteId: deployment.siteId,
    createdAt: asOf,
    reporterId: "private-reporter",
    targetId: "private-target",
    targetType: "comment",
    reason: "private reason",
    resolution: null,
    resolvedAt: null,
    resolvedByUserId: null,
    resolvedByMemberId: null,
  };
  const args = { ...deployment, receipts: dir, reportId: firstId, handoff };
  const readRow = () => Promise.resolve(open);
  const selected = await checkPilotReport({ ...args, readRow });
  assert.ok(!selected.verified && selected.detail.includes("awaiting moderation"));
  const pending = (await summary()).stdout.split("Verified outcomes")[0];
  assert.ok(pending.includes(href) && pending.includes("awaiting moderation"));

  for (const readRow of [
    () => Promise.reject(new Error("private server error")),
    () => Promise.resolve({ ...open, siteId: "different-site" }),
    () => Promise.resolve({ ...open, id: secondId }),
  ]) {
    const check = await checkPilotReport({ ...args, readRow });
    assert.ok(!check.verified && check.detail.includes("unconfirmed"));
  }
  assert.ok(
    (await summary()).stdout.split("Verified outcomes")[0].includes("report status unconfirmed"),
  );

  const resolved = {
    ...open,
    resolvedAt: later,
    resolution: "hide-comment" as const,
    resolvedByUserId: "other-staff",
  };
  const reservation = {
    ...deployment,
    reportId: firstId,
    state: "pending",
    action: "dismiss",
    requestedByUserId: "original-staff",
  };
  await write(`report-dismissal-${firstId}.json`, reservation);
  for (let pass = 0; pass < 2; pass++) {
    await checkPilotReport({ ...args, readRow: () => Promise.resolve(resolved) });
    const { stdout } = await summary();
    const [pending, verified] = stdout.split("Verified outcomes");
    assert.ok(
      !pending.includes(href) &&
        verified.includes(`resolved (hide-comment) · resolved at ${later}`),
    );
    assert.equal(stdout.split(href).length - 1, 1);
  }

  let reads = 0;
  const counted = () => {
    reads++;
    return readRow();
  };
  await assert.rejects(
    checkPilotReport({ ...args, reportId: secondId, readRow: counted }),
    /Select a report/,
  );
  await write(`report-dismissal-${secondId}.json`, { ...reservation, reportId: secondId });
  const reserved = await checkPilotReport({
    ...args,
    reportId: secondId,
    readRow: () => Promise.resolve({ ...open, id: secondId }),
  });
  assert.ok(reserved.detail.includes("awaiting moderation"));
  await write(closeName, { ...close, buildId: "foreign-build" });
  await assert.rejects(
    checkPilotReport({ ...args, readRow: counted }),
    /invalid or mismatched receipt/,
  );
  assert.equal(reads, 0);
  for (const name of (await readdir(dir)).filter((name) => name.startsWith("report-check-"))) {
    assert.equal((await stat(join(dir, name))).mode & 0o777, 0o600);
    assert.doesNotMatch(
      await readFile(join(dir, name), "utf8"),
      /private|other-staff|different-site|original-staff/,
    );
  }
});

void test("a carried question follows public replies and official answers independently of a pilot submission", async (t) => {
  const { dir, write, summary } = await fixture(t);
  const href = `/boards/questions/${firstId}`;
  const close = {
    ...deployment,
    schemaVersion: "np.community-shift-close.v1",
    dailyReport: {
      siteId: deployment.siteId,
      state: "available",
      schemaVersion: "np.community-daily-ops.v1",
      asOf,
      cards: [
        {
          id: "questions",
          title: "",
          description: "",
          state: "partial",
          count: 4,
          items: [{ href, label: "private title" }],
        },
        { id: "jobs", title: "", description: "", state: "unavailable", count: null },
      ],
    },
  };
  await write("operations-handoff.json", handoff);
  const closeName = `shift-close-${Date.parse(asOf)}.json`;
  await write(closeName, close);
  const document = {
    siteId: deployment.siteId,
    status: "published",
    audience: "public",
    visibility: "public",
  };
  const post = {
    ...document,
    id: firstId,
    board: secondId,
    answeredAt: null,
    moderationHidden: false,
  };
  const board = { ...document, id: secondId, slug: "questions" };
  const reply = {
    id: "reply",
    siteId: deployment.siteId,
    targetId: firstId,
    targetType: "forum-posts",
    parentId: null,
    status: "visible" as const,
    createdAt: asOf,
    hiddenReason: null,
    hiddenByUserId: null,
    hiddenByMemberId: null,
    editedAt: null,
    memberId: "other-member",
    bodyMd: "private reply",
    bodyHtml: "private reply",
    reactions: { counts: {}, mine: [] },
    author: null,
  };
  const empty = {
    comments: [],
    offset: 0,
    limit: 1,
    totalDocs: 0,
    hasNextPage: false,
    hasPrevPage: false,
  };
  let reads = 0;
  const args = {
    ...deployment,
    receipts: dir,
    handoff,
    questionId: firstId,
    readDocument: (collection: "forum-posts" | "forum-boards", id: string) => {
      reads++;
      const doc = collection === "forum-posts" ? post : board;
      assert.equal(id, doc.id);
      return Promise.resolve(doc);
    },
    readComments: () => Promise.resolve(empty),
  };
  await assert.rejects(checkPilotQuestion({ ...args, questionId: secondId }), /Select a question/);
  assert.equal(reads, 0);
  assert.match((await checkPilotQuestion(args)).detail, /awaiting a reply/);
  assert.ok((await summary()).stdout.split("Verified outcomes")[0].includes(href));

  // Another member can answer even when our own reply submission is still pending.
  await write(`question-follow-up-${firstId}.json`, {
    ...deployment,
    questionId: firstId,
    href,
    state: "pending",
    memberId: "pilot-member",
    before: { asOf },
  });
  await rm(join(dir, closeName)); // The saved reply reservation also identifies this question.
  const readComments = () => Promise.resolve({ ...empty, totalDocs: 1, comments: [reply] });
  for (let i = 0; i < 2; i++) {
    await checkPilotQuestion({ ...args, readComments });
    const { stdout } = await summary();
    assert.equal(stdout.split(href).length - 1, 1);
    assert.ok(stdout.split("Verified outcomes")[1].includes(`public reply at ${asOf}`));
    assert.match(stdout, /reply pending verification/);
  }
  const official = await checkPilotQuestion({
    ...args,
    readDocument: async (collection, id) => ({
      ...(await args.readDocument(collection, id)),
      answeredAt: later,
    }),
    readComments: () => {
      throw new Error("Official answers do not require a comment read");
    },
  });
  assert.ok(official.verified && official.detail.includes(`official answer at ${later}`));
  assert.match((await summary()).stdout, /official answer at/);

  const wrongComment = { ...reply, targetId: secondId };
  for (const changed of [
    { readComments: () => Promise.reject(new Error("private server error")) },
    { readComments: () => Promise.resolve({ ...empty, totalDocs: 1, comments: [wrongComment] }) },
    { readDocument: () => Promise.resolve({ ...post, siteId: "foreign" }) },
    { readDocument: () => Promise.resolve({ ...post, moderationHidden: true }) },
    {
      readDocument: (collection: string) =>
        Promise.resolve(collection === "forum-posts" ? post : { ...board, slug: "general" }),
    },
  ]) {
    assert.match((await checkPilotQuestion({ ...args, ...changed })).detail, /unconfirmed/);
  }
  const { stdout } = await summary();
  assert.equal(stdout.split(href).length - 1, 1);
  assert.ok(stdout.split("Verified outcomes")[0].includes("question status unconfirmed"));
  for (const name of (await readdir(dir)).filter((name) => name.startsWith("question-check-"))) {
    const path = join(dir, name);
    assert.equal((await stat(path)).mode & 0o777, 0o600);
    assert.doesNotMatch(await readFile(path, "utf8"), /private|member|server error/);
  }
  await write(closeName, { ...close, buildId: "foreign" });
  const previousReads = reads;
  await assert.rejects(checkPilotQuestion(args), /mismatched receipt/);
  assert.equal(reads, previousReads);
});
