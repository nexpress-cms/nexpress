# @nexpress/cli

## 0.4.8

### Patch Changes

- Updated dependencies [2ebfae0]
- Updated dependencies [2ebfae0]
  - @nexpress/core@0.4.8
  - @nexpress/mcp@0.4.8

## 0.4.7

### Patch Changes

- Updated dependencies [1eed8ca]
- Updated dependencies [ab284fc]
- Updated dependencies [d785c92]
  - @nexpress/core@0.4.7
  - @nexpress/mcp@0.4.7

## 0.4.6

### Patch Changes

- Updated dependencies [b0ee8a7]
  - @nexpress/core@0.4.6

## 0.4.5

### Patch Changes

- Updated dependencies [307c4c1]
  - @nexpress/core@0.4.5

## 0.4.4

### Patch Changes

- 83423e2: Add a local-only `nexpress feedback` support report that exposes only installed NexPress versions, bounded runtime identifiers, and Doctor check IDs/states, then connect fresh scaffolds and the public feedback form to that redacted handoff.
  - @nexpress/core@0.4.4

## 0.4.3

### Patch Changes

- 5560f00: Add exact Admin table row actions and trusted action invocation context, then use them for revision-safe Shop fulfillment, audited staff-only shipping-data access, shipment/30-day private-data deletion, owner tracking status, diagnostics, scaffolds, and documentation.
- 9414257: Add durable provider-neutral full refunds with audited Admin actions, resumable provider confirmation, safe inventory compensation, owner and Doctor projections, and exact Toss payment cancellation.
- 909c42f: Add independent provider-neutral reverse-shipment webhook and polling contracts over active Shop return logistics, with owner status, Admin and Doctor diagnostics, scaffold guidance, and no automatic warehouse receipt, inventory restoration, or refund.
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

## 0.4.2

### Patch Changes

- 375234b: Stabilize the exact block prop schema contract across author types, runtime validation, Admin controls, public discovery, OpenAPI, plugin doctor, and generated plugin scaffolds. The unfinished `media` alias is removed in favor of `image`, and `patternMessage` is replaced by the type-neutral `validationMessage`.
- 375234b: Scope plugin activation to one site through sparse activation overrides while
  keeping configured code loaded process-wide. Gate dispatch, Admin and public
  contributions, OAuth, transfer, ops, and scheduled executions by the same site
  snapshot; preserve active owners across block, pattern, and template collisions.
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

## 0.4.1

### Patch Changes

- @nexpress/core@0.4.1

## 0.4.0

### Patch Changes

- bae7088: Require explicit translation intent on textual block props and round-trip declared nested block, array, and rich-text content through validated XLIFF units.
- c10eb69: Complete the remaining plugin definition contracts: validate page templates,
  ICU translations, config schema/version/migrations, and lifecycle callbacks;
  run teardown and clean every source-owned contribution during reload or failed
  setup; expose template/translation inventories and conflicts in plugin doctor;
  remove the never-implemented custom-field registry; and align scaffolds,
  bundled examples, and author documentation.
- 2dce282: Add a complete theme definition contract across module evaluation, config
  resolution, core registration, Next bootstrap, and CLI installation. Theme
  metadata, requirements, settings, routes, templates, tokens, translations,
  blocks, patterns, member/SEO contributions, and seed content now fail early
  with precise locations instead of being filtered or deferred until render.
- 75e6c34: Give every content, auth, media, and render hook one exact typed data contract.
  Normalize content lifecycle payloads around document state, source, and
  principal; normalize media upload results; reject malformed dispatch data and
  unknown hook names at the core boundary; and diagnose values returned from
  fire-and-forget lifecycle handlers.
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
- ccad4ed: Replace the unused `render:afterPage` hook with one typed `render:beforePage`
  contribution contract, require function-based hook handlers, reject invalid
  hook registrations and render results, and restore the Analytics Lite
  body-end collector on public pages.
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
- Updated dependencies [f6fa9d1]
- Updated dependencies [0944d13]
- Updated dependencies [ccad4ed]
- Updated dependencies [763ce4a]
  - @nexpress/core@0.4.0

## 0.3.26

### Patch Changes

- a66141f: Add a local theme authoring path with `nexpress create theme`, workspace-theme registration support in `theme add`, and fresh-scaffold `packages/themes/*` workspace coverage.
- Updated dependencies [64c6c7e]
- Updated dependencies [11e3007]
- Updated dependencies [61d3c2e]
- Updated dependencies [1b3fa11]
- Updated dependencies [e81ebaa]
- Updated dependencies [192270e]
  - @nexpress/core@0.3.26

## 0.3.25

### Patch Changes

- 44b754d: Improve admin preview authoring so new and dirty documents save first, then open the server-resolved public preview route.
- Updated dependencies [d48a1c8]
- Updated dependencies [2b72360]
- Updated dependencies [a96907c]
- Updated dependencies [2c95312]
  - @nexpress/core@0.3.25

## 0.3.24

### Patch Changes

- @nexpress/core@0.3.24

## 0.3.23

### Patch Changes

- @nexpress/core@0.3.23

## 0.3.22

