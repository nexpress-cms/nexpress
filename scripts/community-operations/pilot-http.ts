import assert from "node:assert/strict";

export type Session = { cookie: string; csrf: string };

export function createPilotHttpClient(origin: string, password: string | undefined) {
  const { port } = new URL(origin);
  assert.ok(
    port && origin === `http://127.0.0.1:${port}`,
    "Expected the configured loopback pilot origin.",
  );
  const anonymous: Session = { cookie: "", csrf: "" };

  async function request(path: string, session = anonymous, body?: Record<string, unknown>) {
    assert.ok(path.startsWith("/") && !path.startsWith("//"));
    return fetch(`${origin}${path}`, {
      redirect: "error",
      method: body ? "POST" : "GET",
      headers: {
        cookie: session.cookie,
        "x-csrf-token": session.csrf,
        "content-type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
  }

  async function login(user: string, member: boolean): Promise<Session> {
    assert.ok(password, "Pilot login requires the configured fixture password.");
    const response = await request(member ? "/api/members/login" : "/api/auth/login", anonymous, {
      email: `${user}@example.test`,
      password,
    });
    assert.ok(response.ok, `Password login failed for the ${member ? "member" : "staff"} fixture.`);
    const csrfName = member ? "np-mb-csrf" : "np-csrf";
    const pairs = response.headers.getSetCookie().map((cookie) => cookie.split(";", 1)[0]);
    const csrf = pairs.find((pair) => pair.startsWith(`${csrfName}=`))?.slice(csrfName.length + 1);
    assert.ok(csrf, "Expected the app's CSRF cookie after password login.");
    return { cookie: pairs.join("; "), csrf };
  }

  return { request, login };
}
