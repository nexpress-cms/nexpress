# @nexpress/plugin-sdk

## 0.4.8

### Patch Changes

- 2ebfae0: Track low stock, returns, failed order notifications, delayed dispatch, payment disputes and outbound delivery exceptions in scheduled Shop checks. Staff can review the evidence in Agent Studio, and site-authorized agents can read shift reports showing which items still need attention.
- Updated dependencies [2ebfae0]
- Updated dependencies [2ebfae0]
  - @nexpress/core@0.4.8
  - @nexpress/blocks@0.4.8

## 0.4.7

### Patch Changes

- Updated dependencies [1eed8ca]
- Updated dependencies [ab284fc]
- Updated dependencies [d785c92]
  - @nexpress/core@0.4.7
  - @nexpress/blocks@0.4.7

## 0.4.6

### Patch Changes

- Updated dependencies [b0ee8a7]
  - @nexpress/core@0.4.6
  - @nexpress/blocks@0.4.6

## 0.4.5

### Patch Changes

- Updated dependencies [307c4c1]
  - @nexpress/core@0.4.5
  - @nexpress/blocks@0.4.5

## 0.4.4

### Patch Changes

- @nexpress/blocks@0.4.4
- @nexpress/core@0.4.4

## 0.4.3

### Patch Changes

- 5560f00: Add exact Admin table row actions and trusted action invocation context, then use them for revision-safe Shop fulfillment, audited staff-only shipping-data access, shipment/30-day private-data deletion, owner tracking status, diagnostics, scaffolds, and documentation.
- 1b34745: Add bounded site-owned Shop carts for guests and members, including signed
  guest identity, revision-safe mutations, live product/variant quotes, cart
  skins, Admin health and cleanup, an hourly expiry task, and member identity on
  plugin API route requests. Checkout, payment, orders, and inventory reservation
  remain explicitly outside the contract.
- bd52dc5: Add an opt-in, one-MiB exact raw-body contract for signed plugin API callbacks, including early route validation, runtime and discovery metadata, OpenAPI projection, bounded dispatch, and a safe CLI scaffold example.
- d39f368: Add bounded binary plugin API responses and authenticated declarative Admin
  downloads, then let Shop carrier adapters retrieve already-booked PDF, PNG, or
  ZPL shipping labels through a PII-free, staff-audited, transient byte contract.
- Updated dependencies [5560f00]
- Updated dependencies [1b34745]
- Updated dependencies [33d4c85]
- Updated dependencies [772f58b]
- Updated dependencies [6b8cd26]
- Updated dependencies [bd52dc5]
- Updated dependencies [d39f368]
- Updated dependencies [cc2bc2c]
  - @nexpress/core@0.4.3
  - @nexpress/blocks@0.4.3

## 0.4.2

### Patch Changes

- 375234b: Stabilize the exact block prop schema contract across author types, runtime validation, Admin controls, public discovery, OpenAPI, plugin doctor, and generated plugin scaffolds. The unfinished `media` alias is removed in favor of `image`, and `patternMessage` is replaced by the type-neutral `validationMessage`.
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
- Updated dependencies [375234b]
  - @nexpress/core@0.4.2
  - @nexpress/blocks@0.4.2

## 0.4.1

### Patch Changes

- @nexpress/blocks@0.4.1
- @nexpress/core@0.4.1

## 0.4.0

### Minor Changes

- 3396b1c: Add one exact media record and image-variant contract across processing,
  persisted reads, URL resolution, plugin reads, Admin APIs, OpenAPI, cleanup,
  and storage diagnostics. Media URLs now use actual stored variant keys rather
  than guessed WebP paths, the built-in worker processes image jobs by default,
  and non-image uploads no longer enqueue Sharp work. Legacy `sizes.*.url`
  members are no longer canonical; remove the cached URL member before optional
  variant reprocessing so each entry contains storage metadata only.
  Plugin `ctx.media.getUrl` now accepts `{ variant, fallbackToOriginal }` and
  returns `null` when the media or required variant is absent; the previously
  declared on-demand transform argument was never implemented.
