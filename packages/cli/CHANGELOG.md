# create-nexpress

## 0.1.43

### Patch Changes

- 2ebfae0: Generate projects with the Shop operations page, community daily report endpoint and worker cache revalidation route. Pin the generated NexPress dependencies to 0.4.8.

## 0.1.42

### Patch Changes

- c5b4b3f: Generate new NexPress projects with the current templates and pin every `@nexpress/*` dependency to `0.4.7`.

## 0.1.41

### Patch Changes

- 307c4c1: Require Node.js 20.19.0 or newer across published packages and generated projects, align setup and diagnostics with that floor, and upgrade the WordPress HTML parser to its current entity decoder and dual-module package. Migration: upgrade the application runtime to Node.js 20.19.0 or newer before installing this NexPress release.

## 0.1.40

### Patch Changes

- 83423e2: Add a local-only `nexpress feedback` support report that exposes only installed NexPress versions, bounded runtime identifiers, and Doctor check IDs/states, then connect fresh scaffolds and the public feedback form to that redacted handoff.

## 0.1.39

### Patch Changes

- ae2cd03: Add provider-neutral cumulative payment-adjustment events that reconcile known
  refunds, safely compensate unknown single full reversals, block ambiguous
  partial adjustments, and expose exact Toss, Admin, Doctor, scaffold, and
  PostgreSQL coverage.
- ecfc274: Add optional provider-neutral pickup availability for exact parcel-aware
  outbound and same-item replacement shipments, with bounded one-hour PII-free
  window snapshots, revision-safe staff selection, unchanged pickup scheduling,
  Admin and Doctor diagnostics, cleanup, PostgreSQL coverage, and scaffold
  guidance.
- b2121ee: Add private Admin-managed Shop shipping policies with deterministic base rates, free-shipping thresholds, Korean destination and cart surcharges, external-adapter precedence, frozen order totals, diagnostics, generated schema, and scaffold guidance.
- 5e01252: Add automatic and coupon-based Shop promotions with deterministic discount snapshots, bounded usage reservations, Admin diagnostics, storefront controls, generated schema, and scaffold guidance.
- 9c0fc98: Add transaction-safe Shop inventory reservations for durable pending orders.
  Tracked product and variant quantities now subtract active PII-free holds at
  the cart and order boundary, concurrent orders serialize by product, and
  cancellation or timeout atomically releases reservations. Admin health,
  bounded recent rows, docs, scaffold guidance, and Postgres integration
  coverage expose the same contract without implying payment or on-hand stock
  decrement.
- 1ceb0bf: Let carrier adapters retrieve completed same-item replacement shipping labels
  through the existing transient, staff-audited label-read contract, with exact
  booking and exchange relationship validation before and after provider I/O.
- ae21784: Require owners to submit a new short-lived replacement delivery address for same-item exchanges under a revision-bound authority, audit direct-staff access before processing, delete private data at every lifecycle boundary, and expose the PII-free state across Admin, Doctor, skins, Storefront hooks, scaffolds, and documentation.
- b867ddc: Reuse one ordinary Forum board for optional Shop product inquiries. The
  independent packages now share a structural build-time bridge with signed live
  product context, existing Forum audience/moderation/attachment policy,
  staff-owned rich-text answers, author notifications, bounded Admin health,
  complete skin fallbacks, Storefront hooks, generated schema, and scaffold
  guidance without adding a parallel inquiry collection.
- 5197814: Reuse the exact carrier callback and bounded polling contracts for provider-booked same-item replacement tracking, with separate owner-visible state, Admin and Doctor diagnostics, cancellation safety, Storefront hooks, and updated scaffold guidance.
- 1b34745: Add bounded site-owned Shop carts for guests and members, including signed
  guest identity, revision-safe mutations, live product/variant quotes, cart
  skins, Admin health and cleanup, an hourly expiry task, and member identity on
  plugin API route requests. Checkout, payment, orders, and inventory reservation
  remain explicitly outside the contract.
- e116046: Add provider-neutral, authenticated, PII-free payment-dispute evidence with
  stable event/dispute identity, exact captured-payment matching, monotonic
  status, durable Admin/Doctor diagnostics, order-lifetime cleanup, and
  fail-closed fulfillment/refund/exchange provider effects without automatic
  commercial compensation. Normalize signed Stripe dispute
  created/updated/closed events only after an authoritative PaymentIntent read,
  and update Shop and scaffold guidance.
- 9cb5a22: Add a paired provider-neutral same-item exchange carrier booking and
  cancellation contract with durable idempotency and reconciliation, exact
  private-destination deletion, Admin and Doctor diagnostics, owner/theme hooks,
  PostgreSQL coverage, and generated-project guidance while retaining the manual
  exchange flow.
- 0756a3b: Add optional provider-neutral outbound and same-item replacement shipping-label
  purchase and atomic regeneration over stable shipment-keyed idempotency,
  durable PII-free reconciliation, transient label delivery, tracking closure,
  Admin and Doctor diagnostics, cleanup, PostgreSQL coverage, and generated
  project guidance.
- 559fb31: Add a durable PII-free Shop order-update timeline and bounded transactional
  member-inbox/email outbox across order, payment, fulfillment, delivery, return,
  and refund transitions. Recipient email stays in a maximum-24-hour private
  sidecar, Admin and Doctor expose only closed delivery health, and generated
  project guidance documents the at-least-once email boundary.
- 99a523b: Add an independent, read-only Shop packaging proposal adapter for exact outbound and replacement parcel snapshots, with revision-safe Admin actions, target-specific health diagnostics, scaffold guidance, and integration coverage.
- 79d8f1d: Add provider-neutral packing-status polling with exact PII-free requests,
  lease-safe cursor-fair reconciliation, bounded backoff, shared monotonic status
  evidence, Admin diagnostics, scheduled recovery, and scaffold guidance.
- 824d6e9: Add an optional authenticated raw packing-work status callback with exact PII-free event identities, conflict-safe receipts, monotonic evidence, Admin and Doctor diagnostics, and order-lifetime cleanup. Packed evidence stays separate from explicit shipment completion.
- 36efdb0: Reuse the provider-neutral carrier pickup capability for parcel-aware same-item
  replacement shipments with independent shipment-keyed state, exact
  booking/parcel/tracking validation, Admin and Doctor diagnostics, cleanup,
  scaffold guidance, and PostgreSQL coverage.
- 493ae13: Add optional provider-neutral return-postage quoting and revision-safe selection for approved returns, including short-lived private origins, immutable logistics snapshots, Shop UI and diagnostics, Storefront styling hooks, and scaffold guidance.
- a487b2f: Add one provider-neutral partial refund contract linked to a received physical
  return, including exact allocation, durable reconciliation, Admin and Doctor
  diagnostics, owner projection, Toss cancellation support, and scaffold guidance.
- 25f8112: Add an optional provider-neutral carrier tracking webhook contract with exact raw callback verification, idempotent PII-free receipts, monotonic owner-visible delivery state, Admin and Doctor diagnostics, scaffold guidance, and integration coverage.
- 33d4c85: Add member Shop wishlists over the shared site-scoped follow graph, including bounded batch state reads, complete Shop skin routes and actions, PII-free Admin diagnostics, independent Storefront styling, and scaffold guidance.
- 6857add: Add staff-designated quote-backed return-postage responsibility settlement with exact merchant absorption or customer refund deduction, durable reconciliation, Toss support, Admin/Doctor visibility, owner UI, Storefront hooks, and scaffold guidance.
- ebd0422: Atomically consume a checkout's exact source cart and let owners explicitly re-add current catalog items from resolved orders.
- 44cb5e7: Add exact owner-scoped durable pending Shop orders with atomic draft
  conversion, immutable commercial snapshots, separate short-lived private
  sidecars, bounded history and PII-free Admin diagnostics, revision-safe
  cancellation, 24-hour private-data deletion, and 365-day commercial cleanup.
  Payment success, inventory reservation, tax, shipping, fulfillment, and
  refunds remain explicitly outside the contract.
- 772f58b: Add paired provider-neutral Shop packing-work creation and cancellation over exact PII-free outbound and replacement parcel snapshots. Stable provider reconciliation, cancellation-dominant tombstones, exact carrier/tracking conflict handling, adapter-free local confirmation recovery—including exact external-effect reconciliation after the nominal commercial deadline—relationship-aware bounded Admin/Doctor health and retention, carrier consumption, and scaffold guidance share the durable contract.
  Core's generic plugin storage schema adds a sparse site/order lookup index so packing-work integrity checks stay index-backed without indexing unrelated K/V rows.
- d5ebd9b: Add provider-neutral, PII-free carrier tracking polling with persisted leases, cursor-fair scheduled batches, bounded retry backoff, audited manual reconciliation, and Admin/Doctor diagnostics, and update generated project guidance for the additive adapter capability.
- ef03370: Add independent one-shot member alerts when an exact Shop product or enabled
  variant catalog price falls below its captured same-currency baseline. Product
  hooks and bounded reconciliation share stable inbox dedupe, Admin and Doctor
  diagnostics, both Shop skins, Storefront hooks, and generated-project guidance.
- 9470eee: Add provider-neutral, owner-scoped Shop payment attempts with bounded public
  handoffs, server-side confirmation, exact stored-order matching, retry-safe
  provider failures, PII-free Admin diagnostics, and the existing atomic
  receipt/inventory transition. Ship the first Toss Payments v2 adapter with KRW
  browser initiation, secret-key idempotent confirmation, query-verified terminal
  webhooks, scaffold guidance, and complete tests and live documentation.
- b0b6c91: Add exact revision-safe parcel snapshots and an additive parcel-aware carrier
  booking v2 for provider-booked same-item Shop replacements, including Admin,
  Doctor, cleanup, scaffold guidance, and PostgreSQL coverage while preserving v1.
- 6b8cd26: Add the first-party Shop catalog and independent Storefront theme, including
  bounded product/category collections, exact integer-money and inventory
  contracts, public routes, skins, blocks, Admin metrics, scaffold defaults, and
  generated migrations. Text fields marked `unique` now receive a site-scoped
  database unique index, making product SKU uniqueness race-safe.
