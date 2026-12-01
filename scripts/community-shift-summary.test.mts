import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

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
    summary: () =>
      run(process.execPath, ["--import", import.meta.resolve("tsx"), script, dir], {
        cwd: dir,
        env: {
          NODE_ENV: "test",
          PATH: process.env.PATH,
          ESBUILD_BINARY_PATH: process.env.ESBUILD_BINARY_PATH,
        },
      }),
  };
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