- 3d45e43: Make `np_sites` the single owner of site identity and add a closed,
  fail-closed framework settings registry across core services, Admin, plugin
  context, backup import/export, OpenAPI, and doctor. The new
  `@nexpress/core/settings` subpath exposes the exact site, SEO, registry, and
  validation contracts. General settings now accept only `site` and `seo`,
  plugin writes require the calling plugin to be loaded, and malformed persisted
  theme/plugin settings or migrator failures no longer reset silently. Full
  site-config imports and exports use format version 2 with top-level canonical
  site identity. Plugin ids now use one 128-character npm-shaped contract across
  the SDK, core host, scoped config keys, cache invalidation, and encoded
  Admin/API paths.
- 75e6c34: Give every content, auth, media, and render hook one exact typed data contract.
  Normalize content lifecycle payloads around document state, source, and
  principal; normalize media upload results; reject malformed dispatch data and
  unknown hook names at the core boundary; and diagnose values returned from
  fire-and-forget lifecycle handlers.
- ccad4ed: Replace the unused `render:afterPage` hook with one typed `render:beforePage`
  contribution contract, require function-based hook handlers, reject invalid
  hook registrations and render results, and restore the Analytics Lite
  body-end collector on public pages.

### Patch Changes

- 7d31c88: Unify theme definitions, persisted overrides, Admin/import APIs, plugin theme reads and writes, OpenAPI, and CSS generation behind one validated nested token contract.
- c10eb69: Complete the remaining plugin definition contracts: validate page templates,
  ICU translations, config schema/version/migrations, and lifecycle callbacks;
  run teardown and clean every source-owned contribution during reload or failed
  setup; expose template/translation inventories and conflicts in plugin doctor;
  remove the never-implemented custom-field registry; and align scaffolds,
  bundled examples, and author documentation.
- e0a2092: Add typed definition-level plugin actions, validate declarative Admin action
  ids and result kinds early, and surface missing, mismatched, duplicate,
  setup-untyped, and Admin-unreferenced actions through plugin doctor.
- 8cb026a: Validate plugin API route definitions and handler results, share their typed request/response contract across core and the SDK, support bodyless HEAD dispatch for GET routes, and teach plugin doctor and new scaffolds the canonical static-route rules.
- 81b3fb5: Validate plugin block definitions and prop schemas during definition and bootstrap, reject same-plugin duplicate types, report malformed and conflicting blocks in plugin doctor, and align the CLI scaffold and bundled block examples with the shared contract.
- f6fa9d1: Validate plugin page route patterns and handlers during definition and boot, fully dispatch raw-path `locale: "none"` routes, report malformed and duplicate routes in plugin doctor, and add a typed public page-route scaffold.
- 5522c32: Validate plugin page-builder pattern metadata, recursive block trees, block
  references, source assignment, duplicate ids, and cross-plugin ownership across
  the SDK, bootstrap, shared registry, and plugin doctor; derive pattern inventory
  metadata and align the block scaffold plus bundled callout example.
- 0944d13: Validate plugin scheduled task ids, five-field UTC cron expressions, handlers, duplicate registrations, and runtime results across the SDK and core host; report contract failures in plugin doctor and align the CLI scaffold and analytics example with the typed registry.
- Updated dependencies [bae7088]
- Updated dependencies [257e70f]
- Updated dependencies [7d31c88]
- Updated dependencies [8693411]
- Updated dependencies [3adebdb]
- Updated dependencies [fdcbfd3]
- Updated dependencies [1ff06a7]
- Updated dependencies [922c708]
- Updated dependencies [ab83768]
- Updated dependencies [080fcbf]
- Updated dependencies [257b120]
- Updated dependencies [773bd1a]
- Updated dependencies [21d4748]
- Updated dependencies [c10eb69]
- Updated dependencies [4cef9c8]
- Updated dependencies [a678bb5]
- Updated dependencies [b44257f]
- Updated dependencies [3eb1af7]
- Updated dependencies [27a4f0e]
- Updated dependencies [9eea115]
- Updated dependencies [2e35374]
- Updated dependencies [f3dee13]
- Updated dependencies [ba9f730]
- Updated dependencies [e58c4c8]
- Updated dependencies [f7ee76e]
- Updated dependencies [23c1f69]
- Updated dependencies [fdd684d]
- Updated dependencies [f8ef45e]
- Updated dependencies [cef1583]
- Updated dependencies [3396b1c]
- Updated dependencies [c0a7da6]
- Updated dependencies [bedb705]
- Updated dependencies [91867cc]
- Updated dependencies [3d45e43]
- Updated dependencies [2dce282]
- Updated dependencies [75e6c34]
- Updated dependencies [e0a2092]
- Updated dependencies [8cb026a]
- Updated dependencies [81b3fb5]
- Updated dependencies [f6fa9d1]
- Updated dependencies [5522c32]
- Updated dependencies [0944d13]
- Updated dependencies [ccad4ed]
- Updated dependencies [763ce4a]
  - @nexpress/blocks@0.4.0
  - @nexpress/core@0.4.0

