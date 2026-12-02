import assert from "node:assert/strict";
import type { createPilotHttpClient } from "./pilot-http.js";

const path = "/api/admin/ops/community-daily-report";

function object(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value && typeof value === "object" && !Array.isArray(value));
}

function link(value: unknown, origin: string) {
  object(value);
  const { href, label } = value;
  assert.ok(typeof href === "string" && href.startsWith("/") && !href.startsWith("//"));
  assert.equal(new URL(href, origin).origin, origin);
  assert.ok(typeof label === "string");
  return { href, label };
}

function card(value: unknown, origin: string) {
  object(value);
  const { id, title, description, state, count, items } = value;
  assert.ok(id === "questions" || id === "reports" || id === "jobs");
  assert.ok(typeof title === "string" && typeof description === "string");
  if (state === "unavailable") assert.equal(count, null);
  else {
    assert.ok(state === "complete" || state === "partial");
    assert.ok(typeof count === "number" && Number.isSafeInteger(count) && count >= 0);
  }
  assert.ok(items === undefined || Array.isArray(items));
  return {
    id,
    title,
    description,
    state,
    count,
    ...(items && {
      items: items.map((item: unknown) => {
        object(item);
        assert.ok(item.time === undefined || typeof item.time === "string");
        const count = id === "jobs" ? item.count : undefined;
        assert.ok(
          count === undefined ||
            (typeof count === "number" && Number.isSafeInteger(count) && count > 0),
        );
        return {
          ...link(item, origin),
          ...(item.time !== undefined && { time: item.time }),
          ...(count !== undefined && { count }),
        };
      }),
    }),
    ...(value.link !== undefined && { link: link(value.link, origin) }),
  };
}

export function parsePilotDailyReport(data: unknown, siteId: string, origin: string) {
  object(data);
  const { schemaVersion, asOf } = data;
  assert.equal(schemaVersion, "np.community-daily-ops.v1");
  assert.equal(data.siteId, siteId);
  assert.ok(typeof asOf === "string" && Number.isFinite(Date.parse(asOf)));
  assert.ok(Array.isArray(data.cards));
  const cards = data.cards.map((entry: unknown) => card(entry, origin));
  const ids = new Set(cards.map(({ id }) => id));
  assert.ok(ids.has("questions") && ids.has("jobs") && ids.size === cards.length);
  return { state: "available", path, schemaVersion, siteId, asOf, cards } as const;
}

export async function readPilotDailyReport(
  siteId: string,
  origin: string,
  get: (path: string) => Promise<Response>,
) {
  // Even an older deployment or an expired staff session must retain the verified Incident.
  const unavailable = { state: "unavailable", path } as const;
  try {
    const response = await get(path);
    if (!response.ok) return { ...unavailable, httpStatus: response.status };
    const data: unknown = await response.json();
    return parsePilotDailyReport(data, siteId, origin);
  } catch {
    return unavailable;
  }
}

export function readRequesterDailyReport(
  siteId: string,
  origin: string,
  client: ReturnType<typeof createPilotHttpClient>,
) {
  return readPilotDailyReport(siteId, origin, async (path) =>
    client.request(path, await client.login("requester", false)),
  );
}
