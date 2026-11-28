import assert from "node:assert/strict";
import test from "node:test";
import { readPilotDailyReport } from "./community-operations/daily-report.js";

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
