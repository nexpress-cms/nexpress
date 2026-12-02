import type { ZodType } from "zod";
import type {
  NpBlockDefinition,
  NpBlockRenderContext,
  NpPatternDefinition,
} from "@nexpress/blocks";
import type {
  PluginAdminExtension,
  NpAuthAfterLoginHookData,
  NpAuthAfterRegisterHookData,
  NpAuthBeforeLogoutHookData,
  NpContentAfterCreateHookData,
  NpContentAfterDeleteHookData,
  NpContentAfterPublishHookData,
  NpContentAfterUpdateHookData,
  NpContentBeforeCreateHookData,
  NpContentBeforeDeleteHookData,
  NpContentBeforePublishHookData,
  NpContentBeforeUnpublishHookData,
  NpContentBeforeUpdateHookData,
  NpContentHookSource,
  NpFieldConfig,
  NpHookPrincipal as NpCoreHookPrincipal,
  NpMediaAfterUploadHookData,
  NpMediaBeforeUploadHookData,
  NpMediaUploadFile,
  NpMediaUploadResult,
  NpPluginDocument,
  NpReadonlyPluginDocument,
  NpPluginHookDataMap,
  NpPluginHookName,
  NpPluginMember,
  NpPluginUser as NpCorePluginUser,
  NpPluginApiRouteBodyMode,
  NpPluginApiRouteMethod,
  NpPluginApiRouteResponseMode,
  NpPluginApiRouteRequest as NpCorePluginApiRouteRequest,
  NpPluginApiRouteResponse as NpCorePluginApiRouteResponse,
  NpPluginPageRouteLocale,
  NpPluginPageRouteSurface,
  NpPageTemplateDefinition,
  NpRenderHookData as NpCoreRenderHookData,
} from "@nexpress/core";
import type {
  NpThemeTokens as NpCoreThemeTokens,
  NpThemeTokensOverlay as NpCoreThemeTokensOverlay,
} from "@nexpress/core/theme";
import type {
  NpGetMediaUrlOptions,
  NpMediaFocalPoint,
  NpMediaStatus,
  NpMediaVariants,
} from "@nexpress/core/media-contract";
import type { NpSiteGeneralSettings } from "@nexpress/core/settings";

import type { NpPluginManifest, NpPluginManifestResolved } from "./manifest.js";

// Re-export NpBlockDefinition so plugin authors get a single
// import: definePlugin({ blocks: [...] }) typed via the same
// package they reach for everything else.
export type { NpBlockDefinition, NpPattern, NpPatternDefinition } from "@nexpress/blocks";

export const npPluginCapabilities = [
  "content:read",
  "content:write",
  "content:delete",
  "media:read",
  "media:write",
  "media:delete",
  "settings:read",
  "settings:write",
  "theme:read",
  "theme:write",
  "admin:panel",
  "admin:dashboard",
  "admin:collection-tab",
  "api:route",
  "site:route",
  "network:fetch",
  "storage:kv",
  "hooks:content",
  "hooks:auth",
  "hooks:render",
  "hooks:scheduled",
  "hooks:media",
] as const;

/**
 * Map from a `ctx.<namespace>.<method>` call to the capability that gates
 * it. Plugin authors and the admin UI both read this — authors to know
 * which capabilities to declare, the admin to render a "this plugin can
 * do X" summary alongside each entry in `/admin/plugins`.
 *
 * Methods that are NOT gated (e.g. `ctx.cache.*`, `ctx.log.*`, `ctx.errors.*`,
 * `ctx.next.*`, `ctx.actions.*`) are deliberately omitted: they're either
 * in-process bookkeeping that costs nothing, or already gated upstream
 * (action dispatch is admin-only at the API layer).
 */
export const npCapabilityToCtxMembers: Readonly<Record<NpPluginCapability, readonly string[]>> =
  Object.freeze({
    "content:read": ["content.find", "content.findOne", "content.count"],
    "content:write": ["content.create", "content.update"],
    "content:delete": ["content.delete"],
    "media:read": ["media.list", "media.getById", "media.getUrl"],
    "media:write": ["media.upload"],
    "media:delete": ["media.delete"],
    "settings:read": ["settings.getSite", "settings.getPlugin"],
    "settings:write": ["settings.setPlugin"],
    "theme:read": ["theme.getTokens"],
    "theme:write": ["theme.setTokens"],
    "admin:panel": [],
    "admin:dashboard": [],
    "admin:collection-tab": [],
    "api:route": ["routes[].handler"],
    "site:route": [],
    "network:fetch": ["http.fetch"],
    "storage:kv": [
      "storage.get",
      "storage.set",
      "storage.delete",
      "storage.list",
      "storage.has",
      "storage.append",
      "storage.listValues",
    ],
    "hooks:content": ["hooks.content:*"],
    "hooks:auth": ["hooks.auth:*"],
    "hooks:render": ["hooks.render:*"],
    "hooks:scheduled": ["hooks.scheduled:*"],
    "hooks:media": ["hooks.media:*"],
  });