- 089f584: Add revision-safe PII-free fulfillment parcel snapshots with exact order-line allocations, audited Admin/Doctor diagnostics, commercial cleanup, and an additive parcel-aware carrier booking capability, and update generated project guidance.
- e2b1197: Add owner-scoped item-level Shop returns with audited staff decisions, receipt-time all-or-none inventory restoration, Admin/Doctor diagnostics, storefront intake, and scaffold guidance.
- 7088ce6: Add exact owner-scoped 24-hour Shop order drafts with revision-safe bounded
  customer and shipping details, private no-store APIs, complete skin and
  Storefront hooks, masked Admin/Doctor health, immediate cancellation deletion,
  and bounded expiry cleanup. Finalized orders, payment, inventory reservation,
  tax, and shipping calculation remain explicitly outside the contract.
- 4943aa2: Add exact owner-scoped Shop checkout intents with a fixed 15-minute lifetime,
  idempotent and capacity-bounded creation, live cart revalidation, cancellation,
  Admin health and cleanup, complete skin fallbacks, independent Storefront
  styling hooks, integration coverage, and scaffold guidance. Payment, orders,
  customer PII, and inventory reservation remain explicitly outside the contract.
- c7fbd4c: Add a provider-neutral, parcel-aware Shop carrier pickup scheduling and cancellation contract with durable reconciliation, Admin and Doctor diagnostics, scaffold guidance, and integration coverage.
- 8250b4b: Add an optional provider-neutral payment adapter with exact raw webhook verification, replay-bounded idempotent receipts, terminal paid or failed order transitions, atomic inventory consumption or release, PII-free Admin diagnostics, and updated Shop/scaffold guidance.
- f40a639: Add an optional provider-neutral Shop shipping quote adapter, revision-safe
  delivery method selection, PII-free commercial delivery snapshots, exact
  subtotal/shipping/total order money, payment and full-refund total matching,
  Storefront selection UI, PII-free Admin provider health, and a
  Doctor-verifiable diagnostic action. Refresh generated-project guidance for
  configuring the server-only adapter.
- a1a57a0: Add owner-scoped provider return logistics for approved Shop returns with paired create/cancel idempotency, drop-off or bounded pickup mode, maximum-24-hour private origin storage deleted after confirmation, transient return-label downloads, Admin/Doctor diagnostics, storefront UI, scaffold guidance, and PostgreSQL integration coverage.
- 2a700c3: Add an optional provider-neutral carrier shipment adapter with durable idempotent booking, resumable confirmation, atomic fulfillment/private-data completion, Admin and Doctor diagnostics, and generated-project guidance.
- d38d7d0: Add one received-return same-item replacement exchange contract with
  reservation-aware inventory, Admin operations and diagnostics, owner status and
  notifications, independent Storefront styling, and scaffold guidance.
- 190bd9c: Add independent member-owned one-shot Shop restock alerts with bounded reconciliation, preference-aware inbox delivery, Admin and Doctor diagnostics, complete skin/theme hooks, and scaffold guidance.
- 471fa8a: Extend the bundled Stripe adapter with exact received-return partial refunds
  and quote-backed merchant/customer return-postage settlement. Preserve the
  durable Shop refund UUID through Stripe idempotency and PII-free metadata,
  reconcile late retries through one bounded PaymentIntent refund-list read, and
  document and scaffold the expanded opt-in capability.
- e5489bb: Add the first-party Stripe PaymentIntent adapter with a Payment Element launcher, exact server-side confirmation, raw-body webhook signature verification, stable idempotent full refunds, and cumulative successful-refund reconciliation. Document and scaffold the opt-in Stripe keys without enabling payment by default.
- cc2bc2c: Add one exact verified-purchase product-review contract. Shipped member order
  lines receive short-lived signed eligibility, persist only one-way purchase
  keys, and support bounded ratings, text, photos, member edits/deletes, exact
  public aggregates, safe author projections, audited Admin hide/restore,
  runtime health, both Shop skins, and independent Storefront theme hooks. Fresh
  project guidance now includes the shipped-purchase review flow.
- e116046: Add provider-neutral shipping-label voiding for the exact current outbound or replacement label generation. Stable PII-free void identities, provider I/O outside transactions, durable confirmation and adapter-free local recovery, tracking-start closure, transient-read invalidation, replacement-cancellation ordering, Admin/Doctor diagnostics, commercial cleanup, scaffolds, and PostgreSQL coverage leave the carrier booking and pickup unchanged.
- 9e23204: Add an optional provider-neutral Shop additional-tax quote adapter, exact
  revision-safe and expiry-bounded requests, PII-free component snapshots,
  subtotal/shipping/tax/total invariants across orders, payment, and full
  refunds, owner-facing breakdowns, closed Admin health diagnostics, and
  generated-project configuration guidance.

## 0.1.38

### Patch Changes

- 375234b: Add the independent Korean community portal theme with dense article feeds,
  member surfaces, Korean starter content, responsive navigation, and optional
  forum enhancement through the plugin's public CSS variables and data hooks.
  Register the theme in the default app and fresh scaffold bundle.
- 375234b: Bound community realtime SSE admission and output queues per process and site,
  preserve exact resume cursors under backpressure, and expose capacity settings
  and live diagnostics through Doctor, Admin Health, ops status, OpenAPI, docs,
  and generated project environment guidance.
- 375234b: Add validated member attachments with board-specific forum policy, race-safe reference/deletion ownership, owner/public download authorization, exact client and OpenAPI contracts, generated app routes, and bundled skin support.
- 375234b: Add opt-in document reactions and privacy-preserving daily-unique views, one
  bounded batch engagement summary contract, forum list/detail metrics and
  recommendation UI, and a recent-popularity home feed. Include migration,
  OpenAPI, doctor, site cleanup, scaffold, theme hooks, and operator guidance.
- 375234b: Make the shared TypeScript base consumer-safe and ensure generated sites refresh collection code before checking or building clean clones.
- 375234b: Add explicit collection-owned public member activity with PII-free profile and
  exact document/comment page contracts, validated API and OpenAPI surfaces,
  prepared theme renderer props, forum opt-in, a complete community-theme view,
  comment anchors, and scaffolded route coverage.

  `GET /api/members/{handle}` now returns the exact profile fields directly;
  clients using the previous `{ member: ... }` wrapper should read those fields
  from the response root.

- 375234b: Add a site-scoped, PII-free community realtime invalidation contract for
  comments, document engagement, and member notifications. Events use a
  short-lived database outbox with monotonic resume ordering, exact SSE wires,
  bounded polling fallback, Doctor/OpenAPI/site-deletion coverage, and scaffolded
  route wrappers.
- 375234b: Raise vulnerable XML parsing dependencies to their patched floor and force newly scaffolded projects onto the safe Sharp/libvips release selected by NexPress Core.
- 375234b: Add exact per-site storage, document, and hourly job quotas with atomic enforcement, Admin and OpenAPI surfaces, operational diagnostics, and scaffold support.

## 0.1.37

### Patch Changes

- 32d9d37: Add the independent Korean community portal theme with dense article feeds,
  member surfaces, Korean starter content, responsive navigation, and optional
  forum enhancement through the plugin's public CSS variables and data hooks.
  Register the theme in the default app and fresh scaffold bundle.
- a9ef486: Bound community realtime SSE admission and output queues per process and site,
  preserve exact resume cursors under backpressure, and expose capacity settings
  and live diagnostics through Doctor, Admin Health, ops status, OpenAPI, docs,
  and generated project environment guidance.
- 1dadf0c: Add validated member attachments with board-specific forum policy, race-safe reference/deletion ownership, owner/public download authorization, exact client and OpenAPI contracts, generated app routes, and bundled skin support.
- d4e109e: Add opt-in document reactions and privacy-preserving daily-unique views, one
  bounded batch engagement summary contract, forum list/detail metrics and
  recommendation UI, and a recent-popularity home feed. Include migration,
  OpenAPI, doctor, site cleanup, scaffold, theme hooks, and operator guidance.
- 456d744: Make the shared TypeScript base consumer-safe and ensure generated sites refresh collection code before checking or building clean clones.
- 839f2f9: Add explicit collection-owned public member activity with PII-free profile and
  exact document/comment page contracts, validated API and OpenAPI surfaces,
  prepared theme renderer props, forum opt-in, a complete community-theme view,
  comment anchors, and scaffolded route coverage.

  `GET /api/members/{handle}` now returns the exact profile fields directly;
  clients using the previous `{ member: ... }` wrapper should read those fields
  from the response root.

- 184ae09: Add a site-scoped, PII-free community realtime invalidation contract for
  comments, document engagement, and member notifications. Events use a
  short-lived database outbox with monotonic resume ordering, exact SSE wires,
  bounded polling fallback, Doctor/OpenAPI/site-deletion coverage, and scaffolded
  route wrappers.
- 866abf5: Raise vulnerable XML parsing dependencies to their patched floor and force newly scaffolded projects onto the safe Sharp/libvips release selected by NexPress Core.
- 7ec1b9c: Add exact per-site storage, document, and hourly job quotas with atomic enforcement, Admin and OpenAPI surfaces, operational diagnostics, and scaffold support.

## 0.1.36

### Patch Changes

- 03d0c2c: Restore installable external package manifests for the translation adapters after their initial 0.4.0 registry bootstrap retained monorepo-only `workspace:*` dependency ranges.

## 0.1.35

### Patch Changes

- 120f83f: Add a bounded Admin translation interchange workflow for XLIFF 1.2 and Gettext
  PO. Editors can export one collection and locale pair, preview every
  create/update/skip, and explicitly confirm an import that reparses and
  revalidates the uploaded catalog before writing.
- fdcbfd3: Unify process bootstrap behind the exact `read`, `plugins`, `worker`, and
  `write` intents. Startup is race-safe, retryable, and fail-closed; terminal
  shutdown drains every owned resource in dependency order. Framework-only raw
  singleton wiring moves from the core root to `@nexpress/core/bootstrap`, while
  apps, workers, standalone scripts, generated code, and scaffolds use the same
  `createBootstrap()` contract.
- 1ff06a7: Unify cache invalidation behind one exact, awaitable runtime contract. App
  writes, collection and scheduled-publish workers, plugin cache APIs, Next path
  and tag invalidation, CDN purge adapters, Admin Health, ops execution, and
  cached theme/plugin fetch options now validate and report the same bounded
  request and result shapes. Bootstrap may own an injected CDN adapter and closes
  its optional lifecycle hook during terminal shutdown.
- 922c708: Unify collection storage, runtime, generated, Admin, REST, OpenAPI, and
  import/export document shapes behind an exact definition-derived contract.
  Collection reads now hydrate ordered child and hasMany rows, updates preserve
  omitted fields, `_status` is request-only, and malformed persistence or hook
  results fail closed with doctor and live-health diagnostics. Collection
  lifecycle after-hooks now run exactly once with the same hydrated document
  contract as plugin lifecycle hooks.

  Canonical slugs, bounded JSON write values, complete relation inventories, and
  safe unambiguous pagination/locale filters now fail at their earliest runtime
  boundary as part of the same contract.