## 0.3.26

### Patch Changes

- 61d3c2e: Align media hook actor payloads with content hooks: staff and member uploads now expose a polymorphic `principal`, member uploads emit `media:beforeUpload`, and plugin hook context types accept `user: null` for member-authored operations.
- Updated dependencies [64c6c7e]
- Updated dependencies [11e3007]
- Updated dependencies [61d3c2e]
- Updated dependencies [1b3fa11]
- Updated dependencies [e81ebaa]
- Updated dependencies [192270e]
  - @nexpress/core@0.3.26
  - @nexpress/blocks@0.3.26

## 0.3.25

### Patch Changes

- Updated dependencies [d48a1c8]
- Updated dependencies [2b72360]
- Updated dependencies [a96907c]
- Updated dependencies [2c95312]
  - @nexpress/core@0.3.25
  - @nexpress/blocks@0.3.25

## 0.3.24

### Patch Changes

- @nexpress/blocks@0.3.24
- @nexpress/core@0.3.24

## 0.3.23

### Patch Changes

- @nexpress/blocks@0.3.23
- @nexpress/core@0.3.23

## 0.3.22

### Patch Changes

- Updated dependencies [7a28472]
- Updated dependencies [31f1868]
  - @nexpress/core@0.3.22
  - @nexpress/blocks@0.3.22

## 0.3.21

### Patch Changes

- Updated dependencies [edfc9ae]
- Updated dependencies [b5b9074]
  - @nexpress/core@0.3.21
  - @nexpress/blocks@0.3.21

## 0.3.20

### Patch Changes

- 769473f: Improve plugin authoring/install UX in the admin registry. The discover API now returns install,
  registration, and verification hints for each npm result, and the admin Browse registry dialog can
  copy both the install command and the matching `nexpress.config.ts` registration snippet. Plugin
  author docs now reflect the current auto-form `.refine()` support and plugin object registration
  shape.
  - @nexpress/blocks@0.3.20
  - @nexpress/core@0.3.20

## 0.3.19

### Patch Changes

- @nexpress/blocks@0.3.19
- @nexpress/core@0.3.19

## 0.3.18

### Patch Changes

- @nexpress/blocks@0.3.18
- @nexpress/core@0.3.18

## 0.3.17

### Patch Changes

- Updated dependencies [6d55e54]
  - @nexpress/blocks@0.3.17
  - @nexpress/core@0.3.17

## 0.3.16

### Patch Changes

- @nexpress/blocks@0.3.16
- @nexpress/core@0.3.16

## 0.3.15

### Patch Changes

- @nexpress/blocks@0.3.15
- @nexpress/core@0.3.15

## 0.3.14

### Patch Changes

- Updated dependencies [bf8ca4d]
  - @nexpress/core@0.3.14
  - @nexpress/blocks@0.3.14

## 0.3.13

### Patch Changes

- @nexpress/blocks@0.3.13
- @nexpress/core@0.3.13

## 0.3.12

### Patch Changes

- @nexpress/blocks@0.3.12
- @nexpress/core@0.3.12