export type NpPluginCapability = (typeof npPluginCapabilities)[number];

export const npPluginAgentCategories = [
  "seo",
  "analytics",
  "ecommerce",
  "forms",
  "social",
  "media",
  "security",
  "performance",
  "i18n",
  "email",
  "integration",
  "content",
  "layout",
  "navigation",
  "utility",
] as const;

export type NpPluginAgentCategory = (typeof npPluginAgentCategories)[number];

export const npHookNames = [
  "content:beforeCreate",
  "content:afterCreate",
  "content:beforeUpdate",
  "content:afterUpdate",
  "content:beforeDelete",
  "content:afterDelete",
  "content:beforePublish",
  "content:afterPublish",
  "content:beforeUnpublish",
  "auth:afterLogin",
  "auth:beforeLogout",
  "auth:afterRegister",
  "render:beforePage",
  "media:beforeUpload",
  "media:afterUpload",
] as const satisfies readonly NpPluginHookName[];

export type NpHookName = NpPluginHookName;

export const npRouteMethods = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
] as const satisfies readonly NpPluginApiRouteMethod[];

export type NpRouteMethod = NpPluginApiRouteMethod;
export type NpRouteBodyMode = NpPluginApiRouteBodyMode;
export type NpRouteResponseMode = NpPluginApiRouteResponseMode;

export type NpPluginUser = NpCorePluginUser;
export type NpHookPrincipal = NpCoreHookPrincipal;

export type {
  NpAuthAfterLoginHookData,
  NpAuthAfterRegisterHookData,
  NpAuthBeforeLogoutHookData,
  NpContentAfterCreateHookData,
  NpContentAfterDeleteHookData,
  NpContentAfterPublishHookData,
  NpContentAfterUpdateHookData,
  NpContentBeforeCreateHookData,
  NpContentBeforeDeleteHookData,
  NpContentBeforePublishHookData,
  NpContentBeforeUnpublishHookData,
  NpContentBeforeUpdateHookData,
  NpContentHookSource,
  NpMediaAfterUploadHookData,
  NpMediaBeforeUploadHookData,
  NpMediaUploadFile,
  NpMediaUploadResult,
  NpPluginDocument,
  NpReadonlyPluginDocument,
  NpPluginMember,
};

/**
 * Legacy plugin-block declaration shape from a never-implemented
 * design (component-string indirection). Kept around as a type
 * export only — `NpPluginDefinition.blocks` now expects real
 * `NpBlockDefinition[]` from `@nexpress/blocks` so plugins can
 * pass actual render functions.
 *
 * @deprecated Will be removed before 1.0. Use `NpBlockDefinition`.
 */
export interface NpBlockRegistration {
  type: string;
  label: string;
  description?: string;
  component: string;
  propsSchema: Record<string, unknown>;
  thumbnail?: string;
  defaultProps?: Record<string, unknown>;
  usesTokens?: string[];
  styleSlots?: Record<string, string>;
}

/**
 * Declarative admin extension surface for plugins. Plugins describe what
 * they want shown — a settings form, a metric, a button, a table — and
 * the core admin renders it using its own UI primitives. Plugins never
 * ship UI code, so there's no framework coupling, no bundle bloat, and
 * no sandbox problem.
 *
 * Custom / bespoke UI (dashboards, visual editors, live charts) is an
 * explicit non-goal of this API — plugins that need that should serve
 * their own admin page at `/api/plugins/:id/...` and link to it.
 */

/**
 * Plugin settings form. Reuses the same `NpFieldConfig` shape the
 * collection editor renders, so the admin primitives can be used directly
 * via FieldRenderer. Values persist as plugin config in `np_settings`
 * under `plugin.config:<id>` and save through
 * `PUT /api/admin/plugins/:id/config`.
 */
export interface NpAdminSettingsExtension {
  title?: string;
  description?: string;
  /** Reuses the collection field system — renders via FieldRenderer. */
  fields: NpFieldConfig[];
}