- 080fcbf: Unify code-owned custom routes behind one exact, bounded definition and Admin
  wire contract. Generated sites now own a validated `npCustomRoutes` catalog;
  source-scoped registration atomically replaces stale HMR entries and rejects
  cross-source collisions. Admin route inventory, navigation autocomplete, the
  protected API, scaffold, and `routes.contract` doctor diagnostics consume the
  same static/dynamic path parser.
- 257b120: Unify transactional email messages, adapters, SMTP environment parsing,
  credential expirations, auth job payloads, web and worker delivery,
  diagnostics, and scaffold guidance behind one fail-closed runtime contract.
- 21d4748: Unify logger and error-reporter adapters under one exact runtime contract.
  Validate environment intent, adapter kinds, event/context shapes, async void
  results, child loggers, and shutdown hooks; contain adapter failures and expose
  them through Admin Health, doctor, and production readiness. Custom adapters
  now declare `kind`, scaffolds share one `src/lib/observability.ts` definition
  across web/worker/scripts, and worker shutdown flushes both adapters.
- 4cef9c8: Unify rate-limit runtime intent, adapter registration, requests, decisions,
  proxy injection, Redis replies, shutdown, startup safety, and doctor diagnostics
  behind one fail-closed contract.

  Custom adapters must now expose a canonical lowercase `kind` and return the
  required positive `retryAfterSeconds` field on every decision.

- 3eb1af7: Unify local, S3, and custom storage under one exact runtime and object
  contract. Validate configuration, safe keys, metadata, adapter kinds and
  results across bootstrap, media, health, doctor, setup, and ops; add the
  `@nexpress/core/storage` entry, custom bootstrap injection, and adapter
  teardown. Custom adapters now declare `kind`, return exact Web stream, URL,
  boolean, and void results, and may expose `shutdown()`.
- 288b5ee: Add Gettext PO content translation round-trips and move XLIFF onto the same
  format-neutral extraction and fail-closed application engine. Atomic strings,
  Lexical text, and schema-declared nested block props now share live source and
  routing validation across both interchange formats. Fresh scaffolds include
  ready-to-run `pnpm gettext` and `pnpm xliff` shims.
- 9ae479c: Harden Vercel standalone deploys for pnpm installs. `createNextConfig()`
  now traces sharp and the Linux `@img/sharp-*` native packages through
  pnpm's real `.pnpm/` store paths so Vercel functions include libvips at
  runtime, while generated projects declare `sharp` directly to keep the media
  runtime dependency explicit in production installs.
- cef1583: Unify background job names, built-in and custom payloads, pg-boss rows,
  schedules, worker heartbeats, logs, Admin API responses, ops reporting, and
  doctor diagnostics behind one fail-closed runtime contract.
- c0a7da6: Complete the multi-site runtime contract with persisted request-role projection,
  capability-based site authorization, exact site and membership validation,
  fail-closed doctor diagnostics, and atomic deletion across every site-scoped table
  and collection-owned revision/media-reference row. Server helpers are also
  available from the new `@nexpress/core/sites` domain subpath.
- 8cb026a: Validate plugin API route definitions and handler results, share their typed request/response contract across core and the SDK, support bodyless HEAD dispatch for GET routes, and teach plugin doctor and new scaffolds the canonical static-route rules.

## 0.1.34

### Patch Changes

- 64c6c7e: Add background WordPress import runs with admin progress polling, run history, and worker execution for Apply.
- b7284a9: Add an admin WordPress import screen with WXR preview/apply controls and a shared app API route.
- c941aae: Add first-deploy launch handoffs to deploy plans so generated projects show the
  host-specific starting URL or command before the migration, preflight, release,
  and verification gates.
- edd80bd: Clarify the Vercel migration path in deploy plans and scaffolded ops docs. The
  guidance now calls out that sensitive Vercel env values are not a reliable
  local migration source, and points operators toward CI, the Vercel build
  command, or another trusted shell where production `DATABASE_URL` is already
  injected.
- a66141f: Add a local theme authoring path with `nexpress create theme`, workspace-theme registration support in `theme add`, and fresh-scaffold `packages/themes/*` workspace coverage.
- ffee334: Harden admin WordPress import background runs with worker status guidance, stale-run cleanup, and real pg-boss pickup coverage.

## 0.1.33

### Patch Changes

- 48288ca: Route app and scaffold builds through a NexPress build guard that fails on Turbopack standalone root-trace warnings.

## 0.1.32

### Patch Changes

- 4fd3bf8: Add an admin Ops overview that combines Health, Readiness, Jobs, Storage, and
  Plugins into one operator queue, upgrade the Health page with copyable
  remediation commands and JSON evidence, and scaffold the matching route
  wrappers in new projects.
- 1124b14: Add read-only admin ops evidence endpoints for jobs, storage, and runtime plugins, and surface them from the Admin Ops cockpit.
- b7cf702: Add an admin Readiness surface that gathers deploy, migration, backup, storage,
  jobs, and plugin ops evidence from the existing CLI core checks, and scaffold the
  matching route wrappers in new projects.
- 79113bf: Add read-only Admin Ops status and doctor evidence endpoints, and link them from the Admin Ops cockpit.
- 936c645: Ship approval-gated ops mutation commands for storage migration, plugin toggles, safe migration apply, isolated backup restore apply, and the gated admin ops action API.
- a604279: Improve the admin Readiness surface with an action queue, copyable commands,
  downloadable JSON evidence, related admin links, expandable checks, and
  section-isolated probe loading.

## 0.1.31

### Patch Changes

- 78dba13: Clarify plugin doctor rerun hints and scaffolded ops plugin command examples.
- ca20077: Make local plugin scaffolds work cleanly inside fresh `create-nexpress` projects by reserving `packages/plugins/*` as a workspace, inheriting the site's installed NexPress dependency ranges, generating the correct plugin `tsconfig` extends path, and adding CI smoke coverage that creates, installs, typechecks, and builds every plugin starter.

## 0.1.30

### Patch Changes

- 20611f6: Emit and document silent pnpm project commands for machine-readable ops,
  release, and runbook JSON flows so copied `--json` commands produce parseable
  stdout without package-manager banners.

## 0.1.29

### Patch Changes

- f50967f: Strengthen the backup and restore bridge. Backup reports now expose
  record/verify/restore handoff actions plus `plan.nextCommands`, restore drill
  plans preserve project-local follow-up commands, and generated ops docs explain
  the safer backup evidence path before release promotion.
- 5586dbc: Polish fresh-project and ops developer UX. Scaffold success output now keeps the
  first-run path focused on the next useful commands, generated README guidance
  matches the `.env` fallback behavior of non-interactive setup, setup-server
  prints copy-pasteable `pnpm run setup -- ...` fallback commands, and worker
  fix-plan/runbook suggestions include `NP_ENABLE_JOBS=1` with the project-side
  worker script.
- f0aba7d: Add a local ops contract registry. Generated projects now include `ops:contracts`,
  which reports shipped ops/release/runbook JSON contracts, artifact behavior,
  approval requirements, and explicitly deferred destructive surfaces. The
  project-side `nexpress ops` CLI now delegates the shipped local ops commands
  covered by that registry, while the agent-operated ops docs mark the v0.x local
  CLI track complete and record the remaining remote/destructive work as
  deferred.
- d76b9e4: Harden the freshly scaffolded site path after dogfooding the published CLI.
  Generated Docker Compose files now pin a project-specific Compose name so
  different NexPress projects do not share `docker-db-1` / `docker_pgdata`, and
  generated `package.json` files pin the supported pnpm version for reproducible
  installs. Non-interactive setup now falls back to the existing `.env` before
  reading process environment overrides, so headless setup works from the
  defaults that `create-nexpress` already wrote.
- 070dcfd: Bridge the first deploy path across generated projects and ops commands. The
  deploy-plan JSON now includes an ordered deploy bridge, and scaffold success
  output, generated README/ops docs, setup completion copy, and package README all
  point operators through deploy plan, migration, preflight, release check, and
  post-deploy verify.
- fecd909: Harden release apply execution. Release apply now validates plan artifacts
  against a NexPress command allowlist before dry-run or execution, blocks
  tampered commands and metadata even with approval, and documents the safer
  artifact execution gate in generated ops docs.
- 830aed8: Harden release apply execution again. Approved release apply commands now run
  through structured executable/argv specs instead of shell command strings, and
  release plan artifact loading verifies required top-level fields before the
  apply pipeline starts.
- 79d0789: Strengthen the deploy migration bridge. Preflight now includes migration-plan
  evidence, migration reports expose backup/apply/verify handoff actions, and
  generated ops docs describe the safer migration path before release promotion.
- 7a88eb5: Slim the generated project README so the first-run path stays focused. Detailed
  ops, release, runbook, storage, jobs, and deploy command references now live in
  the generated `docs/ops.md`, with README linking there once operators need the
  deeper surface.
- 0e726cd: Strengthen scaffold snapshot drift detection. The snapshot sync logic now lives
  behind one reusable module shared by the local check command, unit tests, and
  CI, so changes to `apps/web/src` fail earlier when the generated scaffold
  snapshot has not been refreshed.

## 0.1.28

### Patch Changes

- 9ef9e96: Ensure release builds regenerate the scaffold package whenever the NexPress
  family version changes, so fresh projects pin the intended `@nexpress/*`
  versions. `create-nexpress` also accepts absolute or relative target paths while
  deriving the package-safe project name from the final path segment.

  Also keep `nexpress ops status` focused on blocking errors: warning-level
  follow-up commands no longer hide a database or environment blocker that needs
  the doctor fix plan first.

## 0.1.27

### Patch Changes

- 6e73011: Add read-only backup restore planning.

  Generated apps can now run `ops:backup restore-plan [latest|manifestId]` to
  produce an isolated restore drill plan with artifact checks, ordered restore /
  verify / record steps, and approval flags. `ops:backup verify` can also target a
  specific manifest id instead of only `latest`.

- 8d77729: Add read-only migration rollback planning.

  Generated apps can now run `ops:migrate rollback-plan --json` to produce a
  backup-restore rollback checklist for pending or risky migrations. The plan
  includes inspect, backup, restore-plan, rollback, and verification steps with
  approval flags, while destructive migration apply remains future work.

