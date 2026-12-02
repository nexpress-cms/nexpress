import {
  isAgentPreviewLaunchForm,
  readAgentPreviewLaunchForm,
  equalPreviewLaunchCsrfToken,
} from "../lib/agents/preview-launch-form";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { npCreateApiError } from "@nexpress/core/api-contract";
import { npAuthUuidPattern } from "@nexpress/core/auth-contract";
import type { NpAgentGuardianRouteFamilyV1 } from "@nexpress/core/agent-contract";

import {
  getOptionalRateLimiter,
  getRateLimiter,
  NpRateLimitContractError,
  npCheckRateLimit,
  npReadRateLimitRuntimeConfig,
  npRequireRateLimiterAdapter,
  type NpRateLimitDecision,
  type NpRateLimiterAdapter,
} from "@nexpress/core/rate-limit";

import { i18nConfig, isLocale } from "../i18n-config";

export interface NpProxyOptions {
  /** Adapter used by this proxy entrypoint; lifecycle remains caller-owned. */
  readonly rateLimiter: NpRateLimiterAdapter;
  /** Optional source installed in this proxy runtime. The host owns trusted
   * site/address resolution and initialization; application registries may differ. */
  readonly onRateLimited?: NpProxyRateLimitObserver;
  /** Explicit request enforcement in this proxy's runtime. Absence performs no Guardian work. */
  readonly onGuardianRequest?: NpProxyGuardianRequestGuard;
  /** Optional observation of this proxy's own final CSRF response; never downstream responses. */
  readonly onResponse?: NpProxyHttpResponseObserver;
}

export interface NpProxyGuardianRequestDenialV1 {
  schemaVersion: "np.agent-guardian-request-denial.v1";
  restrictionId: string;
  expiresAt: string;
}
export type NpProxyGuardianRequestGuard = (
  request: NextRequest,
) => Promise<NpProxyGuardianRequestDenialV1 | null>;

export type NpProxyRateLimitObserver = (input: {
  request: NextRequest;
  routeFamily: NpAgentGuardianRouteFamilyV1;
}) => void | Promise<void>;
export type NpProxyHttpResponseObserver = (input: {
  request: NextRequest;
  status: 403;
  routeFamily: NpAgentGuardianRouteFamilyV1;
}) => void | Promise<void>;

export type NpProxyHandler = (request: NextRequest) => Promise<NextResponse>;
const guardianRestrictionIdPattern = new RegExp(npAuthUuidPattern, "u");

/** Request latency stays bounded; the installed guard owns cancellation and in-flight limits. */
function boundedGuardianGuard(guard: NpProxyGuardianRequestGuard): NpProxyGuardianRequestGuard {
  return async (request) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const work = Promise.resolve().then(() => guard(request));
    try {
      return await Promise.race([
        work,
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), 500);
        }),
      ]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  };
}

// Environment is immutable for the lifetime of a Next server process.
// Parse once at module evaluation so malformed intent fails before the
// first request reaches an adapter.
const rateLimitRuntime = npReadRateLimitRuntimeConfig(process.env);

function rateLimitConfigurationError(path: string, message: string): never {
  throw new NpRateLimitContractError("Invalid proxy rate-limit configuration", [
    { code: "invariant", path, message },
  ]);
}

function resolveProxyRateLimiter(explicit?: NpRateLimiterAdapter): NpRateLimiterAdapter {
  const registered = explicit ?? getOptionalRateLimiter();

  if (rateLimitRuntime.adapter === "custom") {
    if (!registered) {
      rateLimitConfigurationError(
        "proxy.rateLimiter",
        "NP_RATE_LIMIT_ADAPTER=custom requires an adapter passed to npCreateProxy() or registered in this proxy runtime.",
      );
    }
    const validated = npRequireRateLimiterAdapter(registered);
    if (validated.kind === "memory") {
      rateLimitConfigurationError(
        "proxy.rateLimiter.kind",
        'must not be "memory" when NP_RATE_LIMIT_ADAPTER=custom.',
      );
    }
    return validated;
  }

  if (registered && registered.kind !== "memory") {
    rateLimitConfigurationError(
      "env.NP_RATE_LIMIT_ADAPTER",
      `must be "custom" when proxy adapter kind is "${registered.kind}".`,
    );
  }
  return registered ? npRequireRateLimiterAdapter(registered) : getRateLimiter();
}