/**
 * Dashboard widget. Admin calls the referenced plugin action and renders
 * the returned value using the `kind`-specific primitive.
 *
 *  - `"metric"`: action returns `{ value: string | number, delta?: string }`.
 *  - `"status"`: action returns `{ level: "ok" | "warn" | "error", message: string }`.
 */
export interface NpAdminWidgetExtension {
  id: string;
  label: string;
  kind: "metric" | "status";
  /** Key from definition-level `actions`, or a compatible setup registration id. */
  actionId: string;
  /** Optional help text shown under the widget label. */
  description?: string;
}

/**
 * Button that triggers a plugin action. Optional confirm message; result is
 * surfaced as a toast.
 */
export interface NpAdminActionExtension {
  id: string;
  label: string;
  /** Key from definition-level `actions`, or a compatible setup registration id. */
  actionId: string;
  /** Shown in a confirmation dialog before dispatch. Omit to skip confirm. */
  confirm?: string;
  description?: string;
}

/**
 * Read-only data table. Admin calls the action to populate rows; the action
 * returns `{ rows, total }` where each row matches the column keys.
 */
export interface NpAdminTableExtension {
  id: string;
  label: string;
  columns: Array<{ name: string; label: string }>;
  /** Table action that returns `{ rows: Record<string, unknown>[], total: number }`. */
  rowsActionId: string;
  /** Optional actions rendered for each returned row. */
  rowActions?: NpAdminTableRowActionExtension[];
  emptyMessage?: string;
}

interface NpAdminTableRowActionFieldBase {
  name: string;
  label: string;
  required?: boolean;
  placeholder?: string;
}

export type NpAdminTableRowActionField = NpAdminTableRowActionFieldBase &
  (
    | { type: "text" | "textarea"; options?: never }
    | { type: "select"; options: Array<{ label: string; value: string }> }
  );

/**
 * General action dispatched from one Admin table row. Only the named
 * `rowFields` are copied from the table result, so hidden row values never
 * become an implicit client-to-handler contract.
 */
interface NpAdminTableRowActionBase {
  id: string;
  label: string;
  visibleWhen?: { field: string; oneOf: Array<string | number | boolean> };
  description?: string;
}

export interface NpAdminTableRowDispatchActionExtension extends NpAdminTableRowActionBase {
  type?: "action";
  actionId: string;
  rowFields: string[];
  fields?: NpAdminTableRowActionField[];
  confirm?: string;
  /** `details` keeps successful structured data visible until dismissed. */
  result?: "toast" | "details";
}

/**
 * Same-origin download backed by one declared authenticated binary GET route.
 * Query values are copied only from the explicitly named table row fields.
 */
export interface NpAdminTableRowDownloadActionExtension extends NpAdminTableRowActionBase {
  type: "download";
  routePath: string;
  query: Array<{ name: string; rowField: string }>;
}

export type NpAdminTableRowActionExtension =
  NpAdminTableRowDispatchActionExtension | NpAdminTableRowDownloadActionExtension;

export interface NpAdminMetricResult {
  value: string | number;
  delta?: string;
}

export type NpAdminStatusLevel = "ok" | "warn" | "error";

export interface NpAdminStatusResult {
  level: NpAdminStatusLevel;
  message: string;
}

export interface NpAdminTableResult<
  TRow extends Record<string, unknown> = Record<string, unknown>,
> {
  rows: TRow[];
  total: number;
}

/**
 * Per-document sidebar Card injected into the collection edit view.
 * Reuses the widget / action kinds from the plugin admin page but scoped
 * to the currently-edited document — admin passes `{ collection, documentId }`
 * in the action dispatch body so plugins can compute per-doc metrics or
 * act on the current doc.
 *
 * `collections: "*"` shows the tab on every collection. Use sparingly.
 */
export interface NpCollectionTabExtension {
  id: string;
  label: string;
  collections: string[] | "*";
  widgets?: NpAdminWidgetExtension[];
  actions?: NpAdminActionExtension[];
  description?: string;
}

/**
 * Widget surfaced on the global `/admin` dashboard. Same shape as a plugin
 * admin page widget, but the admin aggregates `dashboardWidgets` from every
 * registered plugin into one strip. The referenced action is dispatched with
 * an empty payload — dashboard widgets are global, not per-document.
 *
 * Requires the `admin:dashboard` capability.
 */
export interface NpAdminDashboardWidgetExtension extends NpAdminWidgetExtension {
  /**
   * Optional ordering hint when multiple plugins contribute widgets. Lower
   * numbers render first. Plugins without a priority fall to the end in
   * registration order.
   */
  priority?: number;
}