- cbe770f: Complete project-local command guidance across ops artifacts, including
  projectNextCommand fields and plan-step projectCommand values for generated app
  workflows.
- c6d1eac: Improve release and runbook artifact quality: blocked release plans now list
  only remediation plus verify commands, and executable runbooks can write clean
  JSON artifacts with `--out <path>`.
- 086b2c5: Improve ops command ergonomics by adding generated-app command variants to
  release/runbook artifacts and exposing `ops:release` / `ops:runbook` scripts
  alongside the existing direct `release` and `runbook` entries.
- 5c8b062: Expand the agent-operated ops execution loop.

  `nexpress ops jobs retry-all` now dry-runs retryable archived jobs by default,
  then requires `--execute --approve retry-all` before re-enqueuing failed,
  cancelled, or expired jobs with a mutation audit block. `nexpress ops jobs
drain` now reports drain readiness by default, and `--execute --approve drain`
  starts a safe drain by pausing new job claims while reporting remaining active,
  created, and retry counts.

  `nexpress ops storage verify` now exposes an explicit integrity gate, and
  `nexpress ops storage test --execute --approve storage-test` runs an upload /
  exists / delete probe through the configured local or S3 adapter. Fresh
  scaffolds document the new commands in the generated README.

- d1c17d0: Add read-only plugin ops inspection and upgrade planning.

  Generated apps can now run `ops:plugins inspect <pluginId>` to inspect one
  configured plugin and `ops:plugins upgrade-plan [pluginId]` to produce package
  review, upgrade, rebuild, and verification steps without mutating dependencies or
  configuration.

- d027bf4: Improve release apply dry-run artifacts with explicit execution guidance,
  including global and project-local next commands for approval-gated applies.
- 5ad4949: Preserve nested ops `plan.nextCommands` in release plans and executable
  runbooks so migration rollback, backup restore, storage migration, and plugin
  upgrade evidence keep their concrete follow-up commands in agent handoffs.
- 97fb4d0: Add read-only storage drift and migration planning commands.

  `nexpress ops storage missing-files --json` and `orphaned-files --json` now
  return concrete local media drift lists. `nexpress ops storage migrate plan
--target s3 --json` produces a read-only local-to-S3 migration plan with
  inspect, prepare, and approval-gated future apply commands. The
  `storage-local-to-s3` runbook now collects the new drift and migration-plan
  evidence, and freshly scaffolded READMEs list the new commands.

## 0.1.26

### Patch Changes

- 3d69724: Add the first agent-operated ops status contract, scaffold wiring, and `nexpress ops status` handoff.
- d3da33b: Expose deploy-plan and production-doctor JSON next-action fields for agent and CI handoff.
- ec64d83: Add read-only executable runbooks.

  Generated apps now include a `runbook` script. `nexpress runbook <name>` emits
  `schemaVersion: "np.runbook.v1"` with evidence, diagnosis, risk, next commands,
  rollback notes, and docs links for worker drain, storage migration, backup drill,
  and migration-crash incident paths.

- 93370bd: Add read-only migration and backup readiness checks for agent-operated release gates.

  Projects now get `ops:migrate` and `ops:backup` scripts, exposed through
  `nexpress ops migrate status|plan` and `nexpress ops backup status|list|verify
latest`. `release check` includes migration safety and required backup
  readiness evidence, while migration and backup runbooks use the dedicated checks.

- 3e06060: Clarify scaffolded project onboarding around doctor next commands, deploy preflight checks, and setup wizard completion guidance.
- 55b9834: Add the agent-operated jobs status check with worker heartbeat, pause state,
  and queue count reporting.
- 696129f: Expand the agent-operated ops loop with `ops preflight`, `ops health`, and
  `nexpress ops doctor` handoffs for generated projects.
- 1fedc19: Add initial ops mutation adapters.

  `nexpress ops backup create` now records an operator-provided backup manifest,
  and `nexpress ops jobs pause|resume` now persists the global jobs pause state
  with mutation audit details in the `np.ops-jobs.v1` report.

- 9d2b25d: Add read-only ops storage and plugin diagnostics.

  Generated apps now include `ops:storage` and `ops:plugins` scripts. The
  project CLI delegates `nexpress ops storage status`, `nexpress ops plugins
list`, and `nexpress ops plugins doctor` to those scripts so agents and
  operators can inspect storage readiness, local media drift, plugin inventory,
  and static plugin conflicts through stable JSON contracts.

- 164889c: Add approval-gated release apply audit artifacts.

  `nexpress release apply --plan <artifact>` now validates a release plan and
  writes a stable `np.release-apply.v1` audit artifact. It dry-runs by default,
  and command execution requires both `--execute` and `--approve <planId>`.

- d704baf: Add release plan audit artifacts.

  `nexpress release plan --target <host>` now runs the pre-release gate and writes
  a stable `np.release-plan.v1` artifact under `.nexpress/releases/` by default,
  including remediation, release, and verify commands plus apply preconditions.

- c602c0f: Add read-only release readiness gates.

  Generated apps now include a `release` script. `nexpress release check`
  combines deploy preflight, jobs, storage, and plugin diagnostics into
  `schemaVersion: "np.release.v1"` before a release. `nexpress release verify`
  combines health, jobs, storage, and plugin diagnostics into the same stable
  envelope after deployment.

- ce954c8: Refresh the scaffold completion message with setup-first troubleshooting and deploy preflight guidance.

## 0.1.25

### Patch Changes

- fab81f0: Improve built-in theme mobile rendering by exporting the app viewport metadata through scaffolded layouts, tightening magazine subscribe form wrapping, constraining portfolio card display text, and making demo-content reseed delete hierarchical seeded posts child-first.

## 0.1.24

### Patch Changes

- 1288812: Tighten the scaffolded Vercel deploy checklist and production readiness guidance.
- 8f01038: Render doctor fix plans in human-readable output and point scaffold docs at the shorter command.
- 9bcc372: Run scaffolded `pnpm db:migrate` through the shared migration runner so manual migrations surface the same database error detail as the setup wizard.
- 8fd36a7: Surface compact `--brief --no-color` deploy-readiness commands in the scaffolded README so CI logs stay readable.
- fa4991b: Document the production doctor fix-plan command in scaffolded README files.

## 0.1.23

### Patch Changes

- b879ba1: Refresh the scaffold onboarding copy so the package README, generated project
  README, and CLI success output all point operators through `pnpm run setup`,
  the first-site checklist, `doctor:prod`, and the deployment guide.
- b4089ee: Add a scaffolded `pnpm run deploy:plan` command that prints target-specific deployment steps, environment variables, storage guidance, worker notes, and the final `doctor:prod` readiness gate.
- 7d5a684: Let `pnpm run doctor:prod` accept `--target vercel|railway|render|fly|docker` so production readiness checks can enforce host-specific storage and worker requirements.
- ae76316: Add a Vercel deploy entrypoint to scaffolded README files with the required preflight commands, S3 storage warning, and production environment checklist.

## 0.1.22

### Patch Changes