### Patch Changes

- 2c85715: Add an admin recovery action for stale active themes after removal and surface the same repair path in theme removal guidance.
- 488d485: Update `nexpress create admin-plugin` to scaffold a `configSchema` auto-form instead of the legacy `admin.settings.fields` form, including the required `zod` dependency.
- d701bf8: Add `nexpress theme remove` as the friendly counterpart to `theme add`, while keeping `theme:uninstall` as a legacy alias.
- 78fa3c1: Detect generated local plugin workspace packages during `nexpress plugin add`
  and install them with `pnpm --workspace` instead of querying the npm registry.
- 3475f0e: Improve plugin install follow-up guidance and plugin doctor remediation commands.
- 5ffb38e: Improve local plugin authoring by adding project-root scaffold destinations,
  clearer generated registration instructions, and preflight checks for malformed
  or unbuilt local plugin packages.
- e00a036: Improve plugin lifecycle guidance by adding restart and doctor verification steps after plugin
  removal, clearer manual removal recovery output, and a copyable plugin doctor command in Admin.
- f53706b: Improve generated plugin scaffold guidance with build, restart, doctor verification, and removal
  steps in the README and CLI success output.
- ca20077: Make local plugin scaffolds work cleanly inside fresh `create-nexpress` projects by reserving `packages/plugins/*` as a workspace, inheriting the site's installed NexPress dependency ranges, generating the correct plugin `tsconfig` extends path, and adding CI smoke coverage that creates, installs, typechecks, and builds every plugin starter.
- d0cd3b9: Clean up theme registrations before generating uninstall migrations so removed theme fields do not get auto-merged back into collection schemas.
- Updated dependencies [7a28472]
- Updated dependencies [31f1868]
  - @nexpress/core@0.3.22

## 0.3.21

### Patch Changes

- 20611f6: Emit and document silent pnpm project commands for machine-readable ops,
  release, and runbook JSON flows so copied `--json` commands produce parseable
  stdout without package-manager banners.
- Updated dependencies [edfc9ae]
- Updated dependencies [b5b9074]
  - @nexpress/core@0.3.21

## 0.3.20

### Patch Changes

- f0aba7d: Add a local ops contract registry. Generated projects now include `ops:contracts`,
  which reports shipped ops/release/runbook JSON contracts, artifact behavior,
  approval requirements, and explicitly deferred destructive surfaces. The
  project-side `nexpress ops` CLI now delegates the shipped local ops commands
  covered by that registry, while the agent-operated ops docs mark the v0.x local
  CLI track complete and record the remaining remote/destructive work as
  deferred.
  - @nexpress/core@0.3.20

## 0.3.19

### Patch Changes

- @nexpress/core@0.3.19

## 0.3.18

### Patch Changes

- @nexpress/core@0.3.18

## 0.3.17

### Patch Changes

- 3d69724: Add the first agent-operated ops status contract, scaffold wiring, and `nexpress ops status` handoff.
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
  - @nexpress/core@0.3.17

## 0.3.16

### Patch Changes

- @nexpress/core@0.3.16

## 0.3.15

### Patch Changes

- @nexpress/core@0.3.15

## 0.3.14

### Patch Changes

- Updated dependencies [bf8ca4d]
  - @nexpress/core@0.3.14

## 0.3.13

### Patch Changes

- @nexpress/core@0.3.13

## 0.3.12

### Patch Changes

- @nexpress/core@0.3.12

## 0.3.11

### Patch Changes

- @nexpress/core@0.3.11

## 0.3.10

### Patch Changes

- Updated dependencies [45bca0d]
  - @nexpress/core@0.3.10

## 0.3.9

### Patch Changes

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

## 0.3.7

### Patch Changes

- @nexpress/core@0.3.7

## 0.3.6

### Patch Changes

- @nexpress/core@0.3.6

## 0.3.5

### Patch Changes

- @nexpress/core@0.3.5

## 0.3.4

### Patch Changes

- Updated dependencies [4d997b8]
  - @nexpress/core@0.3.4

## 0.3.3

### Patch Changes

- Updated dependencies [3072b40]
  - @nexpress/core@0.3.3

## 0.3.2

### Patch Changes

- Updated dependencies [131d969]
- Updated dependencies [1fe61de]
- Updated dependencies [4e75c7a]
- Updated dependencies [0c5b8d9]
  - @nexpress/core@0.3.2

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

## 0.3.0

### Patch Changes

- Updated dependencies [ab3afa7]
  - @nexpress/core@0.3.0

## 0.2.2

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

- Updated dependencies [e733d47]
  - @nexpress/core@0.2.2

## 0.2.1

### Patch Changes

- @nexpress/core@0.2.1

## 0.2.0

### Patch Changes

- @nexpress/core@0.2.0

## 0.1.6

### Patch Changes

- @nexpress/core@0.1.6

## 0.1.5

### Patch Changes

- @nexpress/core@0.1.5

## 0.1.3

### Patch Changes

- Updated dependencies [bb6f71c]
  - @nexpress/core@0.1.3

## 0.1.2

### Patch Changes

- @nexpress/core@0.1.2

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