export interface NpAdminExtension {
  studioRecipes?: PluginAdminExtension["studioRecipes"];
  settings?: NpAdminSettingsExtension;
  widgets?: NpAdminWidgetExtension[];
  actions?: NpAdminActionExtension[];
  tables?: NpAdminTableExtension[];
  collectionTabs?: NpCollectionTabExtension[];
  dashboardWidgets?: NpAdminDashboardWidgetExtension[];
}

/**
 * Declarative page-render contribution returned by a `render:beforePage`
 * hook. The host collects contributions from every plugin that handles
 * the hook, flattens them, and renders the tags as real DOM elements via
 * React 19 head hoisting. Plugins don't render React directly — they
 * describe what should appear, and the host emits it.
 *
 * Use cases: SEO meta tags, canonical URLs, JSON-LD, analytics scripts,
 * third-party widget loaders. For anything richer (inline components,
 * interactive widgets), plugins should ship a block instead.
 *
 * SECURITY NOTE: `attrs` values and `children` are rendered into markup
 * with React's default escaping for attributes/text, but `<script>`
 * `children` is injected as an inline script body. Plugins are trusted
 * code in v1 — review them before installing.
 */
export interface NpRenderContribution {
  /** Tags hoisted into `<head>` — meta, link, script, style. */
  head?: NpHeadEntry[];
  /** Tags appended just before `</body>` — typically analytics scripts. */
  bodyEnd?: NpBodyEntry[];
}

export type NpHeadEntry =
  | { tag: "meta"; attrs: Record<string, string> }
  | { tag: "link"; attrs: Record<string, string> }
  | { tag: "script"; attrs?: Record<string, string>; children?: string }
  | { tag: "style"; attrs?: Record<string, string>; children: string };

export type NpBodyEntry =
  | { tag: "script"; attrs?: Record<string, string>; children?: string }
  | { tag: "noscript"; children: string };

/**
 * Data passed to `render:beforePage` handlers. `document` is the resolved
 * page/post record the request is about to render. `collection` is the
 * registered collection slug (e.g. `"pages"`, `"posts"`). `slug` is the
 * URL path slug the renderer resolved it from.
 */
export type NpRenderHookData = NpCoreRenderHookData;

export type NpRenderHookResult =
  NpRenderContribution | null | undefined | Promise<NpRenderContribution | null | undefined>;

export interface NpContentFilterOperator {
  equals?: unknown;
  notEquals?: unknown;
  in?: unknown[];
  notIn?: unknown[];
  contains?: string;
  startsWith?: string;
  endsWith?: string;
  exists?: boolean;
  gt?: number | string | Date;
  gte?: number | string | Date;
  lt?: number | string | Date;
  lte?: number | string | Date;
}

export interface NpContentWhere {
  and?: NpContentWhere[];
  or?: NpContentWhere[];
  // Index signature is deliberately broad: plugins may pass direct values
  // (string, number, Date, etc.) alongside the structured operators.
  [field: string]: unknown;
}

export interface NpContentQuery {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  select?: string[];
  where?: NpContentWhere;
  draft?: boolean;
}