- 6c8809e: Fixes two first-boot bugs in scaffolded projects.

  **1. `docker compose up -d` bound the wrong port.** Compose's `--env-file` defaults to the directory containing the compose file — `docker/` in the scaffold layout — NOT the project root where `.env` lives. So `${NEXPRESS_DB_PORT}` in the compose template never resolved from `.env`, the fallback `5433` was always used, and the resulting container disagreed with the scaffold's `DATABASE_URL` / `NEXPRESS_DB_PORT=<unique>` (and with the setup wizard's prompt, which DOES read root `.env` correctly). Operators hit a confusing port-collision cascade.

  Fix: at scaffold time, substitute the compose template's `${NEXPRESS_DB_PORT:-5433}` with the project-specific dbPort (`${NEXPRESS_DB_PORT:-<dbPort>}`). Now `docker compose -f docker/docker-compose.yml up -d db` binds the same port the setup wizard / `DATABASE_URL` expect, even when the env-file lookup misses. Operator can still override via shell env or `--env-file .env`.

  **2. `pnpm run seed:content` AND `pnpm run worker` exited with `ERR_MODULE_NOT_FOUND: Cannot find package '@/lib'`.** Both scripts transited through `@nexpress/app/lib/init-core` (seed-content via `../src/lib/init-core`, worker via `@/lib/init-core`). The published `@nexpress/app` dist chunks reference `@/lib/bootstrap` (a consumer-supplied tsconfig path alias). `tsx` applies tsconfig.paths to TS files in the consumer's source, but NOT to `.js` files inside `node_modules`. Node's default resolver parsed `@/lib` as a scoped package, found nothing, and exited.

  Fix: both scripts now bootstrap via `createBootstrap` from `@nexpress/next` directly. `seed-content.ts` imports `seedAll` from `@nexpress/app/lib/seed-content` (which has no `@/`-aliased imports); `worker.ts` defines a small inline `ensureFor` (mirroring what `init-core`'s `ensureFor` would do for the "plugins" intent the worker needs) and feeds it to `runWorker`. The chain skirts `init-core` entirely. Next.js routes that consume `@nexpress/app/lib/init-core` are unaffected — Next's bundler resolves `@/lib/*` at build time; only tsx-run scripts hit this.

  A repo-wide sweep confirmed the only two tsx-script consumers of the broken chain are these two. The other scaffold scripts (`setup-server`, `run-migrations`, `seed-admin`, `dev-notice`, `doctor`, `postinstall-notice`, `generate-schema`) all stay clean. Other published packages (`@nexpress/admin`, `@nexpress/next`, `@nexpress/auth-pages`, `@nexpress/blocks`, `@nexpress/editor`, `@nexpress/theme*`, `@nexpress/plugin-forum`) have no `@/`-aliased runtime imports in their published dist — only `@nexpress/app` does.

## 0.1.21

### Patch Changes

- 197e1c5: Drops the starter / theme picker and the "Include example content?" toggle from `create-nexpress`. The scaffold now always ships the four built-in themes (`default`, `magazine`, `portfolio`, `docs`) and the example collections + plugins. The active theme and whether to seed sample content are picked in the first-boot admin setup wizard at `/admin/setup`, where the wizard's picker is already authoritative.

  Why: the scaffold-time starter pick wasn't visibly functional — picking `magazine` at `npx create-nexpress` time still rendered the default theme until the operator completed the admin wizard (where they pick the theme again). The "Include example content?" toggle behaved similarly: the toggle's "no" path produced an empty scaffold that doesn't render, but operators almost always want the working defaults, then prune later.

  Removed surface (every removal is a breaking-by-script change, but pre-1.0 patch per the project's release policy):
  - `--starter <id>` / `--starter=<id>` flag
  - `--theme <id>` / `--theme=<id>` flag
  - `--example` / `--no-example` flag
  - Interactive "Pick a starter" prompt
  - Interactive "Include example content?" prompt
  - `BUILTIN_THEME_IDS`, `STARTER_OPTIONS`, `STARTER_TO_THEME`, `resolveStarter` exports from `./prompts`
  - `themeId`, `includeExampleContent` fields on `ProjectConfig` and `CliFlags`

  The scaffold's `.env` keeps the commented `# NP_ADMIN_THEME=default` hint for headless / CI installs that need to pre-commit a theme; uncommenting it pre-selects the picker in the admin wizard.

- d614807: Release workflow now finds `tsx` when invoking the post-publish tag script. Today's v0.3.3 release went through npm publish cleanly but the workflow exited 1 at the trailing `tsx scripts/tag-release.mts` step with `sh: 1: tsx: not found` — `tsx` was only declared in `apps/web` devDeps and pnpm's `shamefully-hoist=false` keeps transitive workspace deps off the root `node_modules/.bin`. Locally the `tsx` symlink was a leftover from a prior install with different hoist behavior, masking the issue.

  Also tightens `scripts/tag-release.mts`'s release-kind detection. The previous logic ("if `v<core>` doesn't exist on origin → family release, else cli-only") misfired when a `v<core>` tag had been manually created out of band (e.g. recovery after a failed CI run). The new logic compares the current `@nexpress/core` + `create-nexpress` versions to the previous `chore(release): version packages` commit's versions — unambiguous about what actually changed in this Version PR.

  Two side effects from today's recovery:
  - `v0.3.3` was created manually since the release workflow had already published to npm but exited 1 before tagging. The tag points at the correct merge commit.
  - A spurious `create-nexpress@0.1.20` tag from a local dry-run was pushed out of band and immediately deleted. Origin's tag set is back to the 20-tag whitelist + `v0.3.3`.

- d323d8b: Resyncs `packages/cli/templates/snapshot/` against `apps/web/src/`. Two route wrappers had drifted out of the scaffold since they were added in apps/web without a matching `pnpm sync-snapshot` run:
  - `app/api/admin/themes/reseed/route.ts` — the destructive reseed endpoint the admin theme switcher's "Switch & reseed" / "Reseed demo" dialog calls. Without this file, scaffolded sites 404'd on `GET /api/admin/themes/reseed?themeId=…` and the dialog surfaced "Unable to read current state."
  - `app/api/newsletter/route.ts` — the public newsletter signup endpoint.

  Also adds a CI guard (in the `scaffold-smoke` job) that runs `sync-snapshot` and fails when it produces a diff, so this exact drift can't reach `main` again silently. The check is idempotent and adds ~2s to the job.

  If you scaffolded a site between #791 (reseed UI) / the newsletter route landing and this fix, you have two options:
  1. Re-scaffold (clean), or
  2. Copy the two wrapper files from this repo's `packages/cli/templates/snapshot/src/app/api/{admin/themes/reseed,newsletter}/route.ts` into your project's `src/app/api/...` (same paths). The wrappers are 2 lines each.

## 0.1.20

### Patch Changes

- c081745: Scaffolded projects now pin every `@nexpress/*` dep to the exact patch version of the family `create-nexpress` was built against, instead of a `^0.X.0` range. A fresh `npx create-nexpress my-site` writes literals like `"@nexpress/core": "0.3.2"` into `package.json` — so a teammate running `npx create-nexpress` later against the same `create-nexpress` tarball gets the exact same runtime versions, and a new `@nexpress/*` patch released between the two `npx` calls doesn't silently flow in. Operators pick up later patches on their own schedule via `pnpm update`.

  This closes the silent-drift bug that surfaced today: `create-nexpress@0.1.19` carried `SCAFFOLDED_NEXPRESS_RANGE = "^0.2.0"` even though `@nexpress/*` had moved on to the 0.3.x family — so freshly-scaffolded sites were installing 0.2.x and missing the redesigned setup wizard + admin reseed UI that landed in 0.3.x. With exact pinning the literal can't be stale: it's injected at build time from `packages/core/package.json` via tsup's `define`, and a test (`templates.test.ts`) asserts the rendered scaffold pin matches the current core version exactly.

  The corollary: `create-nexpress` must republish whenever operators should scaffold against a newer `@nexpress/*` patch. Add a `create-nexpress: patch` changeset alongside any `@nexpress/*` change you want fresh scaffolds to pick up.

  Also slims the publish pipeline's surface noise:
  - **GitHub Releases disabled.** Every release was creating ~30 GitHub Release entries (one per package in the `fixed` group), drowning the repo's Releases page in synchronized fixed-group bumps. `createGithubReleases: false` on the changesets action stops creation; per-package `CHANGELOG.md` + Version PR body continue to carry the same information.
  - **Per-package git tag fanout collapsed.** `changeset publish` was emitting one git tag per package per release (`@nexpress/admin@0.3.2`, `@nexpress/app@0.3.2`, …) — `git tag -l` had 557 entries by today, all recoverable from one tag per release event. Pass `--no-git-tag` and let `scripts/tag-release.mts` write a single annotated tag per release: `v<core-version>` for family bumps, `create-nexpress@<version>` for the rare cli-only release. Historical 25 release events were collapsed to 20 single tags out of band (5 ancient Version PR merges that never produced an npm publish were left untagged).

- 55a0523: Fresh `pnpm install` in a `npx create-nexpress my-site`-scaffolded project no longer warns `ERR_PNPM_IGNORED_BUILDS` and requires an operator-side `pnpm approve-builds` before the framework's native-backed features work.

  Root cause: pnpm 10.6+ silently ignores the `pnpm.onlyBuiltDependencies` block in `package.json` for non-workspace (single-package) projects — the new live allowlist is `allowBuilds:` inside `pnpm-workspace.yaml`. The scaffold was still emitting only the legacy `pnpm.onlyBuiltDependencies` block, so even though `sharp` and `@node-rs/argon2` were listed, pnpm wasn't reading them. Confirmed empirically against pnpm 10.33 and 11.1: the warning fires on first install, and `pnpm approve-builds --all` writes a fresh `pnpm-workspace.yaml` with the new format.

  Fix:
  - Scaffold now emits a `pnpm-workspace.yaml` with `allowBuilds: { sharp, "@node-rs/argon2", esbuild }`. `esbuild` was missing from the old list and was the other source of warnings (transitive via `tsx` / `vite` / `next`).
  - The dead `pnpm.onlyBuiltDependencies` block was removed from `package.json` so there's exactly one allowlist in one place.
  - New test in `templates.test.ts` asserts the `pnpm-workspace.yaml` exists, lists all three deps, and that `pnpm.onlyBuiltDependencies` is NOT in `package.json` — prevents the two-places-for-one-intent drift from coming back.

  Operators scaffolding after this republish run `pnpm install` and get a clean exit. Anyone with a previously-scaffolded site can either re-scaffold or copy this `pnpm-workspace.yaml` content over.

## 0.1.19

### Patch Changes

- 8b4d245: Allow `pnpm run setup` to optionally create the first admin, activate a starter theme, and seed sample content, while preserving the `/admin/setup` continuation path when those fields are skipped.
- 823ad8a: Add an interactive starter prompt to `create-nexpress` and a friendlier `--starter=<id>` flag (alias for `--theme`). Picks one of `blog`, `magazine`, `portfolio`, or `docs` at scaffold time and writes `NP_ADMIN_THEME` to `.env`, which the first-boot admin setup wizard reads as the picker's initial selection. The existing `--theme` flag still works.

## 0.1.18

### Patch Changes

- fbb9efc: chore: theme picker moves to the browser wizard; CLI keeps a flag for headless

  The scaffold CLI used to **always** ask "Theme?" up front and then
  the browser wizard at `/admin/setup` re-asked the same question.
  Two pickers for one decision — and the CLI's interactive prompt
  was the wrong place since the operator hasn't seen any of the
  themes yet at scaffold time.

  The interactive prompt is gone. `/admin/setup` (browser) is now
  the sole place an operator picks a theme. The four built-in
  themes are bundled into every scaffold regardless.

  `--theme <id>` survives as a flag-only escape hatch for headless /
  CI installs that can't open the wizard:

  ```sh
  pnpm create nexpress my-site --theme magazine --yes
  ```

  The flag writes `NP_ADMIN_THEME=<id>` into the scaffold's `.env`;
  `/admin/setup` reads that env var as the picker's initial
  selection (operators with a browser can still arrow-key to swap).
  Without the flag, `NP_ADMIN_THEME` is left commented in `.env`
  and the wizard's first registered theme is selected by default.

  Removed:
  - `create-nexpress`: the interactive theme select prompt (the
    flag stays). `BUILTIN_THEMES` simplified to a `BUILTIN_THEME_IDS`
    string list used only for flag validation.
  - `@nexpress/app`: no public-surface change. `prefill.themeId`
    stays on `<SetupWizard>`; only its source changed (from
    "CLI prompt → env" to "CLI flag → env" — same env var).

  Migration: nothing required. Operators with a browser stop seeing
  the CLI prompt; operators using `--theme <id>` see no change.

## 0.1.17

### Patch Changes

- bb1bd30: Theme-aware first-boot seed + setup-wizard theme picker.

  **Why** — the framework's `seedAll` shipped one set of "Welcome to NexPress" pages + framework-themed posts. For a magazine site that's the wrong visual; for a portfolio site that's the wrong visual; for docs that's very wrong. With the bundled-themes prebake landed, the missing piece is letting each theme ship its own demo content so the first-boot view actually matches what the operator picked.

  **`@nexpress/theme`** — new `NpThemeImpl.seedContent?` slot on the theme contract. Shape: `{ tags?, categories?, pages?, posts?, navigation? }` (see `NpThemeSeedContent`). Each slot is independent — a theme that overrides only `posts` keeps the framework's generic pages and seeds the posts on top. Static data only; themes declare WHAT to seed, not HOW (the framework's seeder owns the `saveDocument` call so access control / hooks / validation always run). Asset URLs in block props bake into the seeded pages exactly as authored.

  **`@nexpress/app`** — `seedAll(actor, theme?)` accepts an optional theme. When `theme.impl.seedContent` is set, each per-slot seeder takes the theme's samples; unset slots fall through to today's hardcoded framework content (same content as v0.1 today). The single-arg form `seedAll(actor)` still works for the existing `seed:content` script. Internal sample types switched to the public `NpThemeSeedPage` / `NpThemeSeedPost` / `NpThemeSeedTerm`.

  **Setup wizard** — `/api/admin/setup` accepts an optional `themeId` in the body. When provided, the handler calls `setActiveThemeId(themeId, …)` inside the same `withCurrentSite` block as `seedAll` so the activation lands atomically with the seed. Unknown ids fail with a `NpValidationError` before the user write, so a stale tab can't silently fall back to the default. The wizard UI renders a text-only picker (name + one-line description) in step 2; the bundled-themes prebake makes the pick non-binding so the description ends with "you can change this from Appearance."

  **`create-nexpress`** — new `--theme <id>` (and `--theme=<id>`) flag plus an interactive picker that runs when neither `--theme` nor `--yes` is set. The chosen id is written to the scaffold's `.env` as `NP_ADMIN_THEME=<id>`; the setup wizard reads that env var and forwards it as the picker's initial selection. The CLI's static option list is hardcoded (mirrors `defaultThemes`) so it doesn't depend on workspace packages that aren't installed yet at scaffold time.

  What this does NOT do — the four built-in themes don't ship `seedContent` data yet. Each theme drops in its own demo content with its respective design refactor; today the operator picks a theme and gets the framework default seed. The plumbing exists end-to-end so theme refactor PRs only have to author the static data.

## 0.1.16

### Patch Changes

- e733d47: Replace `pnpm nexpress theme:install <pkg>` with a friendlier two-piece flow: framework-side auto-merge of theme requirements at config-resolution time, plus a single `pnpm nexpress theme add <pkg>` command for installation + registration.

  **`@nexpress/core`** — `defineConfig` now walks every theme on `config.themes` and unions each theme's `manifest.requires.collections` into the resolved `collections` array. For each existing collection slug, the theme's declared fields are appended to that collection's `fields` (operator-authored fields with the same name always win, so the merge is non-destructive). For slugs that don't yet exist AND the theme set `createIfAbsent: true`, a minimal collection is synthesised. The merge is exposed as `mergeThemeRequirements(collections, themes)` for tooling that wants to introspect the resolved shape without going through `defineConfig`.

  **`@nexpress/cli` (`@nexpress/cli-nexpress`)** — new `nexpress theme add <pkg>` command: runs `pnpm/yarn/npm add`, AST-patches `nexpress.config.ts` via two new marker pairs (`@nexpress:themes-imports-start/-end` + `@nexpress:themes-list-start/-end`), and probes the installed package's export shape to confirm it ships a `<name>Theme` named export. `--apply` chains `db:generate` + `db:migrate`; `--dry-run` prints the plan; `--yes` skips the prompt. The legacy `theme:install` command and its AST-patcher (`extract-collection`, `patch-collection`, `generate-collection`) are removed — the auto-merge replaces every reason to touch operator collection files. `theme:uninstall` keeps working unchanged.

  **`@nexpress/admin`** — Themes page guidance no longer suggests `theme:install`. When `checkThemeRequirements` still flags missing fields after the auto-merge (only possible when an operator-declared field has a conflicting TYPE), the hint surfaces the conflicting types and points at `src/collections/*.ts`. Otherwise the hint is the plain `pnpm db:generate && pnpm db:migrate` reminder.

  **`create-nexpress`** — scaffolded `nexpress.config.ts` ships with the new `@nexpress:themes-imports-*` and `@nexpress:themes-list-*` markers so future `theme add` invocations have anchors out of the box.

  **`@nexpress/theme-magazine` / `@nexpress/theme-portfolio`** — their `requires.collections.posts.*Image` upload fields now declare `relationTo: "media"` explicitly. Without it `mergeThemeRequirements` silently skipped the field (no scalar relation target), so the column never landed in the generated schema and the theme's hero/cover slot rendered against an empty value. The merge layer keeps the warning for any other upload requirement missing `relationTo` to surface the same gap in third-party themes.

  Operator-visible migration:

  ```bash
  # Before
  pnpm nexpress theme:install @nexpress/theme-magazine     # ran AST patches on src/collections/*.ts
  pnpm db:migrate

  # After
  pnpm nexpress theme add @nexpress/theme-magazine         # only edits nexpress.config.ts
  pnpm db:generate && pnpm db:migrate                       # (or `theme add --apply` to chain)
  ```

## 0.1.15

### Patch Changes

- 0419f73: Bump `SCAFFOLDED_NEXPRESS_RANGE` from `^0.1.0` to `^0.2.0`. The `@nexpress/*` family crossed into 0.2.x with the single-source refactor (0.2.0 published, then 0.2.1 after the tsup build fix). The scaffold's pinned range never followed, so `npx create-nexpress` projects installed `@nexpress/admin@0.1.6` / `@nexpress/core@0.1.6` etc. — the previous minor's last patch, missing every refactor that went into 0.2.x. Operators saw scripts/lib/proxy/i18n/globals.css all silently regressed even though the npm `latest` tag was 0.2.1.

  Pinning to `^0.2.0` lines the scaffold back up with the family's actual current minor. Note for future minor crossings: this constant has to be bumped manually in the same release that ships the minor; without it, scaffolded installs silently lag by exactly one minor.

## 0.1.14

### Patch Changes

- d536c4c: Single source of truth between `apps/web` and the `create-nexpress` scaffold. Every runtime file the two used to ship in parallel — scripts, collections, configs, lib, proxy middleware, framework CSS, i18n config — now lives once in `@nexpress/app`, and both sides import thin wrappers. Editing the framework no longer requires touching the scaffold; drift becomes structurally impossible.

  **Files now centralised in `@nexpress/app`**:
  - `@nexpress/app/scripts/*` — 9 setup/dev/seed/migrate/worker/doctor entries (site-dep variants take their site config as args via wrapper).
  - `@nexpress/app/collections/*` — built-in posts/pages/categories/tags definitions.
  - `@nexpress/app/config/*` — `createNextConfig`, `createDrizzleConfig`, `createPostcssConfig` helpers + `tsconfig.base.json`.
  - `@nexpress/app/config-defaults` — `defaultCollections`, `defaultThemes`, `defaultI18n`, `storageFromEnv()`.
  - `@nexpress/app/lib/*` — 19 framework lib modules (init-core, system-health, seed-content, dashboard-stats, manifest, custom-routes, auth-routes, token-ttl, site-authz, etc.). Only `bootstrap.ts` stays site-bound (5-line `createBootstrap(config)` shim) since it has to wire the consumer's `nexpress.config` and generated schema.
  - `@nexpress/app/proxy` — Next 16 middleware (CSRF, rate-limit, security headers, i18n routing). 308-line body; sites re-export `proxy` + literal `config`.
  - `@nexpress/app/i18n-config` — locale list + `isLocale` guard.
  - `@nexpress/app/styles/globals.css` — Tailwind `@layer` bodies, framework tokens, `@source inline()` rules for AuthCard. Sites `@import` this and only add their own `@source` paths.

  **Scaffold output is now scaffolding-only.** Audited a fresh `node packages/cli/dist/index.js np-x` — every file >15 lines is either a codegen stub (`documents.ts`), the site-bound bootstrap shim, or genuinely site-specific (README/package.json/nexpress.config.ts/docker-compose.yml). Scripts/configs/collections/lib/proxy/i18n.config are all ≤ 11 line wrappers; the substantive `globals.css` is now 9 lines (1 `@import "tailwindcss"` + 1 `@import "@nexpress/app/styles/globals.css"` + 4 site `@source` lines + comments).

  **Deleted from the scaffold template directory** (no longer needed):
  - `packages/cli/templates/scripts/` (9 files)
  - `packages/cli/templates/collections/` (4 files)
  - `packages/cli/templates/config/{drizzle,next,next-env,postcss,tsconfig}.{ts,mjs,json,d.ts}` (5 files; kept `gitignore` + `vercel.json`)
  - `packages/cli/templates/snapshot/src/lib/*` substance — now wrapper mirror via sync-snapshot

  **Net diff**: 271 files changed, +833 / −12,456. Lib + proxy + globals.css alone account for ~3700 lines of duplication eliminated.

  Operators who want to customise a built-in (collection, script, config helper, lib module) unwrap the wrapper in their scaffolded site — the framework keeps shipping the canonical version; the site diverges from that point on.

## 0.1.13

### Patch Changes

- 6fae726: Three more first-boot regressions surfaced during PR #717 verification:
  1. **`/admin` → 500 with `JWSSignatureVerificationFailed`** when a stale `np-session` cookie (signed by a previous project's `NP_SECRET`) is still in the browser. The protected admin layout called `verifyTokenFull(...)` without a try/catch, so the JWS error bubbled all the way to the page response. Operators trying to recover from a re-scaffold against the same `localhost:3000` had no path back to `/admin/setup`. Wrap the verify in try/catch and treat any throw as "no valid session" — the existing branch then routes the visitor to `/admin/setup` (no admin yet) or `/admin/login`.
  2. **Built-in themes not surfacing in admin → Appearance.** PR #717 added `@nexpress/theme-default / -docs / -magazine / -portfolio` as scaffold deps but `nexpress.config.ts` had no `themes:` array, so the registry stayed empty even though the packs were installed. Mirrors `apps/web/src/nexpress.config.ts` — emit the four imports + `themes: [...]` from `nexpressConfigTemplate`.
  3. **Silent seed failures.** `seedAll` was best-effort wrapped in PR #717, but the warning only landed in the HTTP response — the operator typically never sees it (the wizard's success path immediately routes to `/admin`). Log the full thrown stack on the server console as well so a missing FK / failed collection-hook validation is visible in the dev terminal where the operator is already looking. Same for `updateSite`.

- 6fae726: Two more first-boot regressions surfaced when verifying the admin setup wizard end-to-end on a fresh scaffold:
  1. **`Site "default" not found` 400 on admin setup.** `np_sites` is created by migrations but the default row isn't seeded — `ensureDefaultSite()` exists in `@nexpress/core` but nothing in bootstrap actually calls it. The wizard's `updateSite(NP_DEFAULT_SITE_ID, …)` therefore threw on first call. Added an explicit `await ensureDefaultSite()` inside the setup route before the admin INSERT. (Wiring it into `ensureFor` more broadly is the cleaner long-term fix and stays in the queue.)
  2. **Built-in theme packs missing from scaffolds.** Scaffold `package.json` only carried `@nexpress/theme` (the engine), not `@nexpress/theme-default / -docs / -magazine / -portfolio`. Result: admin's Appearance → Themes was empty, and there were no theme assets to register at boot. Added all four as direct deps in `getProjectFiles`. They join the fixed-versioning group automatically (since they're `@nexpress/*` and on npm at 0.1.5).

- 6fae726: Scaffold's `nexpress.config.ts` only registered `posts` and `pages` even with `--example` mode. `apps/web` carries four collections (categories, pages, posts, tags) and the `seedAll` helper assumes all four exist — so `pnpm setup` with "Include sample content" checked threw

  ```
  Sample content seeding failed: Document not found: collection/tags
  ```

  and bailed out before any sample posts/pages/categories/tags landed. Emit all four collection files from `getProjectFiles` and register them in `defineConfig({ collections })`.

  `tags.ts` and `categories.ts` mirror the apps/web sources byte-for-byte; PR #704's thin-wrapper migration cleared these two off the scaffold side without noticing.

- 143ef33: Fix the missing `max-w-[420px]` / `max-w-[380px]` wrap on `/admin/setup` (and every other AuthCard page) by closing two gaps in the Tailwind v4 source pipeline:
  1. **Add `packages/app/src` to `@source`** so the scanner sees `setup-client.tsx` and the other admin/site pages that moved into `@nexpress/app` after PR #704. Scaffolds get the equivalent `node_modules/@nexpress/app/src/**/*.{ts,tsx}` (via `snapshot-rewrites.ts`'s new `app` branch — admin/blocks/editor stay on `dist/**/*.js` because they ship bundled, `@nexpress/app` ships its raw `.tsx` source per its `./admin/*` export map).
  2. **`@source inline()` for AuthCard's bracketed utilities.** Verified that Tailwind v4's scanner drops arbitrary-value classes (`max-w-[380px]`, `shadow-[…]`, `bg-[radial-gradient(…)]`) when they live inside a long multi-utility string — same source file's standard `min-h-screen` is picked up fine. Force the AuthLayout/AuthCard utilities into the stylesheet with explicit `@source inline()` lines so the layout doesn't depend on scanner heuristics.

  Verified with a clean `pnpm --filter @nexpress/web build`: `380px` and `420px` now appear in the generated CSS (previously 0).

## 0.1.12

### Patch Changes

- 41f59a3: When the migration runner hits sqlstate `42710` (duplicate type) or `42P07` (duplicate table) — the "another NexPress install owns this DB" case the pre-flight can't detect when `drizzle.__drizzle_migrations` already exists — surface the recovery options inline instead of leaving the operator on the raw pg error message:

  ```
  ✗ migration failed:
    …
    sqlstate: 42710

    This database already contains tables/types from another NexPress
    install. Pick one:
      1. Point DATABASE_URL at a fresh database (recommended for multi-project hosts)
      2. Drop and recreate this one:
         docker compose -f docker/docker-compose.yml exec db psql -U nexpress \
           -c 'DROP DATABASE "<name>"; CREATE DATABASE "<name>";'
         (this DESTROYS all data in '<name>')
  ```

  Pure additive — non-collision failures still print the same Error + sqlstate they always did.

- 41f59a3: Drop the `webpack` callback from the scaffold's `next.config.ts`. Next 16 made Turbopack the default bundler; mixing a `webpack` callback with no Turbopack config trips

  ```
  Error: this build is using turbopack, with a webpack config and no turbopack config
  ```

  and stops `pnpm dev` immediately after `pnpm setup`. apps/web had already been migrated (the inline comment there explains the same), but the scaffold template lagged behind and re-emitted the old callback into every newly scaffolded project.

  The callback only pushed `@node-rs/argon2`, `pg-native`, and `sharp` into `externals`. `serverExternalPackages` covers the same surface for both bundlers, so the fix is to delete the callback and add `pg-native` to `serverExternalPackages`.

## 0.1.11

### Patch Changes

- f32cc2c: Two fixes that unblock the README quickstart against the previous publish (0.1.10):
  1. **`pg` as a direct dependency.** PR #709's migration runner does `import pg from "pg"`. Under pnpm 10's strict hoisting the nested copy from `@nexpress/core` isn't visible at the scaffold's top level, so a clean `npx create-nexpress my-site && pnpm install && pnpm setup` died with `ERR_MODULE_NOT_FOUND: Cannot find package 'pg'`. Pinned to a top-level dep (apps/web mirrored for dogfooding).
  2. **`docker-compose.yml`'s `POSTGRES_DB` now matches the scaffold's `DATABASE_URL`.** Previously the compose db service initialized `nexpress` while the generated `.env` pointed at `<project_name>` — README's quickstart (`docker compose up -d db && pnpm setup`) dies on the first migration with `database "<project_name>" does not exist`. `dockerComposeTemplate` now receives the project config and substitutes `POSTGRES_DB: <derived_db_name>` so `docker compose up` creates the right DB on first boot.

  Verified locally end-to-end: fresh scaffold, `pnpm install`, `docker compose up -d db`, `pnpm setup` reaches the migration step with the right DB present.

## 0.1.10

### Patch Changes

- 35b8e5d: Replace `drizzle-kit migrate` with a direct `drizzle-orm` migrate runner in scaffolded projects (`scripts/run-migrations.ts`). The drizzle-kit CLI swallows SQL errors as a silent `exit 1` under non-TTY (which is exactly what `pnpm setup`'s spawn produces) — burning first-time operators with "migration failed" and no actionable message. The library function (`migrate()` from `drizzle-orm/node-postgres/migrator`) throws a real `Error` whose `cause` carries the underlying pg error plus its sqlstate code (e.g. `42P07` for duplicate-table), which the new runner prints to stderr.

  Schema state is unchanged: same `./drizzle/` folder, same `drizzle.__drizzle_migrations` tracking. Only error fidelity changes. `setup-server.ts` now spawns `pnpm exec tsx ./scripts/run-migrations.ts` instead of `pnpm exec drizzle-kit migrate`; operators running migrations directly (`pnpm db:migrate`) still hit the CLI, which is fine when they have a real terminal.

  Adds `@types/pg` as a devDependency so the new runner typechecks. The runtime `pg` dependency is already in the install graph via `@nexpress/core`.

## 0.1.9

### Patch Changes

- fa0b461: Relax the scaffold's `@nexpress/*` dependency pin from `^0.1.3` to `^0.1.0`. Same semantic effective range (`>= 0.1.0 < 0.2.0` covers the entire 0.1 minor family), but it no longer assumes a specific patch as the floor.

  The previous `^0.1.3` pin broke `pnpm install` in any scaffolded project after `@nexpress/app@0.1.1` shipped: the new package was below the floor even though it's in the same family. With the fixed-versioning group in `.changeset/config.json` now covering every `@nexpress/*` (separate changeset on this same release), the family stays on a single `0.1.x` going forward — `^0.1.0` is the right floor for that policy.

  Bump the pin again only when the family crosses a minor boundary (0.2.0, 1.0.0, …).

## 0.1.8

### Patch Changes

- 0a9ab9d: Bundle of four scaffold polish fixes uncovered while auditing the first-time UX path:
  1. **Pre-flight no longer false-positives on re-run.** `runMigrations` now checks `drizzle.__drizzle_migrations` first — if drizzle has already migrated this DB, skip the "another project owns this DB" collision flag and let `drizzle-kit migrate` handle idempotency. Previously operators running `pnpm setup` a second time hit "DB already populated" with a "DROP DATABASE" recommendation that would have nuked their own data.
  2. **`typecheck` script added** to scaffolded `package.json` — `pnpm run typecheck` now works without falling through to pnpm's built-in shadow.
  3. **`@nexpress/*` deps pinned to `^0.1.3`** instead of `latest`. Explicit pin = the scaffold and its runtime always speak the same `@nexpress/*` major.minor family. A stale `create-nexpress` will no longer scaffold a project against a future breaking `@nexpress/core` whose API the scaffold templates haven't kept up with. Bumped manually when the family hits a new minor; operators can still `pnpm update --latest @nexpress/*` locally.
  4. **`pnpm.onlyBuiltDependencies: ["sharp", "@node-rs/argon2"]`** added to scaffolded `package.json`. pnpm 10+ defaults to skipping native-build postinstalls — without explicit approval, media uploads (sharp) and password hashing (argon2) crash at runtime with opaque "module not found" errors. Allowlisting these two specifically (and only these two) gets them built on first install without operator intervention.

- 89228b7: CI now runs an end-to-end scaffold smoke job: it builds the CLI, packs every `@nexpress/*` package as a `.tgz`, scaffolds a fresh project under `$RUNNER_TEMP` with deps rewritten to `file:` tarball paths (via `.github/scripts/link-scaffold-tarballs.mjs`), then runs `pnpm install --ignore-workspace` + `tsc --noEmit` in isolation from the monorepo workspace. The job also verifies `pnpm-lock.yaml` is untouched at the end so an accidental coupling regression fails CI loudly.

  Catches regressions the unit tests on `getProjectFiles` can't reach — missing deps in the emitted `package.json`, broken stubs, snapshot drift, transitive resolution failures that only surface at install time.

- 89228b7: Scaffolded projects now produce byte-identical code to `apps/web` by mirroring `apps/web/src/{app,lib,i18n.config.ts,proxy.ts}` into the new project as a snapshot. The old string-template admin/site/api/lib files in `templates/{admin,site,api,lib}/` (which had drifted from the reference app) are gone. `npx create-nexpress` and `apps/web` now both resolve to the same handlers via `@nexpress/app`'s subpath exports — adding `@nexpress/app` as a scaffold dependency is the operative change.

  `getProjectFiles` now returns `Record<string, TemplateFile>` instead of `Record<string, string>` to carry an encoding flag — required for the (single) binary file in the snapshot (`icon.svg`). Existing consumers that iterate the map need to read `.content` per entry.

  New `pnpm sync-snapshot` script in `create-nexpress` resyncs `templates/snapshot/` from `apps/web/src` whenever the reference app's wrappers change. Run it from the monorepo root after editing apps/web's wrappers and commit the diff alongside.

## 0.1.7

### Patch Changes

- 0114041: Two scaffold fixes addressing the "fresh project's `pnpm setup` silently fails on migrate" report:

  **1. Per-project default DB name.** The previously-hardcoded `DATABASE_URL=postgres://nexpress:nexpress@localhost:5433/nexpress` collided with every other NexPress project on the same machine — including the NexPress monorepo's own dev DB (which uses the same URL via `docker/docker-compose.yml`). Operators scaffolding their first project saw migration "succeed" against a DB that already had a different project's 31 tables, producing a silent drizzle-kit exit-1 on `CREATE TABLE` conflict.

  Now `.env`, the setup wizard's CLI prompt default, and the HTML form's prefilled value all derive the DB name from the project directory's basename (sanitized to lowercase + underscores). A project called `my-site` gets `localhost:5433/my_site`. Operators still need to `CREATE DATABASE <name>` on their Postgres, but the resulting error ("database does not exist") is explicit instead of silent.

  Also unified the previously-inconsistent port default (CLI mode said 5432; HTML / `.env` said 5433) on 5433, matching the docker-compose preset the README references.

  **2. Pre-flight check before applying migrations.** `runMigrations` now connects to the target DB and counts existing `np_*` tables before invoking `drizzle-kit migrate`. If any are found, it short-circuits with a clear actionable message:

  ```
  Database 'foo' already contains 31 NexPress tables (np_*).
  Another project is using this DB. Pick a different DB name in DATABASE_URL,
  or drop + recreate the DB:
    psql -c "DROP DATABASE foo; CREATE DATABASE foo;"
  Then re-run setup.
  ```

  The wizard's browser UI renders this message in a `<pre>` block (instead of the generic "see your terminal" pointer). Connection failures still fall through to drizzle-kit's own error path so legit DB-not-found / wrong-credentials cases aren't misdiagnosed as collisions.

## 0.1.6

### Patch Changes

- d6d45c7: Migration child processes (`db:generate`, `pnpm exec drizzle-kit migrate`) now always use `stdio: "inherit"` — including in HTTP wizard mode. drizzle-kit only emits its real progress / error output when it has a real TTY; piped stdio left the captured buffer with just two spinner frames and silently dropped the actual error.

  Inheriting hands the child whatever stdio the wizard parent has, which is the operator's actual terminal. The browser UI loses captured output but the terminal now shows exactly what running `pnpm exec drizzle-kit migrate` directly would show — same source, same formatting, same error fidelity.

  The wizard UI's "migrations FAILED" state was updated to match: instead of an empty `<details>` toggle, it points the operator at their terminal and shows the exact re-run command (`cd <project> && pnpm exec drizzle-kit migrate`).

## 0.1.5

### Patch Changes

- 2e5a876: Make migration failures visible in `pnpm setup`, both in the browser UI and direct CLI runs.

  The previous "silent-fail guard" only fired when the child's captured buffer was completely empty — drizzle-kit shipping a single ANSI escape sequence or newline left the buffer non-empty but visibly blank, so the empty `<details>` toggle stayed empty. Direct `pnpm db:migrate` was even worse: it goes through `pnpm run` → script → drizzle-kit, and somewhere in that chain drizzle-kit's silent exit on non-TTY became `ELIFECYCLE exit 1` with nothing else.

  Three changes:
  1. **Always append an exit-code footer** to every `runChild` call, regardless of buffer content. Footer shows `'cmd' exited with code N` and (on non-zero) the exact command line to re-run directly. Footer goes to terminal stderr AND into the captured output the browser UI shows.
  2. **CLI / non-interactive modes use `stdio: "inherit"`** so the child writes straight to the operator's terminal — no pipe buffering, no TTY-detection quirks, no chance of an interactive prompt failing to render.
  3. **Drop `strict: true` from the scaffolded `drizzle.config.ts`.** With strict on, drizzle-kit prompts the operator to confirm potentially-destructive diffs. When run as a child with piped stdio (which the wizard does in HTTP mode), the prompt can't render — drizzle-kit detects the non-TTY, exits silently with code 1. Operators who want strict diff prompts run `pnpm exec drizzle-kit migrate --strict` directly.

  Also switched the wizard's `pnpm run db:migrate` invocation to `pnpm exec drizzle-kit migrate` — bypasses one pnpm script wrapper layer that has historically swallowed drizzle-kit stderr.

## 0.1.4

### Patch Changes

- 7d5cf08: **Setup wizard polish + headless modes.**

  The scaffolded `pnpm run setup` wizard now supports two new modes for environments where opening a browser tab isn't practical:

  ```bash
  pnpm run setup -- --cli              # terminal prompts via readline
  pnpm run setup -- --non-interactive  # read everything from env vars
  ```

  Auto-detects SSH (`SSH_TTY` / `SSH_CONNECTION`) and headless Linux (no `DISPLAY` / `WAYLAND_DISPLAY`) and falls back to `--cli` automatically. The default browser wizard still opens on desktop terminals.

  Non-interactive mode reads:

  | Env var                                            | Required?                    | Default                                      |
  | -------------------------------------------------- | ---------------------------- | -------------------------------------------- |
  | `DATABASE_URL`                                     | yes                          | —                                            |
  | `NP_SECRET`                                        | no                           | auto-generated 64-char hex                   |
  | `SITE_URL`                                         | no                           | `http://localhost:3000`                      |
  | `NP_STORAGE_ADAPTER`                               | no                           | `local` (set to `s3` for S3)                 |
  | `NP_S3_BUCKET` / `NP_S3_REGION` / `NP_S3_ENDPOINT` | when `NP_STORAGE_ADAPTER=s3` | —                                            |
  | `TEST_DATABASE_URL`                                | no                           | —                                            |
  | `NP_SETUP_RUN_MIGRATIONS`                          | no                           | `true` (set to `false` to skip auto-migrate) |

  Additional fixes bundled in:
  - **Setup wizard output visibility.** `runChild` now spawns with `shell: true` so the chained `pnpm schema:gen && drizzle-kit generate` script's stderr flows through the wizard's tee. Some operators previously saw an empty `<details>` toggle in the UI even though direct terminal runs printed a full stack trace.
  - **Silent-fail guard.** If the spawned child exits non-zero but produces nothing on stdout/stderr, the captured output is replaced with a one-line placeholder pointing the operator at the direct-terminal-run workaround. Better than an empty toggle.
  - **NP_SECRET encoding unified to hex.** Wizard auto-generated secret now uses `randomBytes(32).toString("hex")` (64 chars) instead of `base64url` (~43 chars), matching what `create-nexpress --yes` writes. Same 32-byte entropy; unified encoding so the secret looks the same regardless of which path created the `.env`.

## 0.1.3

### Patch Changes

- eb1b3d5: Scaffolded `pnpm db:generate` failed on first run with "Invalid NexPress config — boot aborted before any service starts" even though `.env` had the values it asked for. Root cause: `scripts/generate-schema.ts` imported `@/nexpress.config` (which zod-validates `NP_SECRET` / `DATABASE_URL` at module-load time) without first loading `.env`. The `_load-env.ts` helper that `doctor.ts` already uses was just missing here. Adds the `import "./_load-env.js"` as the first import, matching the doctor / setup-wizard pattern.

## 0.1.2

### Patch Changes

- 7b31d50: Fix `npx create-nexpress` failing with "template not found: config/.gitignore". npm publish strips dot-prefixed files from the tarball as a default safety measure (so a published package can't ship a `.gitignore` or `.npmrc`), and the on-disk template was named `.gitignore` — so it disappeared from `create-nexpress@0.1.1` even though it existed in `dist/` locally. Renamed the template to `gitignore` (no dot) and updated the loader; the scaffolded project still receives `.gitignore` as the output filename.

## 0.1.1

### Patch Changes

- e062ed7: **0.1.1 — post-launch cleanup + first-time UX.**

  Bundles every change since the v0.1.0 first publish into one patch
  release. The npm registry stays on the 0.1.x track; 0.2.0 was
  attempted (and the version-PR landed locally) but the CI publish
  failed end-to-end due to npm 10 not supporting Trusted Publishing
  (npm 11.5.1+ required) — fixed in the release workflow, but the
  0.2.0 bump itself was premature for the size of changes shipped.

  ### `@nexpress/core`
  - `getPluginConfig` read/write asymmetry fixed (#664). `setPlugin`
    writes to `np_settings` for any pluginId; `getPluginConfig` now
    reads it back regardless of whether the plugin is registered.

  ### `@nexpress/admin`
  - Empty-state CTA on `/admin/collections/<slug>` (#666). Truly-empty
    collections render a "Create your first \<singular>" card instead
    of the generic "No documents found" line.
  - Dashboard welcome card → 5-step setup checklist (#666). Tracks
    site name set / first post published / theme chosen / production
    domain set.
  - Topbar user-menu trigger now has `aria-label="Open user menu"`
    (#664) so the e2e selector matches a stable accessible name.

  ### `@nexpress/theme-magazine`, `@nexpress/theme-portfolio`
  - `padding-inline-start` instead of `padding-left` on mobile sub-nav
    lists (#664). Makes RTL locales render with the correct leading
    edge.

  ### Internal (no operator-facing change)
  - Drizzle migration history squashed to a single `0000_init.sql`
    (#646). New installs run one migration to reach the v0.1 schema.
  - Repository transferred from `hahabsw/nexpress` to
    `nexpress-cms/nexpress` (#647). `repository.url` metadata updated
    across every published package.
  - Release workflow: `publish: pnpm run release` restored + npm 11+
    installed before publish so Trusted Publishing actually
    authenticates (#670). The v0.2.0 attempt's E404 was npm 10 not
    supporting the OIDC TP token, not a TP-config mistake.
  - CI noise reduction: docs / changesets / community-file paths
    no longer trigger main-push CI; E2E gated to PRs only.

## 0.1.0

### Minor Changes

- de22826: Publish-readiness sweep — package metadata, license, and publishability.

  Every `@nexpress/*` library and `create-nexpress` becomes publishable
  to npm: `"private": true` removed, full metadata added (description,
  license, repository with `directory`, author, bugs, homepage, keywords,
  engines.node), and a `prepublishOnly: "pnpm build"` safety net so a
  one-off `pnpm publish` from inside a package directory still rebuilds
  before tarball.

  A repo-root `LICENSE` (MIT) is added and copied into every published
  package's directory so each tarball ships its own license file (npm
  auto-includes LICENSE at the package root, but only if the file
  actually lives there — repo-root licenses don't propagate).

  `apps/web` (the reference app) stays `"private": true` — it's not a
  distributable package.

  No code change; this is publish-bookkeeping only. Versions move from
  `0.0.0` (or `0.1.0` for the existing plugin packages) to a coherent
  `0.1.0` floor when `pnpm changeset version` runs against all currently
  queued changesets.