## 0.3.11

### Patch Changes

- @nexpress/blocks@0.3.11
- @nexpress/core@0.3.11

## 0.3.10

### Patch Changes

- Updated dependencies [45bca0d]
  - @nexpress/core@0.3.10
  - @nexpress/blocks@0.3.10

## 0.3.9

### Patch Changes

- @nexpress/blocks@0.3.9
- @nexpress/core@0.3.9

## 0.3.8

### Patch Changes

- b331118: Add bundled analytics-lite and webhook-relay plugin examples, and derive admin,
  page-route, and scheduled-task capabilities from `definePlugin()` declarations.
  Also derive page-route and scheduled-task catalog metadata and add typed admin
  action result helpers. Add plugin storage append/listValues helpers for
  event-log style plugin data. Add typed admin action registration helpers and
  pass the runtime context into action handlers. Update plugin scaffolds/tests
  around the newer authoring surface and document the `allowedHosts: ["*"]`
  escape hatch for operator-configured integration endpoints.
- Updated dependencies [b331118]
  - @nexpress/core@0.3.8
  - @nexpress/blocks@0.3.8

## 0.3.7

### Patch Changes

- @nexpress/blocks@0.3.7
- @nexpress/core@0.3.7

## 0.3.6

### Patch Changes

- @nexpress/blocks@0.3.6
- @nexpress/core@0.3.6

## 0.3.5

### Patch Changes

- @nexpress/blocks@0.3.5
- @nexpress/core@0.3.5

## 0.3.4

### Patch Changes

- Updated dependencies [4d997b8]
  - @nexpress/core@0.3.4
  - @nexpress/blocks@0.3.4

## 0.3.3

### Patch Changes

- Updated dependencies [3072b40]
  - @nexpress/core@0.3.3
  - @nexpress/blocks@0.3.3

## 0.3.2

### Patch Changes

- Updated dependencies [131d969]
- Updated dependencies [1fe61de]
- Updated dependencies [4e75c7a]
- Updated dependencies [0c5b8d9]
  - @nexpress/core@0.3.2
  - @nexpress/blocks@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies [07c763b]
- Updated dependencies [4067401]
- Updated dependencies [3de8716]
- Updated dependencies [1eb6255]
- Updated dependencies [712c11c]
- Updated dependencies [d76a0c9]
- Updated dependencies [d76a0c9]
- Updated dependencies [4d38283]
- Updated dependencies [88bd29b]
- Updated dependencies [48ce0d1]
- Updated dependencies [6f46b5a]
- Updated dependencies [17c90d6]
  - @nexpress/core@0.3.1
  - @nexpress/blocks@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies [ab3afa7]
  - @nexpress/core@0.3.0
  - @nexpress/blocks@0.3.0

## 0.2.2

### Patch Changes

- Updated dependencies [e733d47]
  - @nexpress/core@0.2.2
  - @nexpress/blocks@0.2.2

## 0.2.1

### Patch Changes

- @nexpress/blocks@0.2.1
- @nexpress/core@0.2.1

## 0.2.0

### Patch Changes

- @nexpress/blocks@0.2.0
- @nexpress/core@0.2.0

## 0.1.6

### Patch Changes

- @nexpress/blocks@0.1.6
- @nexpress/core@0.1.6

## 0.1.5

### Patch Changes

- @nexpress/blocks@0.1.5
- @nexpress/core@0.1.5

## 0.1.3

### Patch Changes

- Updated dependencies [bb6f71c]
  - @nexpress/core@0.1.3
  - @nexpress/blocks@0.1.3

## 0.1.2

### Patch Changes

- @nexpress/core@0.1.2
- @nexpress/blocks@0.1.2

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

- Updated dependencies [e062ed7]
  - @nexpress/core@0.1.1
  - @nexpress/blocks@0.1.1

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

### Patch Changes

- Updated dependencies [952483c]
- Updated dependencies [4c01668]
- Updated dependencies [75f65a2]
- Updated dependencies [de22826]
  - @nexpress/core@0.1.0