export interface NpContentItem {
  id: string;
  collection?: string;
  slug?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface NpContentResult {
  docs: NpContentItem[];
  totalDocs: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/** `ctx.media.getUrl` resolves pre-generated variants, not on-demand transforms. */
export type NpMediaUrlOptions = NpGetMediaUrlOptions;

export interface NpMediaQuery {
  page?: number;
  limit?: number;
  search?: string;
  mimeType?: string;
  folder?: string;
  tags?: string[];
}

export interface NpMediaItem {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  url?: string;
  alt?: string;
  width?: number;
  height?: number;
  metadata?: {
    status: NpMediaStatus;
    storageKey: string;
    hash: string;
    folderId: string | null;
    focalPoint: NpMediaFocalPoint | null;
    sizes: NpMediaVariants | null;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface NpMediaResult {
  docs: NpMediaItem[];
  totalDocs: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface NpMediaUpload {
  filename: string;
  mimeType: string;
  alt?: string;
  folder?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface NpReadableStreamLike<T = Uint8Array> extends AsyncIterable<T> {
  cancel?(reason?: unknown): Promise<void>;
}

export type NpUploadInput = Uint8Array | ArrayBuffer | NpReadableStreamLike<Uint8Array>;

export type NpFetchBody =
  string | Uint8Array | ArrayBuffer | ArrayBufferView | Record<string, unknown> | null;

export interface NpFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: NpFetchBody;
  timeoutMs?: number;
}

export interface NpFetchResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  body?: unknown;
}

export type NpSiteSettings = NpSiteGeneralSettings;

export type NpThemeTokens = NpCoreThemeTokens;
export type NpThemeTokensOverlay = NpCoreThemeTokensOverlay;

export type NpRouteRequest = NpCorePluginApiRouteRequest;
export type NpRouteResponse = NpCorePluginApiRouteResponse;

export type NpActionHandler<TConfig = Record<string, unknown>, TData = unknown> = (
  data: unknown,
  ctx: NpPluginContext<TConfig>,
) => Promise<NpActionResult<TData>>;

export interface NpActionResult<TData = unknown> {
  ok: boolean;
  data?: TData;
  error?: string;
}

/**
 * Result contract attached to a definition-level plugin action.
 *
 * `"action"` is the general-purpose shape consumed by admin buttons and
 * inter-plugin dispatch. The other kinds bind the handler's successful data
 * shape to the admin primitive that consumes it.
 */
export type NpPluginActionKind = "action" | "metric" | "status" | "table";

export type NpPluginActionDefinition<TConfig = Record<string, unknown>> =
  | {
      kind: "action";
      handler: NpActionHandler<TConfig>;
      description?: string;
    }
  | {
      kind: "metric";
      handler: NpActionHandler<TConfig, NpAdminMetricResult>;
      description?: string;
    }
  | {
      kind: "status";
      handler: NpActionHandler<TConfig, NpAdminStatusResult>;
      description?: string;
    }
  | {
      kind: "table";
      handler: NpActionHandler<TConfig, NpAdminTableResult>;
      description?: string;
    };

/**
 * Definition-level action registry. The object key is the `actionId` used by
 * declarative admin widgets, tables, and buttons.
 *
 * This is additive to the original `setup(ctx)` + `ctx.actions.register*`
 * API. New plugins should prefer the registry because `definePlugin()` and
 * plugin doctor can validate ids and result kinds without executing setup.
 */
export type NpPluginActionRegistry<TConfig = Record<string, unknown>> = Readonly<
  Record<string, NpPluginActionDefinition<TConfig>>
>;

export type NpPluginActionInvocation =
  { kind: "staff"; userId: string } | { kind: "plugin"; pluginId: string };

export interface NpPluginContext<TConfig = Record<string, unknown>> {
  readonly pluginId: string;
  readonly config: Readonly<TConfig>;
  readonly capabilities: readonly NpPluginCapability[];
  /** Present only while an action is being dispatched by a known caller. */
  readonly actionInvocation?: NpPluginActionInvocation;
  readonly content: {
    find(collection: string, query?: NpContentQuery): Promise<NpContentResult>;
    findOne(collection: string, id: string): Promise<NpContentItem | null>;
    create(collection: string, data: Record<string, unknown>): Promise<NpContentItem>;
    update(collection: string, id: string, data: Record<string, unknown>): Promise<NpContentItem>;
    delete(collection: string, id: string): Promise<void>;
    count(collection: string, where?: NpContentWhere): Promise<number>;
  };
  readonly media: {
    list(query?: NpMediaQuery): Promise<NpMediaResult>;
    getById(id: string): Promise<NpMediaItem | null>;
    getUrl(id: string, options?: NpMediaUrlOptions): Promise<string | null>;
    upload(file: NpUploadInput, metadata: NpMediaUpload): Promise<NpMediaItem>;
    delete(id: string): Promise<void>;
  };
  readonly storage: {
    get<T = unknown>(key: string): Promise<T | null>;
    set(key: string, value: unknown, options?: { ttl?: number }): Promise<void>;
    delete(key: string): Promise<void>;
    list(prefix?: string): Promise<string[]>;
    has(key: string): Promise<boolean>;
    /**
     * Append a value as a new unique key under `prefix`, returning the generated
     * key. Use this for event-log style plugin data instead of repeatedly
     * reading and rewriting a large array under one key.
     */
    append<T = unknown>(prefix: string, value: T, options?: { ttl?: number }): Promise<string>;
    /**
     * Read every non-expired value under `prefix`, ordered by generated key.
     */
    listValues<T = unknown>(prefix: string): Promise<Array<{ key: string; value: T }>>;
  };
  readonly settings: {
    getSite(): Promise<NpSiteSettings>;
    getPlugin(): Promise<TConfig>;
    setPlugin(data: Partial<TConfig>): Promise<void>;
  };
  readonly theme: {
    getTokens(): Promise<NpThemeTokens>;
    setTokens(tokens: NpThemeTokensOverlay): Promise<void>;
  };
  readonly http: {
    fetch(url: string, options?: NpFetchOptions): Promise<NpFetchResponse>;
  };
  readonly log: {
    debug(message: string, data?: Record<string, unknown>): void;
    info(message: string, data?: Record<string, unknown>): void;
    warn(message: string, data?: Record<string, unknown>): void;
    error(message: string, data?: Record<string, unknown>): void;
  };
  /**
   * Forwards an error to the host's installed error reporter (Sentry, Bugsnag,
   * etc.) with `pluginId` automatically tagged. The host already auto-reports
   * thrown hook handlers, so use this only when you *catch* an error
   * internally (e.g. a non-fatal upstream failure you log but recover from).
   */
  readonly errors: {
    report(
      error: unknown,
      context?: {
        extra?: Record<string, unknown>;
        tags?: Record<string, string>;
        user?: { id?: string; email?: string; role?: string };
      },
    ): Promise<void>;
  };
  readonly cache: {
    get<T = unknown>(key: string): Promise<T | null>;
    set(key: string, value: unknown, ttl?: number): Promise<void>;
    invalidate(key: string): Promise<void>;
    invalidateAll(): Promise<void>;
  };
  readonly next: {
    revalidatePath(path: string): Promise<void>;
    revalidateTag(tag: string): Promise<void>;
  };
  readonly actions: {
    register(actionName: string, handler: NpActionHandler<TConfig>): void;
    registerMetric(
      actionName: string,
      handler: NpActionHandler<TConfig, NpAdminMetricResult>,
    ): void;
    registerStatus(
      actionName: string,
      handler: NpActionHandler<TConfig, NpAdminStatusResult>,
    ): void;
    registerTable<TRow extends Record<string, unknown>>(
      actionName: string,
      handler: NpActionHandler<TConfig, NpAdminTableResult<TRow>>,
    ): void;
    dispatch(pluginId: string, actionName: string, data?: unknown): Promise<NpActionResult>;
  };
}

export type NpHookData<TName extends NpHookName> = NpPluginHookDataMap[TName];

export type NpHookResult<TName extends NpHookName> = TName extends "render:beforePage"
  ? NpRenderHookResult
  : void | Promise<void>;

export interface NpHookContext<
  TConfig = Record<string, unknown>,
  TName extends NpHookName = NpHookName,
> {
  hook: TName;
  data: NpHookData<TName>;
  ctx: NpPluginContext<TConfig>;
}

export type NpHookHandler<
  TConfig = Record<string, unknown>,
  TName extends NpHookName = NpHookName,
> = (ctx: NpHookContext<TConfig, TName>) => NpHookResult<TName>;

/**
 * Object form of a hook registration: lets a plugin pick a non-default
 * priority and / or per-handler timeout while still using the same handler
 * signature as the plain-function form.
 *
 * - `priority` — lower runs first, default 100. Use `<100` to mutate the
 *   payload before observers run, `>100` to react after the dust has settled.
 * - `timeoutMs` — when set, the host treats a handler that doesn't settle in
 *   time as a failure (logged + reported, then skipped). Untouched payload.
 */
export interface NpHookRegistrationDescriptor<
  TConfig = Record<string, unknown>,
  TName extends NpHookName = NpHookName,
> {
  handler: NpHookHandler<TConfig, TName>;
  priority?: number;
  timeoutMs?: number;
}

export type NpHookRegistration<TConfig = Record<string, unknown>> = {
  [TName in NpHookName]?:
    NpHookHandler<TConfig, TName> | NpHookRegistrationDescriptor<TConfig, TName>;
};

export type NpRouteHandler<TConfig = Record<string, unknown>> = (
  req: NpRouteRequest,
  ctx: NpPluginContext<TConfig>,
) => NpRouteResponse | Promise<NpRouteResponse>;

export interface NpRouteRegistration<TConfig = Record<string, unknown>> {
  path: string;
  method: NpRouteMethod;
  handler: NpRouteHandler<TConfig>;
  description?: string;
  auth?: boolean;
  /**
   * Mutating routes parse JSON by default. Use `raw` when a signed callback
   * must verify the exact bounded request bytes before parsing or mutating.
   */
  bodyMode?: NpPluginApiRouteBodyMode;
  /** Select bounded byte delivery instead of the default JSON serialization. */
  responseMode?: NpPluginApiRouteResponseMode;
}

export interface NpScheduledTask<TConfig = Record<string, unknown>> {
  /** Stable task id used in the pg-boss queue name and manual-run URL. */
  id: string;
  /** Five-field UTC cron: minute hour day-of-month month day-of-week. */
  cron: string;
  /** Runs with the normal plugin context and must resolve to void. */
  handler: (ctx: NpPluginContext<TConfig>) => void | Promise<void>;
  description?: string;
}

export interface NpPluginDefinition<TConfig = Record<string, unknown>> {
  manifest: NpPluginManifest;
  /**
   * Block definitions the plugin contributes. Registered into the
   * shared block registry by the bootstrap so they appear in the
   * admin's Add-block popover and resolve correctly during the
   * server render. Each block ships its real `render` function
   * (no string indirection). See `@nexpress/blocks` for the shape.
   */
  blocks?: NpBlockDefinition[];
  /**
   * Page-builder patterns the plugin contributes. Registered into
   * the shared pattern registry by the bootstrap so they show up
   * in the editor's command-menu pattern picker alongside built-in
   * and operator-saved patterns. Each pattern is a pre-shaped
   * subtree (`NpBlockInstance[]`) — see `@nexpress/blocks`'s
   * `NpPatternDefinition` shape. Wire format = page-builder tree state, so
   * plugin authors can copy a saved-pattern JSON straight in.
   * `source` is optional here because bootstrap replaces it with
   * `plugin:<manifest.id>` before the pattern enters the shared registry.
   */
  patterns?: NpPatternDefinition[];
  admin?: NpAdminExtension;
  /**
   * Named action handlers used by declarative admin surfaces and optional
   * inter-plugin dispatch. `definePlugin()` validates typed admin references
   * against this registry immediately; the host registers the handlers at
   * boot. Existing setup-time `ctx.actions.register*` calls remain supported.
   */
  actions?: NpPluginActionRegistry<TConfig>;
  hooks?: NpHookRegistration<TConfig>;
  routes?: NpRouteRegistration<TConfig>[];
  scheduled?: NpScheduledTask<TConfig>[];
  /**
   * G.1 — Zod schema for operator-tunable plugin config.
   * Must be a top-level `z.object(...)` (optionally wrapped by
   * `.default()`, `.optional()`, or `.nullable()`) so Admin introspection,
   * plugin context, import/export, and persisted config share an object shape.
   *
   * When present, the framework introspects the schema (mirroring
   * theme `settingsSchema` from F.3) to render an auto-form on the
   * plugin's admin detail page (`/admin/plugins/[pluginId]`), with
   * no per-plugin form component required. Defaults from
   * `.default()` become the form's initial values AND the value
   * `getPluginConfig(id)` returns before the operator's first save.
   *
   * Use `.describe()` for the field's label / help text. Use
   * `.meta({ sensitive: true })` to render `<input type="password">`
   * (e.g. oauth client secrets).
   *
   * When BOTH `configSchema` and `admin.settings.fields` are
   * declared, the auto-form wins and `admin.settings.fields` is
   * ignored at render time (with a console warning). Migrating
   * plugins should remove `admin.settings.fields` in the same
   * diff that adds `configSchema`. See `docs/design/plugin-config-auto-form.md`
   * § 5.1.1 for the precedence rules.
   */
  configSchema?: ZodType<TConfig>;
  /**
   * G.1 — schema version for `configSchema`. Bump when the
   * schema changes shape in a non-additive way (renaming a field,
   * removing one, tightening a default). Adding a new optional
   * field is compatible without bumping — Zod fills the missing
   * key with the field's default on parse.
   *
   * The framework treats absent / undefined as `1`. Plugins that
   * never bump stay forever at v1 and no migration ever runs.
   */
  configVersion?: number;
  /**
   * G.1 — migration function bringing a value persisted under an
   * older `configVersion` up to the current shape. Called lazily
   * on read when stored version < `configVersion`.
   *
   * Mirrors theme `settingsMigrate` exactly: migration errors propagate,
   * then the framework `safeParse`s the result against the current schema.
   * Migration is recomputed on
   * each read until the operator's NEXT save through the admin
   * form persists the migrated value.
   */
  configMigrate?: (old: unknown, fromVersion: number) => unknown;
  setup?: (ctx: NpPluginContext<TConfig>) => void | Promise<void>;
  teardown?: () => void | Promise<void>;
  /**
   * Phase 12.5 — UI string bundles per locale. Plugin
   * authors register keys here and call `t(key, locale)`
   * from their templates / routes. Bundles merge into the
   * global registry at boot; later plugins overwrite earlier
   * ones on key collision so plugin-order in the config
   * drives override priority.
   *
   *   i18n: {
   *     en: { "forum.replyButton": "Reply" },
   *     ko: { "forum.replyButton": "답글" },
   *   }
   */
  i18n?: Record<string, Record<string, string>>;
  /**
   * Phase 14.5 — page templates the plugin contributes to
   * the shared template registry. Same shape as a theme's
   * `impl.templates`: keyed by collection slug, then by
   * template id, with `{ label, description?, component }`
   * values. The plugin host merges these at boot so admin
   * pickers and the catch-all see them. Theme entries win
   * id collisions — the active theme is the design authority
   * for the site, plugins are baseline / alternates.
   *
   *   templates: {
   *     pages: {
   *       docs: {
   *         label: "Documentation",
   *         description: "Sidebar TOC + prev/next nav",
   *         component: DocsTemplate,
   *       },
   *     },
   *   }
   */
  templates?: NpPluginTemplates;
  /**
   * Plugin route contribution (#623 design lock).
   *
   * Public-site page routes the plugin ships. The framework's
   * site catch-all (`(site)/[[...slug]]`) consults these AFTER
   * page-document slug match and theme routes, BEFORE
   * collection-derived URLs. See `docs/design/plugin-routes.md`
   * for the precedence + override rules.
   *
   * The render props mirror `NpThemeRoute`, while the definition
   * follows the canonical plugin page-route contract. Each entry
   * adds two plugin-specific knobs:
   *
   *   - `surface: "site" | "member"` — which theme shell wraps the
   *     rendered component. `"member"` selects member-facing chrome only;
   *     the route component is still responsible for any member-auth gate.
   *   - `locale: "auto" | "none"` — when the site is i18n-
   *     enabled, `"auto"` (default) makes the route reachable
   *     at `/<path>` AND `/<locale>/<path>` for every
   *     configured locale; `"none"` keeps the path verbatim.
   *
   * Routes follow the plugin's `enabled` state — a disabled
   * plugin returns 404 from its routes. Operators override a
   * plugin route by declaring the same `pattern` in their
   * theme's `theme.routes` (theme wins).
   */
  pageRoutes?: NpPluginPageRouteRegistration[];
}

export type NpPluginTemplateDefinition<TDocument = Record<string, unknown>> =
  NpPageTemplateDefinition<TDocument, NpBlockRenderContext>;

export type NpPluginTemplates<TDocument = Record<string, unknown>> = Record<
  string,
  Record<string, NpPluginTemplateDefinition<TDocument>>
>;

/**
 * Props shared by plugin page components and metadata builders. This mirrors
 * `NpRouteRenderProps` structurally without making the SDK depend on Next.js
 * or React at runtime.
 */
export interface NpPluginPageRouteProps {
  readonly params: Readonly<Record<string, string>>;
  readonly searchParams: Readonly<Record<string, string | string[] | undefined>>;
  readonly blockCtx: NpBlockRenderContext;
}

export type NpPluginPageRouteComponent = (props: NpPluginPageRouteProps) => unknown;

export type NpPluginPageRouteMetadata = (props: NpPluginPageRouteProps) => unknown;

/** Definition-time page route contract used by `definePlugin({ pageRoutes })`. */
export interface NpPluginPageRouteRegistration {
  /** Canonical literal, `:name`, or `:name(regex)` route pattern. */
  pattern: string;
  /** Server component matching `NpPluginPageRouteProps`. */
  component: NpPluginPageRouteComponent;
  /** Optional metadata builder receiving the same route props. */
  metadata?: NpPluginPageRouteMetadata;
  /**
   * Which shell wraps the rendered component. Defaults to
   * `"site"` (theme's `impl.shell`). `"member"` selects member-facing
   * chrome only; it is not an auth gate.
   */
  surface?: NpPluginPageRouteSurface;
  /**
   * Locale handling. `"auto"` (default) inherits the site's
   * i18n config; `"none"` keeps the path verbatim.
   */
  locale?: NpPluginPageRouteLocale;
}

export type NpResolvedPlugin<TConfig = Record<string, unknown>> = Omit<
  NpPluginDefinition<TConfig>,
  "manifest"
> & {
  /**
   * Post-parse manifest with every default applied. `definePlugin()`
   * runs the manifest through Zod, so by the time the host receives a
   * resolved plugin every optional-with-default field
   * (`capabilities`, `provides`, `agent`, `usesTokens`, `styleSlots`,
   * etc.) is populated. The author-facing `NpPluginManifest` keeps the
   * input shape where those fields are optional.
   */
  manifest: NpPluginManifestResolved;
};