function getSecurityHeaders(request: NextRequest): Record<string, string> {
  const isDev = process.env.NODE_ENV !== "production";
  const protocol = request.nextUrl.protocol === "https:" ? "wss:" : "ws:";

  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "0",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy": [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      `connect-src 'self'${isDev ? ` ${protocol}//${request.nextUrl.host}` : ""}`,
      "frame-ancestors 'none'",
    ].join("; "),
  };
}

const CSRF_SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Routes the proxy's auto-CSRF check skips. Each entry is a
 * deliberate decision, not an oversight:
 *
 *   - Pre-auth flows (login / register / refresh / password
 *     reset / email verify): the user has no np-csrf cookie
 *     yet, so a same-site CSRF check is meaningless. These
 *     routes have their own anti-replay (per-IP rate limit on
 *     /api/auth/*, single-use email tokens for reset / verify).
 *   - `/api/admin/setup`: first-boot wizard. The visitor doesn't
 *     have a session yet — that's literally what the route is for —
 *     so they can't have an np-csrf cookie either. The handler
 *     guards with the "no admin yet" precondition (409 once one
 *     exists) which is a strictly stronger gate than CSRF.
 *   - `/api/newsletter`: anonymous public subscribe form. Visitors
 *     who haven't authenticated have no np-csrf cookie; gating the
 *     submit on CSRF would 403 every fresh visitor. The route
 *     has its own per-IP rate limit (see RATE_LIMITS) to discourage
 *     subscribe-spam.
 *   - `/api/views`: anonymous daily-unique content view receipt. The
 *     first-party visitor cookie is HttpOnly and the handler persists only
 *     its hash; a per-IP rate limit bounds write amplification.
 *   - `/api/internal/*`: bearer-token auth via NP_SCHEDULER_TOKEN.
 *     No browser session involved.
 *   - `/api/plugins/<id>/<...>` for `<...>` other than the
 *     standard CRUD (`./route.ts`) and `actions/*`: the plugin
 *     proxy is for plugin-supplied endpoints (often webhooks
 *     with HMAC signatures), and plugins enforce their own
 *     authentication. The CRUD + actions endpoints are NOT in
 *     this list — they go through the standard CSRF check.
 *   - `/api/openapi.json`: read-only, but listed for clarity.
 *   - `/api/mcp` and Agent OAuth token/revoke: header/opaque-token
 *     authenticated machine endpoints. They never accept browser cookies as
 *     authority. The authorize POST deliberately remains CSRF-protected.
 */
const CSRF_EXEMPT_PATTERNS: readonly RegExp[] = [
  /^\/api\/auth\/(login|logout|register|forgot-password|reset-password|verify|refresh)$/,
  /^\/api\/members\/(login|logout|register|forgot-password|reset-password|verify|refresh)$/,
  /^\/api\/admin\/setup$/,
  /^\/api\/newsletter$/,
  /^\/api\/views$/,
  /^\/api\/mcp$/,
  /^\/api\/agent\/v1\/invocations$/,
  // Fixed Sentry callback verifies an HMAC over bounded original bytes; browser cookies are rejected.
  /^\/api\/agents\/security\/sentry$/,
  /^\/api\/agent-oauth\/(token|revoke)$/,
  /^\/api\/internal\//,
  // plugins/<id>/<segment>/... where <segment> != "actions" — the
  // catch-all proxy. plugins/<id> (CRUD) and plugins/<id>/actions/<id>
  // both require CSRF and don't match this pattern.
  /^\/api\/plugins\/[^/]+\/(?!actions(\/|$))/,
];

function isCsrfExempt(pathname: string): boolean {
  return CSRF_EXEMPT_PATTERNS.some((p) => p.test(pathname));
}

const RATE_LIMITS: Array<{
  pattern: RegExp;
  limit: number;
  windowMs: number;
  family: NpAgentGuardianRouteFamilyV1;
}> = [
  {
    pattern: /^\/api\/agents\/security\/sentry$/,
    limit: 30,
    windowMs: 60_000,
    family: "security-ingress",
  },
  { pattern: /^\/api\/mcp$/, limit: 120, windowMs: 60_000, family: "mcp" },
  {
    pattern: /^\/api\/agent-oauth\/(authorize|token|revoke)$/,
    limit: 30,
    windowMs: 60_000,
    family: "agent-oauth",
  },
  { pattern: /^\/api\/auth\//, limit: 10, windowMs: 60_000, family: "staff-auth" },
  { pattern: /^\/api\/media\/upload/, limit: 20, windowMs: 60_000, family: "media-upload" },
  { pattern: /^\/api\/import/, limit: 5, windowMs: 60_000, family: "import" },
  { pattern: /^\/api\/collections\//, limit: 100, windowMs: 60_000, family: "collections" },
  // The plugin proxy catch-all (`/api/plugins/<id>/<...>` for paths
  // other than the CRUD route and `actions/*`) is exempt from CSRF
  // and frequently exposes webhook / public surfaces. Plugins
  // enforce their own auth, so the framework's default needs to be
  // tighter than the staff-session paths above (#316). 30 req/min/IP
  // is a sane upper bound for typical webhook / health-check traffic;
  // plugins that need more should rate-limit inside their handler.
  {
    pattern: /^\/api\/plugins\/[^/]+\/(?!actions(\/|$))/,
    limit: 30,
    windowMs: 60_000,
    family: "plugin-public",
  },
  // CRUD on the plugin metadata + plugin actions stay on the staff-
  // session limit (these go through requireAuth, so the IP bucket is
  // belt-and-braces to the session).
  { pattern: /^\/api\/plugins(?:\/|$)/, limit: 60, windowMs: 60_000, family: "plugins" },
  { pattern: /^\/api\/users(?:\/|$)/, limit: 30, windowMs: 60_000, family: "users" },
  { pattern: /^\/api\/search(?:\/|$)/, limit: 60, windowMs: 60_000, family: "search" },
  // Member-side report submissions — keep tight to discourage report-spam.
  { pattern: /^\/api\/reports(?:\/|$)/, limit: 10, windowMs: 60_000, family: "reports" },
  // Newsletter subscribe — anonymous public form, no CSRF gate, so the
  // IP bucket is the only floor against subscribe-spam. Keep tight.
  { pattern: /^\/api\/newsletter$/, limit: 5, windowMs: 60_000, family: "newsletter" },
  // Each community SSE request remains open for up to 25 seconds. Bound
  // connection starts per IP while leaving enough room for normal automatic
  // reconnects across several tabs or users behind one shared address.
  {
    pattern: /^\/api\/community\/events$/,
    limit: 60,
    windowMs: 60_000,
    family: "community-events",
  },
  { pattern: /^\/api\/views$/, limit: 120, windowMs: 60_000, family: "views" },
  // Phase 20.1 — job actions that do real work or bulk fan-out get
  // tighter limits than the general /api/admin/ bucket. Each
  // retry-all call fires up to 200 retries; enqueue runs an
  // arbitrary registered handler. List these ABOVE the general
  // rule below — first-match wins in checkRequestRateLimit.
  {
    pattern: /^\/api\/admin\/jobs\/retry-all/,
    limit: 5,
    windowMs: 60_000,
    family: "jobs-retry-all",
  },
  { pattern: /^\/api\/admin\/jobs\/enqueue/, limit: 10, windowMs: 60_000, family: "jobs-enqueue" },
  {
    pattern: /^\/api\/admin\/jobs\/[^/]+\/retry/,
    limit: 30,
    windowMs: 60_000,
    family: "job-retry",
  },
  // Staff moderation surface (queue browsing, action buttons in admin).
  { pattern: /^\/api\/admin\//, limit: 60, windowMs: 60_000, family: "admin" },
  // Bearer-token-protected cron triggers. Rate-limit on top of the token so
  // a leaked token can't be used to DoS the DB (e.g. reindex in a loop).
  { pattern: /^\/api\/internal\//, limit: 10, windowMs: 60_000, family: "internal" },
];

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

async function checkRequestRateLimit(
  ip: string,
  path: string,
  rateLimiter?: NpRateLimiterAdapter,
): Promise<{ decision: NpRateLimitDecision; routeFamily: NpAgentGuardianRouteFamilyV1 } | null> {
  const rule = RATE_LIMITS.find((r) => r.pattern.test(path));
  if (!rule) return null;

  // Input, adapter, and result all cross the canonical core
  // contract before the proxy trusts the decision or emits a
  // Retry-After header.
  const key = `${ip}:${rule.pattern.source}`;
  const decision = await npCheckRateLimit(
    { key, limit: rule.limit, windowMs: rule.windowMs },
    resolveProxyRateLimiter(rateLimiter),
  );
  return { decision, routeFamily: rule.family };
}

/**
 * Phase 12.2 — pull the requested locale out of the URL path.
 *
 * `/ko/about` → "ko" + "/about"
 * `/about`    → defaultLocale + "/about"
 *
 * Admin / API / static asset paths skip i18n entirely (they're
 * locale-agnostic) so site visitors hitting `/admin` don't get
 * unnecessary cookie reads or redirects.
 */
function resolveSiteLocale(pathname: string): {
  locale: string;
  rewrite: string | null;
} {
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/_next/") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/feed.xml"
  ) {
    return { locale: i18nConfig.defaultLocale, rewrite: null };
  }
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];
  if (first && isLocale(first)) {
    return { locale: first, rewrite: null };
  }
  return { locale: i18nConfig.defaultLocale, rewrite: null };
}

async function runProxy(
  request: NextRequest,
  rateLimiter?: NpRateLimiterAdapter,
  onRateLimited?: NpProxyRateLimitObserver,
  onGuardianRequest?: NpProxyGuardianRequestGuard,
  onResponse?: NpProxyHttpResponseObserver,
) {
  const { pathname } = request.nextUrl;
  const securityHeaders = getSecurityHeaders(request);

  if (pathname.startsWith("/api/")) {
    if (onGuardianRequest) {
      try {
        const denial = await onGuardianRequest(request);
        const remaining = denial ? Date.parse(denial.expiresAt) - Date.now() : 0;
        if (
          denial &&
          Object.getPrototypeOf(denial) === Object.prototype &&
          Object.keys(denial).length === 3 &&
          denial.schemaVersion === "np.agent-guardian-request-denial.v1" &&
          guardianRestrictionIdPattern.test(denial.restrictionId) &&
          Number.isFinite(remaining) &&
          remaining > 0 &&
          remaining <= 3_600_000 &&
          new Date(denial.expiresAt).toISOString() === denial.expiresAt
        )
          return NextResponse.json(npCreateApiError("RATE_LIMITED", "Too many requests", 429), {
            status: 429,
            headers: { ...securityHeaders, "Retry-After": Math.ceil(remaining / 1000).toString() },
          });
      } catch {
        // Unavailable or malformed Guardian evidence falls back to existing controls.
      }
    }
    const ip = getClientIp(request);
    const result = await checkRequestRateLimit(ip, pathname, rateLimiter);

    if (result?.decision.limited) {
      if (onRateLimited) {
        try {
          await onRateLimited({ request, routeFamily: result.routeFamily });
        } catch {
          // Observation must never change an enforcement decision or retry it.
        }
      }
      return NextResponse.json(npCreateApiError("RATE_LIMITED", "Too many requests", 429), {
        status: 429,
        headers: {
          ...securityHeaders,
          "Retry-After": result.decision.retryAfterSeconds.toString(),
        },
      });
    }

    // #281 — auto-CSRF for /api/* mutations. Until this guard
    // landed, every state-changing handler had to remember to
    // call `requireCsrf(request)`; a missed line passed code
    // review and tests silently and shipped without the check.
    // Now that this proxy is the single enforcement point, the
    // per-handler calls have been removed. The list of exempt
    // patterns is deliberately small and explicit — pre-auth
    // flows that have no np-csrf cookie yet, scheduler-token-
    // authenticated internals, and the plugin proxy where
    // plugins handle their own auth.
    if (!CSRF_SAFE_METHODS.has(request.method) && !isCsrfExempt(pathname)) {
      const headerToken = request.headers.get("x-csrf-token");
      const staffCookie = request.cookies.get("np-csrf")?.value;
      const memberCookie = request.cookies.get("np-mb-csrf")?.value;
      // Either staff or member CSRF cookie can satisfy the check —
      // proxy doesn't know which lane the request is on, and the
      // per-handler auth still enforces the right session shape.
      // Header must be non-empty; a `undefined === undefined` slip
      // would let cookieless requests pass.
      let formOk = false;
      if (isAgentPreviewLaunchForm(request)) {
        try {
          const form = await readAgentPreviewLaunchForm(request.clone());
          formOk = equalPreviewLaunchCsrfToken(staffCookie, form.csrfToken);
        } catch {
          /* A malformed native launch remains CSRF denied. */
        }
      }
      const ok = isAgentPreviewLaunchForm(request)
        ? formOk
        : Boolean(
            headerToken &&
            ((staffCookie && staffCookie === headerToken) ||
              (memberCookie && memberCookie === headerToken)),
          );
      if (!ok) {
        const response = NextResponse.json(
          npCreateApiError("CSRF_INVALID", "Invalid CSRF token", 403),
          {
            status: 403,
            headers: securityHeaders,
          },
        );
        const routeFamily =
          RATE_LIMITS.find((rule) => rule.pattern.test(pathname))?.family ??
          (/^\/api\/members(?:\/|$)/u.test(pathname) ? "member-auth" : null);
        if (onResponse && routeFamily) {
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            await Promise.race([
              Promise.resolve(onResponse({ request, status: 403, routeFamily })),
              new Promise<void>((resolve) => {
                timer = setTimeout(resolve, 750);
              }),
            ]);
          } catch {
            // Observation cannot change or retry the completed CSRF decision.
          } finally {
            if (timer) clearTimeout(timer);
          }
        }
        return response;
      }
    }
  }

  // Phase 12.2 — propagate the resolved locale to server
  // components via a request header. Server components can read
  // it via `headers().get("x-np-locale")` without re-parsing the
  // pathname themselves.
  const { locale } = resolveSiteLocale(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-np-locale", locale);
  requestHeaders.set("x-np-pathname", pathname);

  // Phase 15.1 — propagate the request host so the server-side
  // site resolver can map it to a site id. The DB lookup
  // happens lazily in the resolver (cached per request); the
  // middleware just forwards the raw value.
  const host = request.headers.get("host") ?? request.headers.get("x-forwarded-host");
  if (host) {
    requestHeaders.set("x-np-host", host);
  }

  // Phase 15.6 — admin context override. The site-picker UI
  // sets this cookie when an admin (typically a super-admin)
  // chooses which tenant to operate on. The bootstrap's resolver reads
  // `x-np-admin-site` BEFORE x-np-host, so the cookie wins inside the admin
  // area and the staff-only media library and Shop Studio actions it calls. Public attachment
  // downloads remain host-scoped. Validation that the user is
  // ALLOWED to operate on this site happens at the resolver
  // layer in core, not here — the middleware just forwards.
  const adminSite = request.cookies.get("np-admin-site")?.value;
  const isAdminMediaPath =
    pathname === "/api/media" ||
    pathname === "/api/media/upload" ||
    pathname.startsWith("/api/media/folders/") ||
    pathname === "/api/media/folders" ||
    /^\/api\/media\/[0-9a-f-]+$/u.test(pathname);
  // Shop's action dispatcher authenticates staff with admin.manage, including the
  // tables opened from Studio. Catalog, cart and member API routes stay host-scoped.
  const isShopStaffAction =
    request.method === "POST" && /^\/api\/plugins\/shop\/actions\/[^/]+\/?$/u.test(pathname);
  if (
    adminSite &&
    (pathname.startsWith("/admin") ||
      pathname.startsWith("/api/admin") ||
      isAdminMediaPath ||
      isShopStaffAction)
  ) {
    requestHeaders.set("x-np-admin-site", adminSite);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  // Phase 14.2 — cache + vary annotations.
  // - /admin and /api/admin: hard no-store so a misconfigured
  //   reverse proxy can't accidentally cache an admin's
  //   dashboard / API response and serve it to another user.
  // - /api/auth, /api/members, /api/identities: same — they
  //   carry session-derived data.
  // - Public site: Vary on Cookie + Accept-Language so a CDN
  //   doesn't cache a logged-in user's page and serve it to
  //   an anonymous visitor (or vice versa). Routes that opt
  //   into ISR set their own Cache-Control which overrides
  //   this default.
  const isPrivateRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/members") ||
    pathname.startsWith("/api/identities") ||
    pathname.startsWith("/api/users");
  if (isPrivateRoute) {
    response.headers.set("Cache-Control", "private, no-store, must-revalidate");
  } else if (!pathname.startsWith("/api/") && !pathname.startsWith("/_next/")) {
    // Public site routes — let the per-route Cache-Control
    // (set by sitemap.xml / feed.xml / etc.) win when present;
    // otherwise just declare what the response varies on.
    const existingVary = response.headers.get("Vary");
    const varyDirectives = new Set(
      (existingVary ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    );
    varyDirectives.add("Cookie");
    varyDirectives.add("Accept-Language");
    response.headers.set("Vary", [...varyDirectives].join(", "));
  }

  return response;
}

/** Default proxy using the current core registry or in-memory fallback. */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  return runProxy(request);
}

/**
 * Create a proxy whose adapter is installed in the proxy's own
 * execution entrypoint. Set `NP_RATE_LIMIT_ADAPTER=custom` when
 * using this path so doctor and startup safety see the same intent.
 */
export function npCreateProxy(options: NpProxyOptions): NpProxyHandler {
  const prototype =
    typeof options === "object" && options !== null ? Object.getPrototypeOf(options) : undefined;
  const keys =
    typeof options === "object" && options !== null && !Array.isArray(options)
      ? Object.keys(options)
      : [];
  if (
    typeof options !== "object" ||
    options === null ||
    Array.isArray(options) ||
    (prototype !== Object.prototype && prototype !== null) ||
    !keys.includes("rateLimiter") ||
    keys.some(
      (key) =>
        key !== "rateLimiter" &&
        key !== "onRateLimited" &&
        key !== "onGuardianRequest" &&
        key !== "onResponse",
    ) ||
    (keys.includes("onRateLimited") && typeof options.onRateLimited !== "function") ||
    (keys.includes("onGuardianRequest") && typeof options.onGuardianRequest !== "function") ||
    (keys.includes("onResponse") && typeof options.onResponse !== "function")
  ) {
    rateLimitConfigurationError(
      "proxy.options",
      "must be an exact { rateLimiter } object with optional onRateLimited, onGuardianRequest and onResponse functions.",
    );
  }
  const rateLimiter = npRequireRateLimiterAdapter(options.rateLimiter);
  const onRateLimited = options.onRateLimited;
  const onResponse = options.onResponse;
  const onGuardianRequest = options.onGuardianRequest
    ? boundedGuardianGuard(options.onGuardianRequest)
    : undefined;
  resolveProxyRateLimiter(rateLimiter);
  return (request) => runProxy(request, rateLimiter, onRateLimited, onGuardianRequest, onResponse);
}

export default proxy;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
