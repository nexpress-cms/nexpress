import type { NpAgentOperatorCapabilityFacadeV1 } from "./operator-capability.js";
import {
  npMarkAgentRuntimeScopeDeniedV1,
  npObserveAgentRuntimeActionV1,
  npIsAgentRuntimeObservationFailureV1,
} from "./guardian-runtime-observer.js";
import {
  npIsAgentOperatorCapabilityIdV1,
  npRequireAgentOpsStatusOutputV1,
  type NpAgentOpsStatusOutputV1,
  type NpAgentOpsPlanOutputV1,
  type NpAgentAuditRunOutputV1,
  npBuildAgentOperatorCapabilityDefinitionCanonicalV1,
  type NpAgentOpsExecuteOutputV1,
  type NpAgentOperatorCapabilityIdV1,
  type NpAgentOperatorCapabilityInvocationRequestV1,
  type NpAgentOperatorCapabilityInvocationResultV1,
} from "../agent-contract/operator-capability-contract.js";
import { npAgentAutonomyAllowsV1 } from "../agent-contract/runtime-policy.js";
import type { NpAgentRuntimeChangeSetReferencesV1 } from "./changeset-service.js";
import type {
  NpAgentContainmentCreateOutputV1,
  NpAgentContainmentRestoreOutputV1,
} from "../agent-contract/moderator-contract.js";
import { npAssertAgentPreviewEffectsAllowed } from "./changeset-preview-overlay.js";
import { npRuntimeAuthorizationContextV1 } from "./runtime-admission.js";
import type {
  NpAgentRuntimeAdmissionV1,
  NpAgentRuntimeRunContextV1,
  NpAgentRuntimeExecutionClaimV1,
} from "./runtime-admission.js";
import { npAgentMcpToolDefinitionsV1 } from "../agent-contract/contract.js";
import type { NpAgentMcpTaskV1 } from "../agent-contract/index.js";
import type { NpAgentMcpTaskRequestV1 } from "./mcp-task-service.js";
import { createHash, randomUUID } from "node:crypto";
import { npDigestAgentCapabilityRegistryCanonical } from "../agent-contract/canonical-capability-registry.js";
import { npCreateAgentCapabilityRegistryValidatorV1 } from "./capability-registry-validation.js";
import {
  npIsAgentChangeSetCapabilityIdV1,
  npBuildAgentChangeSetCapabilityDefinitionCanonicalV1,
  npRequireAgentInstalledCapabilityInvocationRequestV1,
  type NpAgentInstalledCapabilityIdV1,
  type NpAgentInstalledCapabilityInvocationRequestV1,
  type NpAgentChangeSetCapabilityInvocationResultV1,
  type NpAgentChangeSetCapabilityInvocationRequestV1,
} from "../agent-contract/installed-capability-contract.js";
import type { NpAgentChangeSetCapabilityFacadeV1 } from "./changeset-capability.js";
import { npGetAgentChangeSetCapabilityEntryJsonV1 } from "./changeset-capability-entry.js";
import type { NpAgentModerationCapabilityFacadeV1 } from "./moderation-capability.js";
import {
  npIsAgentModerationCapabilityIdV1,
  npBuildAgentModerationCapabilityDefinitionCanonicalV1,
  type NpAgentModerationCapabilityInvocationResultV1,
  type NpAgentModerationCapabilityInvocationRequestV1,
  type NpAgentModerationCapabilityIdV1,
} from "../agent-contract/moderation-capability-contract.js";

import { and, eq, desc, count } from "drizzle-orm";

import {
  npAgentScopeStaffCapability,
  npDigestAgentActionCanonical,
  npDigestAgentAuthorizationContextCanonical,
  npDigestAgentInvocationRequestCanonical,
  npRequireAgentAuthorizationContextCanonical,
  npRequireAgentGatewaySettings,
  npRequireAgentScopesV1,
  npRequireAgentActionCanonical,
  npRequireAgentInvocationRequestCanonical,
  npRequireAgentReadCapabilityInvocationRequestV1,
  type NpAgentActionCanonicalV1,
  type NpAgentJsonObject,
  type NpAgentReadCapabilityIdV1,
  type NpAgentReadCapabilityInvocationRequestV1,
  type NpAgentScope,
  type NpAgentAuthorizationContextCanonicalV1,
} from "../agent-contract/index.js";
import { can } from "../auth/capabilities.js";
import { serializeAgentCanonicalJson } from "../agent-contract/canonical-foundation.js";
import { getDb } from "../db/runtime.js";
import { npCreateAgentGuardianTransactionScopeV1 } from "./guardian-transaction-scope.js";
import {
  npAgentActions,
  npAgentInvocations,
  npAgentPrincipals,
  npAgentOauthClients,
  npAgentOauthGrants,
  npAgentServiceTokens,
} from "../db/schema/agent.js";
import { npAuditEvents } from "../db/schema/community.js";
import { npSiteMemberships, npUsers } from "../db/schema/system.js";
import type { NpAgentCapabilityId, NpAgentGatewaySettingsV1 } from "../agent-contract/types.js";
import { NpError } from "../errors.js";
import { NP_DEFAULT_SITE_ID } from "../sites/id-contract.js";
import { NpAgentGatewayError } from "./admin-admission.js";
import {
  npRequireAgentReadDerivedRequirementsV1,
  type NpAgentReadCapabilityRegistryV1,
  type NpAgentResolvedGatewayPrincipalV1,
  type NpAgentResolvedRuntimePrincipalV1,
} from "./capability-registry.js";
import {
  npProjectAgentPrincipalV1,
  npProjectAgentServiceTokenV1,
  type NpAgentGatewayServiceV1,
  type NpAgentAuthenticatedServicePrincipalV1,
} from "./gateway-service.js";
import {
  npProjectAgentOauthClientV1,
  type NpAgentAuthenticatedOauthPrincipalV1,
} from "./oauth-service.js";

type Db = ReturnType<typeof getDb>;

export type NpAgentCapabilityAuthenticationV1 =
  NpAgentAuthenticatedServicePrincipalV1 | NpAgentAuthenticatedOauthPrincipalV1;

function isOauthAuthentication(
  authentication: NpAgentCapabilityAuthenticationV1,
): authentication is NpAgentAuthenticatedOauthPrincipalV1 {
  return "kind" in authentication && authentication.kind === "oauth";
}

export interface NpAgentCapabilityAdmissionOptionsV1 {
  runtimeAdmission?: NpAgentRuntimeAdmissionV1;
  registry: NpAgentReadCapabilityRegistryV1;
  resolveChangeSetCapabilities?: () => NpAgentChangeSetCapabilityFacadeV1 | null;
  resolveModerationCapabilities?: () => NpAgentModerationCapabilityFacadeV1 | null;
  resolveOperatorCapabilities?: () => NpAgentOperatorCapabilityFacadeV1 | null;
  resolveGatewaySettings: (
    siteId: string,
  ) => NpAgentGatewaySettingsV1 | Promise<NpAgentGatewaySettingsV1>;
  now?: () => Date;
  invocationRetentionSeconds?: number;
}

export type { NpAgentReadCapabilityInvocationResultV1 } from "../agent-contract/agent-http-contract.js";
import type { NpAgentReadCapabilityInvocationResultV1 } from "../agent-contract/agent-http-contract.js";

function digest(domain: string, value: unknown): `cj1:sha256:${string}` {
  const hash = createHash("sha256");
  hash.update(`${domain}\0`, "utf8");
  hash.update(serializeAgentCanonicalJson(value), "utf8");
  return `cj1:sha256:${hash.digest("base64url")}`;
}

function asJsonObject(value: object): NpAgentJsonObject {
  return value as unknown as NpAgentJsonObject;
}

function resolvedPrincipal(
  authentication: NpAgentCapabilityAuthenticationV1,
): NpAgentResolvedGatewayPrincipalV1 {
  if (isOauthAuthentication(authentication)) {
    const authority = authentication.principal.authority;
    if (authority.kind !== "user" || authority.userId === null) {
      throw new NpAgentGatewayError(
        "PRINCIPAL_AUTHORITY_UNAVAILABLE",
        403,
        "Principal authority is unavailable.",
      );
    }
    return {
      kind: "oauth-user",
      principalId: authentication.principal.id,
      siteId: authentication.principal.siteId,
      authority: { kind: "user", userId: authority.userId },
      credentialId: authentication.grantId,
      gatewayExposureCeiling: authentication.authorizationContext.gatewayExposure!,
      scopes: authentication.scopes,
    };
  }
  const authority = authentication.principal.authority;
  if (authority.kind === "user") {
    if (authority.userId === null) {
      throw new NpAgentGatewayError(
        "PRINCIPAL_AUTHORITY_UNAVAILABLE",
        403,
        "Principal authority is unavailable.",
      );
    }
    return {
      kind: "service",
      principalId: authentication.principal.id,
      siteId: authentication.principal.siteId,
      authority: { kind: "user", userId: authority.userId },
      credentialId: authentication.serviceToken.id,
      gatewayExposureCeiling: authentication.serviceToken.exposureMode,
      scopes: authentication.scopes,
    };
  }
  return {
    kind: "service",
    principalId: authentication.principal.id,
    siteId: authentication.principal.siteId,
    authority: { kind: "deployment", policyId: authority.policyId },
    credentialId: authentication.serviceToken.id,
    gatewayExposureCeiling: authentication.serviceToken.exposureMode,
    scopes: authentication.scopes,
  };
}

function transportSettingsKey(
  transport: NpAgentCapabilityAuthenticationV1["authorizationContext"]["transport"],
): "stdio" | "mcpHttp" | "agentHttp" {
  if (transport === "stdio") return "stdio";
  if (transport === "mcp-service") return "mcpHttp";
  if (transport === "mcp-oauth") return "mcpHttp";
  if (transport === "agent-api") return "agentHttp";
  throw new NpAgentGatewayError("TRANSPORT_UNAVAILABLE", 404, "Capability is unavailable.");
}

function descriptorTransport(
  transport: NpAgentCapabilityAuthenticationV1["authorizationContext"]["transport"],
): "stdio" | "mcp-http" | "agent-http" {
  if (transport === "stdio") return "stdio";
  if (transport === "mcp-service") return "mcp-http";
  if (transport === "mcp-oauth") return "mcp-http";
  if (transport === "agent-api") return "agent-http";
  throw new NpAgentGatewayError("TRANSPORT_UNAVAILABLE", 404, "Capability is unavailable.");
}

function authorizationTransport(
  transport: "stdio" | "mcp-http" | "agent-http",
): "stdio" | "mcp-service" | "agent-api" {
  return transport === "mcp-http"
    ? "mcp-service"
    : transport === "agent-http"
      ? "agent-api"
      : "stdio";
}

function safeFailure(error: unknown): { code: string; outward: Error } {
  if (error instanceof NpAgentGatewayError) {
    return { code: error.code, outward: error };
  }
  if (error instanceof NpError && error.statusCode < 500) {
    const outward = new NpAgentGatewayError(
      String(error.code),
      error.statusCode,
      "Capability request was rejected.",
    );
    return { code: String(error.code), outward };
  }
  const outward = new NpAgentGatewayError(
    "CAPABILITY_EXECUTION_FAILED",
    500,
    "Capability execution failed.",
  );
  return { code: outward.code, outward };
}

async function assertCurrentServiceAuthority(
  tx: Db,
  authentication: NpAgentAuthenticatedServicePrincipalV1,
  requiredScopes: readonly NpAgentScope[],
  nowFn: () => Date,
): Promise<void> {
  const authorityRef = authentication.authorizationContext.authorityRef;
  if (authorityRef.kind !== "service-family") {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  const [principal] = await tx
    .select()
    .from(npAgentPrincipals)
    .where(
      and(
        eq(npAgentPrincipals.siteId, authentication.principal.siteId),
        eq(npAgentPrincipals.id, authentication.principal.id),
      ),
    )
    .for("update")
    .limit(1);
  const [token] = await tx
    .select()
    .from(npAgentServiceTokens)
    .where(
      and(
        eq(npAgentServiceTokens.siteId, authentication.serviceToken.siteId),
        eq(npAgentServiceTokens.id, authentication.serviceToken.id),
        eq(npAgentServiceTokens.principalId, authentication.principal.id),
      ),
    )
    .for("update")
    .limit(1);
  const now = nowFn();
  const activeToken =
    token !== undefined &&
    token.expiresAt > now &&
    (token.status === "active_head" ||
      (token.status === "overlap" &&
        token.overlapExpiresAt !== null &&
        token.overlapExpiresAt > now));
  if (
    !principal ||
    principal.status !== "active" ||
    principal.tokenVersion !== authorityRef.principalTokenVersion ||
    principal.tokenVersion !== authentication.principal.tokenVersion ||
    !activeToken ||
    token.rotationFamilyId !== authorityRef.rotationFamilyId ||
    token.familyAuthorityVersion !== authorityRef.familyAuthorityVersion ||
    token.principalTokenVersion !== authorityRef.principalTokenVersion ||
    token.exposureMode !== authorityRef.exposureMode ||
    token.audience !== authorityRef.audience ||
    token.transport !== authentication.serviceToken.transport ||
    authentication.principal.authority.kind !== "user" ||
    authentication.principal.authority.userId !== principal.authorityUserId ||
    authentication.principal.authority.fingerprint !== principal.authorityFingerprint ||
    authentication.principal.scopes.length !== principal.scopes.length ||
    authentication.principal.scopes.some((scope, index) => scope !== principal.scopes[index]) ||
    token.scopes.length !== authentication.scopes.length ||
    token.scopes.some((scope, index) => scope !== authentication.scopes[index]) ||
    token.scopes.some((scope) => !principal.scopes.includes(scope))
  ) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  const expectedAuthorizationContext = npRequireAgentAuthorizationContextCanonical({
    schemaVersion: "np.agent-authorization-context.v1",
    siteId: principal.siteId,
    actor: {
      kind: "principal",
      principalId: principal.id,
      actorFingerprint: digest("np.agent-principal-actor.v1", {
        siteId: principal.siteId,
        principalId: principal.id,
      }),
    },
    transport: authorizationTransport(token.transport),
    gatewayExposure: token.exposureMode,
    authorityRef: {
      kind: "service-family",
      principalId: principal.id,
      rotationFamilyId: token.rotationFamilyId,
      familyAuthorityVersion: token.familyAuthorityVersion,
      principalTokenVersion: token.principalTokenVersion,
      exposureMode: token.exposureMode,
      audience: token.audience,
    },
  });
  if (
    serializeAgentCanonicalJson(expectedAuthorizationContext) !==
      serializeAgentCanonicalJson(authentication.authorizationContext) ||
    (await npDigestAgentAuthorizationContextCanonical(expectedAuthorizationContext)) !==
      authentication.authorizationContextFingerprint
  ) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  if (principal.authorityKind !== "user" || principal.authorityUserId === null) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  const [user] = await tx
    .select({
      id: npUsers.id,
      email: npUsers.email,
      name: npUsers.name,
      role: npUsers.role,
      tokenVersion: npUsers.tokenVersion,
      isSuperAdmin: npUsers.isSuperAdmin,
    })
    .from(npUsers)
    .where(eq(npUsers.id, principal.authorityUserId))
    .for("update")
    .limit(1);
  const [membership] = await tx
    .select({ role: npSiteMemberships.role })
    .from(npSiteMemberships)
    .where(
      and(
        eq(npSiteMemberships.siteId, principal.siteId),
        eq(npSiteMemberships.userId, principal.authorityUserId),
      ),
    )
    .for("update")
    .limit(1);
  const effectiveRole = user
    ? user.isSuperAdmin
      ? "admin"
      : (membership?.role ?? (principal.siteId === NP_DEFAULT_SITE_ID ? user.role : null))
    : null;
  const effectiveUser = user && effectiveRole ? { ...user, role: effectiveRole } : null;
  if (
    !effectiveUser ||
    token.expiresAt <= nowFn() ||
    (token.status === "overlap" &&
      (!token.overlapExpiresAt || token.overlapExpiresAt <= nowFn())) ||
    requiredScopes.some((scope) => !can(effectiveUser, npAgentScopeStaffCapability[scope]))
  ) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
}

async function assertCurrentOauthAuthority(
  tx: Db,
  authentication: NpAgentAuthenticatedOauthPrincipalV1,
  requiredScopes: readonly NpAgentScope[],
  nowFn: () => Date,
): Promise<void> {
  const authorityRef = authentication.authorizationContext.authorityRef;
  const projectedAuthority = authentication.principal.authority;
  if (authorityRef.kind !== "oauth-grant") {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  // Keep the lock order deterministic across every OAuth authority recheck.
  const [principal] = await tx
    .select()
    .from(npAgentPrincipals)
    .where(
      and(
        eq(npAgentPrincipals.siteId, authentication.principal.siteId),
        eq(npAgentPrincipals.id, authentication.principal.id),
      ),
    )
    .for("update")
    .limit(1);
  const [grant] = await tx
    .select()
    .from(npAgentOauthGrants)
    .where(
      and(
        eq(npAgentOauthGrants.siteId, authentication.principal.siteId),
        eq(npAgentOauthGrants.id, authentication.grantId),
        eq(npAgentOauthGrants.principalId, authentication.principal.id),
      ),
    )
    .for("update")
    .limit(1);
  const [client] = await tx
    .select()
    .from(npAgentOauthClients)
    .where(
      and(
        eq(npAgentOauthClients.siteId, authentication.principal.siteId),
        eq(npAgentOauthClients.id, authentication.client.id),
      ),
    )
    .for("update")
    .limit(1);
  if (
    !principal ||
    !grant ||
    !client ||
    principal.status !== "active" ||
    principal.authorityKind !== "user" ||
    principal.authorityUserId === null ||
    principal.authorityUserId !== grant.staffUserId ||
    projectedAuthority.kind !== "user" ||
    principal.authorityUserId !== projectedAuthority.userId ||
    principal.authorityFingerprint !== projectedAuthority.fingerprint ||
    principal.tokenVersion !== authorityRef.principalTokenVersion ||
    principal.tokenVersion !== authentication.principal.tokenVersion ||
    grant.status !== "active" ||
    grant.expiresAt <= nowFn() ||
    grant.clientId !== client.id ||
    grant.authorityVersion !== authorityRef.grantVersion ||
    grant.exposureMode !== authorityRef.exposureMode ||
    grant.audience !== authorityRef.audience ||
    grant.scopes.length !== authentication.scopes.length ||
    grant.scopes.some((scope, index) => scope !== authentication.scopes[index]) ||
    grant.scopes.some((scope) => !principal.scopes.includes(scope)) ||
    client.status !== "active" ||
    client.clientId !== authorityRef.clientId ||
    client.clientId !== authentication.client.clientId ||
    client.rowVersion !== authentication.client.rowVersion
  ) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  const expectedAuthorizationContext = npRequireAgentAuthorizationContextCanonical({
    schemaVersion: "np.agent-authorization-context.v1",
    siteId: principal.siteId,
    actor: {
      kind: "principal",
      principalId: principal.id,
      actorFingerprint: digest("np.agent-principal-actor.v1", {
        siteId: principal.siteId,
        principalId: principal.id,
      }),
    },
    transport: "mcp-oauth",
    gatewayExposure: grant.exposureMode,
    authorityRef: {
      kind: "oauth-grant",
      principalId: principal.id,
      clientId: client.clientId,
      grantId: grant.id,
      grantVersion: grant.authorityVersion,
      principalTokenVersion: principal.tokenVersion,
      exposureMode: grant.exposureMode,
      audience: grant.audience,
    },
  });
  if (
    serializeAgentCanonicalJson(expectedAuthorizationContext) !==
      serializeAgentCanonicalJson(authentication.authorizationContext) ||
    (await npDigestAgentAuthorizationContextCanonical(expectedAuthorizationContext)) !==
      authentication.authorizationContextFingerprint
  ) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
  const [user] = await tx
    .select({
      id: npUsers.id,
      email: npUsers.email,
      name: npUsers.name,
      role: npUsers.role,
      tokenVersion: npUsers.tokenVersion,
      isSuperAdmin: npUsers.isSuperAdmin,
    })
    .from(npUsers)
    .where(eq(npUsers.id, principal.authorityUserId))
    .for("update")
    .limit(1);
  const [membership] = await tx
    .select({ role: npSiteMemberships.role })
    .from(npSiteMemberships)
    .where(
      and(
        eq(npSiteMemberships.siteId, principal.siteId),
        eq(npSiteMemberships.userId, principal.authorityUserId),
      ),
    )
    .for("update")
    .limit(1);
  const effectiveRole = user
    ? user.isSuperAdmin
      ? "admin"
      : (membership?.role ?? (principal.siteId === NP_DEFAULT_SITE_ID ? user.role : null))
    : null;
  const effectiveUser = user && effectiveRole ? { ...user, role: effectiveRole } : null;
  if (
    !effectiveUser ||
    grant.expiresAt <= nowFn() ||
    requiredScopes.some((scope) => !can(effectiveUser, npAgentScopeStaffCapability[scope]))
  ) {
    throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
  }
}

async function assertCurrentAuthentication(
  tx: Db,
  authentication: NpAgentCapabilityAuthenticationV1,
  requiredScopes: readonly NpAgentScope[],
  nowFn: () => Date,
): Promise<void> {
  if (isOauthAuthentication(authentication)) {
    return assertCurrentOauthAuthority(tx, authentication, requiredScopes, nowFn);
  }
  return assertCurrentServiceAuthority(tx, authentication, requiredScopes, nowFn);
}

export function createAgentCapabilityAdmissionServiceV1(
  options: NpAgentCapabilityAdmissionOptionsV1,
) {
  const validateRegistry = npCreateAgentCapabilityRegistryValidatorV1();
  const runtimeScopeDenials = new WeakMap<object, Map<NpAgentCapabilityId, NpAgentScope[]>>();
  function runtimeUnavailable(
    context: NpAgentRuntimeRunContextV1,
    capabilityId: NpAgentCapabilityId,
  ) {
    const error = new NpAgentGatewayError(
      "CAPABILITY_UNAVAILABLE",
      404,
      "Capability is unavailable.",
    );
    const missingScopes = runtimeScopeDenials.get(context)?.get(capabilityId);
    return missingScopes?.length
      ? npMarkAgentRuntimeScopeDeniedV1(error, { capabilityId, missingScopes })
      : error;
  }
  const definitionCache = new Map<string, Promise<{ canonical: string; fingerprint: string }>>();
  function expectedDefinition(id: NpAgentChangeSetCapabilityInvocationRequestV1["capabilityId"]) {
    let cached = definitionCache.get(id);
    if (!cached) {
      cached = (async () => {
        const definition = npBuildAgentChangeSetCapabilityDefinitionCanonicalV1(id);
        return {
          canonical: serializeAgentCanonicalJson(definition),
          fingerprint: await npDigestAgentCapabilityRegistryCanonical(
            definition,
            definition.capabilities,
          ),
        };
      })();
      definitionCache.set(id, cached);
    }
    return cached;
  }
  const nowFn = options.now ?? (() => new Date());
  const retentionSeconds = options.invocationRetentionSeconds ?? 60 * 60;
  if (
    !Number.isSafeInteger(retentionSeconds) ||
    retentionSeconds < 60 ||
    retentionSeconds > 86_400
  ) {
    throw new Error("Agent invocation retention must be 60..86400 seconds.");
  }

  function runtimePrincipal(
    context: Pick<NpAgentRuntimeRunContextV1, "evidence" | "run" | "siteId">,
  ): NpAgentResolvedRuntimePrincipalV1 {
    const principal = context.evidence.principal;
    const authority =
      principal.authorityKind === "user" && principal.authorityUserId
        ? { kind: "user" as const, userId: principal.authorityUserId }
        : principal.authorityPolicyId
          ? { kind: "deployment" as const, policyId: principal.authorityPolicyId }
          : null;
    if (!authority)
      throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
    return {
      kind: "runtime",
      principalId: principal.id,
      siteId: context.siteId,
      authority,
      scopes: context.evidence.definition.scopes,
      runId: context.run.id,
    };
  }
  async function runtimeAuthentication(context: NpAgentRuntimeRunContextV1) {
    return {
      kind: "runtime" as const,
      scopes: context.evidence.definition.scopes,
      ...(await npRuntimeAuthorizationContextV1(context)),
    };
  }
  async function currentRuntimeAction(
    context: NpAgentRuntimeRunContextV1,
    action: typeof npAgentActions.$inferSelect,
  ) {
    if (
      !options.registry.ids.includes(action.capabilityId as NpAgentReadCapabilityIdV1) ||
      action.siteId !== context.siteId ||
      action.runId !== context.run.id ||
      action.runFingerprint !== context.run.admissionFingerprint ||
      !action.invocationId ||
      action.idempotencyKey !== `runtime:${context.run.id}:${action.sequence.toString()}`
    )
      throw new NpAgentGatewayError(
        "RUNTIME_ACTION_CONFLICT",
        409,
        "Runtime action is unavailable.",
      );
    const entry = options.registry.get(action.capabilityId as NpAgentReadCapabilityIdV1);
    if (
      !(await service.sourceEntries(context)).some(
        (item) => item.canonical.descriptor.id === action.capabilityId,
      ) ||
      entry.capabilityFingerprint !== action.capabilityFingerprint ||
      serializeAgentCanonicalJson(entry.definitionCanonical) !==
        serializeAgentCanonicalJson(action.capabilityDefinitionBody)
    )
      throw new NpAgentGatewayError(
        "RUNTIME_ACTION_CONFLICT",
        409,
        "Runtime action is unavailable.",
      );
    const canonical = npRequireAgentActionCanonical({
      schemaVersion: "np.agent-action.v1",
      siteId: action.siteId,
      actionId: action.id,
      invocationFingerprint: action.invocationFingerprint,
      runFingerprint: action.runFingerprint,
      sequence: action.sequence,
      capabilityId: action.capabilityId,
      capabilityContractVersion: action.capabilityContractVersion,
      capabilityFingerprint: action.capabilityFingerprint,
      effectProfile: { id: action.effectProfileId, contractVersion: action.effectContractVersion },
      risk: action.risk,
      requiredScopes: action.requiredScopes,
      targetRefs: action.targetRefs,
      targetVersionFacts: action.targetVersionFacts,
      input: action.inputCanonical,
    });
    const [invocation] = await context.db
      .select()
      .from(npAgentInvocations)
      .where(
        and(
          eq(npAgentInvocations.siteId, context.siteId),
          eq(npAgentInvocations.id, action.invocationId),
        ),
      )
      .limit(1);
    const auth = await runtimeAuthentication(context);
    if (
      (await npDigestAgentActionCanonical(canonical)) !== action.inputHash ||
      !invocation ||
      invocation.transport !== "runtime" ||
      invocation.principalId !== context.evidence.principal.id ||
      invocation.authorizationContextFingerprint !== auth.authorizationContextFingerprint ||
      serializeAgentCanonicalJson(invocation.authorizationContextBody) !==
        serializeAgentCanonicalJson(auth.authorizationContext) ||
      invocation.requestHash !== action.invocationFingerprint ||
      (await npDigestAgentInvocationRequestCanonical(
        npRequireAgentInvocationRequestCanonical(invocation.requestBody),
      )) !== invocation.requestHash ||
      invocation.outputHash !== action.outputHash ||
      action.outputRedacted === null ||
      digest("np.agent-capability-output.v1", action.outputRedacted) !== action.outputHash ||
      serializeAgentCanonicalJson(invocation.outputRedacted) !==
        serializeAgentCanonicalJson(action.outputRedacted) ||
      invocation.expiresAt <= context.now ||
      invocation.operationId !== action.capabilityId ||
      invocation.resultId !== action.id ||
      invocation.state !== "completed" ||
      action.state !== "succeeded"
    )
      throw new NpAgentGatewayError(
        "RUNTIME_ACTION_CONFLICT",
        409,
        "Runtime action is unavailable.",
      );
    const input = entry.definition.parseInput(action.inputCanonical);
    const principal = runtimePrincipal(context);
    const requirements = npRequireAgentReadDerivedRequirementsV1(
      (await entry.definition.deriveRequirements?.(input, {
        siteId: context.siteId,
        principal,
        requestedAt: context.now.toISOString(),
        staffUser: context.staffUser,
        runtimeResources: context.policy.effective.resources,
      })) ?? { additionalScopes: [], targetRefs: [], riskFloor: "read", approvalFloor: "none" },
    );
    if (
      [...entry.definition.descriptor.requiredScopes, ...requirements.additionalScopes].some(
        (scope) => !principal.scopes.includes(scope),
      )
    )
      throw npMarkAgentRuntimeScopeDeniedV1(
        new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable."),
        {
          capabilityId: entry.definition.descriptor.id,
          missingScopes: [
            ...entry.definition.descriptor.requiredScopes,
            ...requirements.additionalScopes,
          ].filter((scope) => !principal.scopes.includes(scope)),
        },
      );
    const current = await entry.definition.execute(input, {
      siteId: context.siteId,
      principal,
      requestedAt: context.now.toISOString(),
      invocationId: invocation.id,
      idempotencyKey: null,
      abortSignal: new AbortController().signal,
      transaction: context.db,
      staffUser: context.staffUser,
      runtimeResources: context.policy.effective.resources,
      runtimeRecipeSettings: context.evidence.definition.settings.find(
        (settings) =>
          settings.recipeId === context.run.recipeId &&
          settings.recipeVersion === context.run.recipeVersion,
      ),
    });
    return { entry, output: entry.definition.parseOutput(current.output), invocation };
  }
  async function invokeRead<C extends NpAgentReadCapabilityIdV1>(
    input: {
      request: NpAgentReadCapabilityInvocationRequestV1 & { capabilityId: C };
      abortSignal?: AbortSignal;
    } & (
      | { authentication: NpAgentCapabilityAuthenticationV1 }
      | {
          runtime: NpAgentRuntimeRunContextV1;
          sequence: number;
        }
    ),
  ): Promise<NpAgentReadCapabilityInvocationResultV1<C>> {
    const request = npRequireAgentReadCapabilityInvocationRequestV1(input.request);
    const capabilityId = request.capabilityId as C;
    if (!options.registry.ids.includes(capabilityId))
      throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    const entry = options.registry.get(capabilityId);
    const runtime = "runtime" in input ? input.runtime : undefined;
    const runtimeSequence = "sequence" in input ? input.sequence : 1;
    const runtimeKey = runtime ? `runtime:${runtime.run.id}:${runtimeSequence.toString()}` : null;
    const authentication =
      "authentication" in input ? input.authentication : await runtimeAuthentication(input.runtime);
    const principal =
      "authentication" in input
        ? resolvedPrincipal(input.authentication)
        : runtimePrincipal(input.runtime);
    const transaction = async <T>(
      operation: (db: Db) => Promise<T>,
      isolationLevel?: "serializable",
    ): Promise<T> =>
      runtime
        ? operation(runtime.db)
        : getDb().transaction(
            (db) => operation(db as Db),
            isolationLevel ? { isolationLevel } : undefined,
          );
    if (
      entry.definition.installedSiteIds &&
      !entry.definition.installedSiteIds.includes(principal.siteId)
    )
      throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    if (principal.siteId !== authentication.authorizationContext.siteId)
      throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
    if (runtime) {
      if (
        !(await service.sourceEntries(runtime)).some(
          (item) => item.canonical.descriptor.id === capabilityId,
        )
      )
        throw runtimeUnavailable(runtime, capabilityId);
    } else {
      const settings = npRequireAgentGatewaySettings(
        await options.resolveGatewaySettings(principal.siteId),
      );
      const settingsKey = transportSettingsKey(authentication.authorizationContext.transport);
      if (
        settings[settingsKey] === "disabled" ||
        !entry.definition.descriptor.gateway?.transports.includes(
          descriptorTransport(authentication.authorizationContext.transport),
        )
      )
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    }
    const parsedInput = entry.definition.parseInput(request.arguments.input);
    const now = nowFn();
    const requestedAt = now.toISOString();
    const requirements = npRequireAgentReadDerivedRequirementsV1(
      (await entry.definition.deriveRequirements?.(parsedInput, {
        siteId: principal.siteId,
        principal,
        requestedAt,
        ...(runtime ? { staffUser: runtime.staffUser } : {}),
      })) ?? { additionalScopes: [], targetRefs: [], riskFloor: "read", approvalFloor: "none" },
    );
    const requiredScopes = [
      ...new Set<NpAgentScope>([
        ...entry.definition.descriptor.requiredScopes,
        ...requirements.additionalScopes,
      ]),
    ].sort();
    if (requiredScopes.some((scope) => !authentication.scopes.includes(scope))) {
      const error = new NpAgentGatewayError(
        "INSUFFICIENT_SCOPE",
        403,
        "Required capability scope is absent.",
      );
      throw runtime
        ? npMarkAgentRuntimeScopeDeniedV1(error, {
            capabilityId,
            missingScopes: requiredScopes.filter((scope) => !authentication.scopes.includes(scope)),
          })
        : error;
    }
    const authorizationFingerprint = await npDigestAgentAuthorizationContextCanonical(
      authentication.authorizationContext,
    );
    if (authorizationFingerprint !== authentication.authorizationContextFingerprint) {
      throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
    }
    const actorFingerprint = authentication.authorizationContext.actor.actorFingerprint;
    const requestBody = npRequireAgentInvocationRequestCanonical({
      schemaVersion: "np.agent-idempotency-request.v1",
      siteId: principal.siteId,
      actorKind: "principal",
      actorFingerprint,
      authorizationContextFingerprint: authorizationFingerprint,
      operationKind: "capability",
      operationId: capabilityId,
      contractVersion: entry.definition.descriptor.contractVersion,
      contractFingerprint: entry.capabilityFingerprint,
      effectProfile: { id: "domain.read", contractVersion: 1 },
      input: asJsonObject(parsedInput),
    });
    const requestHash = await npDigestAgentInvocationRequestCanonical(requestBody);
    if (runtime) {
      const [previous] = await runtime.db
        .select()
        .from(npAgentActions)
        .where(
          and(
            eq(npAgentActions.siteId, runtime.siteId),
            eq(npAgentActions.runId, runtime.run.id),
            eq(npAgentActions.sequence, runtimeSequence),
          ),
        )
        .limit(1);
      if (previous) {
        if (
          previous.capabilityId !== capabilityId ||
          previous.invocationFingerprint !== requestHash ||
          previous.runFingerprint !== runtime.run.admissionFingerprint ||
          previous.idempotencyKey !== runtimeKey ||
          previous.state !== "succeeded" ||
          !previous.invocationId ||
          !previous.outputRedacted
        )
          throw new NpAgentGatewayError(
            "RUNTIME_ACTION_CONFLICT",
            409,
            "Runtime action is unavailable.",
          );
        const current = await currentRuntimeAction(runtime, previous);
        const output = entry.definition.parseOutput(current.output);
        if (digest("np.agent-capability-output.v1", asJsonObject(output)) !== previous.outputHash)
          throw new NpAgentGatewayError(
            "RUNTIME_ACTION_CONFLICT",
            409,
            "Runtime action is unavailable.",
          );
        return {
          schemaVersion: "np.agent-read-invocation-result.v1",
          invocationId: previous.invocationId,
          actionId: previous.id,
          capabilityId,
          output,
        };
      }
    }
    const invocationId = randomUUID();
    const actionId = randomUUID();
    const actionCanonical: NpAgentActionCanonicalV1 = npRequireAgentActionCanonical({
      schemaVersion: "np.agent-action.v1",
      siteId: principal.siteId,
      actionId,
      invocationFingerprint: requestHash,
      runFingerprint: runtime?.run.admissionFingerprint ?? null,
      sequence: runtimeSequence,
      capabilityId,
      capabilityContractVersion: entry.definition.descriptor.contractVersion,
      capabilityFingerprint: entry.capabilityFingerprint,
      effectProfile: { id: "domain.read", contractVersion: 1 },
      risk: "read",
      requiredScopes,
      targetRefs: requirements.targetRefs,
      targetVersionFacts: [],
      input: asJsonObject(parsedInput),
    });
    const actionHash = await npDigestAgentActionCanonical(actionCanonical);
    const expiresAt = new Date(now.getTime() + retentionSeconds * 1_000);
    await transaction(async (rawTx) => {
      const tx = rawTx;
      if ("authentication" in input)
        await assertCurrentAuthentication(tx, input.authentication, requiredScopes, nowFn);
      const [audit] = await tx
        .insert(npAuditEvents)
        .values({
          actorKind: "agent-principal",
          action: "agents.capability.invoke",
          targetType: "agent-capability",
          targetId: capabilityId,
          siteId: principal.siteId,
          payload: {
            schemaVersion: "np.agent-capability-audit.v1",
            outcome: "started",
            capabilityId,
            invocationId,
            actionId,
            requestHash,
            authorizationContextFingerprint: authorizationFingerprint,
          },
          createdAt: now,
        })
        .returning({ id: npAuditEvents.id });
      if (!audit) throw new Error("Failed to persist Agent capability audit admission.");
      await tx.insert(npAgentInvocations).values({
        id: invocationId,
        siteId: principal.siteId,
        actorKind: "principal",
        principalId: principal.principalId,
        actorFingerprint,
        authorizationContextBody: authentication.authorizationContext,
        authorizationContextFingerprint: authorizationFingerprint,
        authorityRef: authentication.authorizationContext.authorityRef,
        operationKind: "capability",
        operationId: capabilityId,
        contractVersion: entry.definition.descriptor.contractVersion,
        contractFingerprint: entry.capabilityFingerprint,
        capabilityDefinitionBody: entry.definitionCanonical,
        effectProfileId: "domain.read",
        effectContractVersion: 1,
        transport: authentication.authorizationContext.transport,
        mcpExecutionMode:
          authentication.authorizationContext.transport === "mcp-service" ||
          authentication.authorizationContext.transport === "mcp-oauth"
            ? "normal"
            : null,
        idempotencyKey: runtimeKey,
        requestBody,
        requestHash,
        state: "started",
        auditEventId: audit.id,
        requestedAt: now,
        expiresAt,
      });
      await tx.insert(npAgentActions).values({
        id: actionId,
        siteId: principal.siteId,
        runId: runtime?.run.id ?? null,
        runFingerprint: runtime?.run.admissionFingerprint ?? null,
        invocationId,
        invocationFingerprint: requestHash,
        sequence: runtimeSequence,
        capabilityId,
        capabilityContractVersion: entry.definition.descriptor.contractVersion,
        capabilityFingerprint: entry.capabilityFingerprint,
        capabilityDefinitionBody: entry.definitionCanonical,
        effectProfileId: "domain.read",
        effectContractVersion: 1,
        risk: "read",
        state: "executing",
        idempotencyKey: runtimeKey,
        inputRedacted: asJsonObject(parsedInput),
        inputCanonical: asJsonObject(parsedInput),
        requiredScopes,
        targetRefs: requirements.targetRefs,
        targetVersionFacts: [],
        inputHash: actionHash,
        auditEventId: audit.id,
        startedAt: now,
        createdAt: now,
      });
      if (runtime)
        await npObserveAgentRuntimeActionV1({
          db: tx,
          run: runtime.run,
          action: {
            id: actionId,
            siteId: principal.siteId,
            runId: runtime.run.id,
            runFingerprint: runtime.run.admissionFingerprint,
            sequence: runtimeSequence,
            capabilityId,
            inputHash: actionHash,
            createdAt: now,
          },
        });
    }, "serializable");
    try {
      const execution = await entry.definition.execute(parsedInput, {
        siteId: principal.siteId,
        principal,
        requestedAt,
        invocationId,
        idempotencyKey: null,
        abortSignal: input.abortSignal ?? new AbortController().signal,
        ...(runtime
          ? {
              transaction: runtime.db,
              staffUser: runtime.staffUser,
              runtimeResources: runtime.policy.effective.resources,
              runtimeRecipeSettings: runtime.evidence.definition.settings.find(
                (settings) =>
                  settings.recipeId === runtime.run.recipeId &&
                  settings.recipeVersion === runtime.run.recipeVersion,
              ),
            }
          : {}),
      });
      const output = entry.definition.parseOutput(execution.output);
      const outputObject = asJsonObject(output);
      const outputHash = digest("np.agent-capability-output.v1", outputObject);
      const finishedAt = nowFn();
      await transaction(async (rawTx) => {
        const tx = rawTx;
        const [audit] = await tx
          .insert(npAuditEvents)
          .values({
            actorKind: "agent-principal",
            action: "agents.capability.complete",
            targetType: "agent-capability",
            targetId: capabilityId,
            siteId: principal.siteId,
            payload: {
              schemaVersion: "np.agent-capability-audit.v1",
              outcome: "completed",
              capabilityId,
              invocationId,
              actionId,
              outputHash,
            },
            createdAt: finishedAt,
          })
          .returning({ id: npAuditEvents.id });
        if (!audit) throw new Error("Failed to persist Agent capability completion audit.");
        const actions = await tx
          .update(npAgentActions)
          .set({ state: "succeeded", outputRedacted: outputObject, outputHash, finishedAt })
          .where(
            and(
              eq(npAgentActions.siteId, principal.siteId),
              eq(npAgentActions.id, actionId),
              eq(npAgentActions.state, "executing"),
            ),
          )
          .returning({ id: npAgentActions.id });
        const invocations = await tx
          .update(npAgentInvocations)
          .set({
            state: "completed",
            resultKind: "action",
            resultId: actionId,
            outputRedacted: outputObject,
            outputHash,
            completedAt: finishedAt,
          })
          .where(
            and(
              eq(npAgentInvocations.siteId, principal.siteId),
              eq(npAgentInvocations.id, invocationId),
              eq(npAgentInvocations.state, "started"),
            ),
          )
          .returning({ id: npAgentInvocations.id });
        if (actions.length !== 1 || invocations.length !== 1) {
          throw new Error("Agent capability completion lost its admission rows.");
        }
      });
      return {
        schemaVersion: "np.agent-read-invocation-result.v1",
        invocationId,
        actionId,
        capabilityId,
        output,
      };
    } catch (error) {
      const failure = safeFailure(error);
      const finishedAt = nowFn();
      await transaction(async (rawTx) => {
        const tx = rawTx;
        const [audit] = await tx
          .insert(npAuditEvents)
          .values({
            actorKind: "agent-principal",
            action: "agents.capability.fail",
            targetType: "agent-capability",
            targetId: capabilityId,
            siteId: principal.siteId,
            payload: {
              schemaVersion: "np.agent-capability-audit.v1",
              outcome: "failed",
              capabilityId,
              invocationId,
              actionId,
              errorCode: failure.code,
            },
            createdAt: finishedAt,
          })
          .returning({ id: npAuditEvents.id });
        if (!audit) throw new Error("Failed to persist Agent capability failure audit.");
        const actions = await tx
          .update(npAgentActions)
          .set({ state: "failed", errorCode: failure.code, finishedAt })
          .where(
            and(
              eq(npAgentActions.siteId, principal.siteId),
              eq(npAgentActions.id, actionId),
              eq(npAgentActions.state, "executing"),
            ),
          )
          .returning({ id: npAgentActions.id });
        const invocations = await tx
          .update(npAgentInvocations)
          .set({ state: "failed", errorCode: failure.code, completedAt: finishedAt })
          .where(
            and(
              eq(npAgentInvocations.siteId, principal.siteId),
              eq(npAgentInvocations.id, invocationId),
              eq(npAgentInvocations.state, "started"),
            ),
          )
          .returning({ id: npAgentInvocations.id });
        if (actions.length !== 1 || invocations.length !== 1) {
          throw new Error("Agent capability failure lost its admission rows.");
        }
      });
      throw failure.outward;
    }
  }

  async function changeSetEntries() {
    const facade = options.resolveChangeSetCapabilities?.();
    const extra = facade ? await Promise.all(facade.ids.map((id) => facade.entry(id))) : [];
    for (const [index, entry] of extra.entries()) {
      const id = facade!.ids[index];
      if (!npIsAgentChangeSetCapabilityIdV1(id) || (index > 0 && facade!.ids[index - 1] >= id))
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
      const expected = await expectedDefinition(id);
      const immutableJson = npGetAgentChangeSetCapabilityEntryJsonV1(entry);
      if (
        !npIsAgentChangeSetCapabilityIdV1(id) ||
        (index > 0 && facade!.ids[index - 1] >= id) ||
        (immutableJson ?? serializeAgentCanonicalJson(entry.definitionCanonical)) !==
          expected.canonical ||
        (immutableJson === undefined &&
          (serializeAgentCanonicalJson(entry.canonical) !==
            serializeAgentCanonicalJson(entry.definitionCanonical.capabilities[0]) ||
            serializeAgentCanonicalJson(entry.definition) !==
              serializeAgentCanonicalJson(entry.canonical))) ||
        entry.capabilityFingerprint !== expected.fingerprint
      )
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    }
    return extra;
  }
  async function moderationEntries() {
    const facade = options.resolveModerationCapabilities?.();
    if (!facade) return [];
    const entries = await Promise.all(facade.ids.map((id) => facade.entry(id)));
    for (const [index, entry] of entries.entries()) {
      const id = facade.ids[index];
      const expected = npBuildAgentModerationCapabilityDefinitionCanonicalV1(id);
      if (
        !npIsAgentModerationCapabilityIdV1(id) ||
        (index > 0 && facade.ids[index - 1] >= id) ||
        serializeAgentCanonicalJson(entry.definitionCanonical) !==
          serializeAgentCanonicalJson(expected) ||
        serializeAgentCanonicalJson(entry.definition) !==
          serializeAgentCanonicalJson(expected.capabilities[0]) ||
        serializeAgentCanonicalJson(entry.canonical) !==
          serializeAgentCanonicalJson(expected.capabilities[0]) ||
        entry.capabilityFingerprint !==
          (await npDigestAgentCapabilityRegistryCanonical(expected, expected.capabilities))
      )
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    }
    return entries;
  }
  async function operatorEntries() {
    const facade = options.resolveOperatorCapabilities?.();
    if (!facade) return [];
    const entries = await Promise.all(facade.ids.map((id) => facade.entry(id)));
    for (const [index, entry] of entries.entries()) {
      const id = facade.ids[index];
      const expected = npBuildAgentOperatorCapabilityDefinitionCanonicalV1(id);
      if (
        !npIsAgentOperatorCapabilityIdV1(id) ||
        (index > 0 && facade.ids[index - 1] >= id) ||
        serializeAgentCanonicalJson(entry.definitionCanonical) !==
          serializeAgentCanonicalJson(expected) ||
        serializeAgentCanonicalJson(entry.definition) !==
          serializeAgentCanonicalJson(expected.capabilities[0]) ||
        serializeAgentCanonicalJson(entry.canonical) !==
          serializeAgentCanonicalJson(expected.capabilities[0]) ||
        entry.capabilityFingerprint !==
          (await npDigestAgentCapabilityRegistryCanonical(expected, expected.capabilities))
      )
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    }
    return entries;
  }
  function siteReadEntries(siteId: string) {
    return options.registry.ids
      .map((id) => options.registry.get(id))
      .filter(
        ({ definition }) =>
          definition.installedSiteIds === undefined || definition.installedSiteIds.includes(siteId),
      );
  }
  // Keep live admission and complete contract validation common to discovery and
  // invocation. Only discovery needs the full registry fingerprint.
  async function projectCapabilities(input: { authentication: NpAgentCapabilityAuthenticationV1 }) {
    const authentication = input.authentication;
    const principal = resolvedPrincipal(authentication);
    const settings = npRequireAgentGatewaySettings(
      await options.resolveGatewaySettings(principal.siteId),
    );
    const settingsKey = transportSettingsKey(authentication.authorizationContext.transport);
    if (settings[settingsKey] === "disabled") {
      throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
    }
    await getDb().transaction(async (rawTx) => {
      await assertCurrentAuthentication(rawTx, authentication, authentication.scopes, nowFn);
    });
    const transport = descriptorTransport(authentication.authorizationContext.transport);
    const extra = [
      ...(await changeSetEntries()),
      ...(await moderationEntries()),
      ...(await operatorEntries()),
    ];
    const reads = siteReadEntries(principal.siteId);
    const all = [...reads, ...extra].sort((a, b) =>
      a.definition.descriptor.id.localeCompare(b.definition.descriptor.id),
    );
    const levels = { disabled: 0, read: 1, propose: 2, "approved-execute": 3 } as const;
    const currentLevel = Math.min(
      levels[settings[settingsKey]],
      levels[authentication.authorizationContext.gatewayExposure ?? "disabled"],
    );
    const registry = validateRegistry(all);
    return {
      principal,
      settings,
      registry,
      useProjectedFingerprint: extra.length > 0 || reads.length !== options.registry.ids.length,
      entries: all.filter(
        (entry) =>
          entry.definition.descriptor.gateway?.transports.includes(transport) === true &&
          entry.definition.descriptor.requiredScopes.every((scope) =>
            authentication.scopes.includes(scope),
          ) &&
          (() => {
            const tool = npAgentMcpToolDefinitionsV1.find((definition) =>
              definition.capabilityIds.includes(entry.definition.descriptor.id),
            );
            return tool
              ? levels[tool.listedFrom] <= currentLevel
              : entry.definition.descriptor.effectProfiles.some(
                  (profile) =>
                    profile.minimumGatewayExposure !== null &&
                    levels[profile.minimumGatewayExposure] <= currentLevel,
                );
          })(),
      ),
    };
  }
  const service = {
    /** Fresh admission projection without discovery's full registry fingerprint. */
    async authorize(input: { authentication: NpAgentCapabilityAuthenticationV1 }) {
      const { principal, settings, entries } = await projectCapabilities(input);
      return { principal, settings, entries };
    },
    async sourceEntries(context: Readonly<Omit<NpAgentRuntimeRunContextV1, "db">>) {
      const deniedScopes = new Map<NpAgentCapabilityId, NpAgentScope[]>();
      runtimeScopeDenials.set(context, deniedScopes);
      const recipe = context.evidence.registry.recipes.find(
        (entry) => entry.id === context.run.recipeId && entry.version === context.run.recipeVersion,
      );
      const entries = [
        ...siteReadEntries(context.siteId),
        ...(context.staffUser ? await changeSetEntries() : []),
        ...(context.staffUser ? await operatorEntries() : []),
        ...(context.staffUser && options.resolveModerationCapabilities?.()?.runtimeEnabled
          ? await moderationEntries()
          : []),
      ];
      return entries
        .filter(
          (entry) =>
            recipe?.capabilityIds.includes(entry.definition.descriptor.id) === true &&
            (context.evidence.principal.authorityKind === "user" ||
              entry.definition.descriptor.id === "content.query") &&
            context.evidence.definition.scopes.length > 0 &&
            context.policy.effective.capabilityModes.some(
              (mode) =>
                mode.capabilityId === entry.definition.descriptor.id &&
                npAgentAutonomyAllowsV1(
                  mode.mode,
                  entry.definition.descriptor.id === "ops.execute"
                    ? "execute-approved"
                    : entry.definition.descriptor.id === "ops.plan"
                      ? "propose"
                      : entry.definition.descriptor.risk === "read"
                        ? "read"
                        : [
                              "changeset.apply",
                              "changeset.schedule",
                              "moderation.quarantine",
                              "moderation.restore",
                            ].includes(entry.definition.descriptor.id)
                          ? "request-approval"
                          : "propose",
                ),
            ) &&
            (() => {
              const missing = entry.definition.descriptor.requiredScopes.filter(
                (scope) => !context.evidence.definition.scopes.includes(scope),
              );
              if (missing.length) deniedScopes.set(entry.definition.descriptor.id, missing);
              return !missing.length;
            })(),
        )
        .sort((a, b) => a.canonical.descriptor.id.localeCompare(b.canonical.descriptor.id));
    },
    async runtimeActionOutcomes(context: NpAgentRuntimeRunContextV1): Promise<
      readonly {
        capabilityId: NpAgentInstalledCapabilityIdV1;
        state: "succeeded";
        safeCode: null;
        references?: NpAgentRuntimeChangeSetReferencesV1;
        moderationOutput?: NpAgentContainmentCreateOutputV1 | NpAgentContainmentRestoreOutputV1;
        operatorOutput?:
          | NpAgentOpsStatusOutputV1
          | NpAgentOpsPlanOutputV1
          | NpAgentAuditRunOutputV1
          | NpAgentOpsExecuteOutputV1;
      }[]
    > {
      npAssertAgentPreviewEffectsAllowed();
      const rows = await context.db
        .select()
        .from(npAgentActions)
        .where(
          and(eq(npAgentActions.siteId, context.siteId), eq(npAgentActions.runId, context.run.id)),
        )
        .orderBy(desc(npAgentActions.sequence))
        .limit(32);
      const result: {
        capabilityId: NpAgentInstalledCapabilityIdV1;
        state: "succeeded";
        safeCode: null;
        references?: NpAgentRuntimeChangeSetReferencesV1;
        moderationOutput?: NpAgentContainmentCreateOutputV1 | NpAgentContainmentRestoreOutputV1;
        operatorOutput?:
          | NpAgentOpsStatusOutputV1
          | NpAgentOpsPlanOutputV1
          | NpAgentAuditRunOutputV1
          | NpAgentOpsExecuteOutputV1;
      }[] = [];
      for (const row of rows.reverse()) {
        try {
          if (npIsAgentChangeSetCapabilityIdV1(row.capabilityId)) {
            const facade = options.resolveChangeSetCapabilities?.();
            const projected = await facade?.projectRuntimeAction(context, row.id);
            if (projected) result.push(projected);
            continue;
          }
          if (npIsAgentOperatorCapabilityIdV1(row.capabilityId)) {
            const facade = options.resolveOperatorCapabilities?.();
            const projected = await facade?.projectRuntimeAction(context, row.id);
            if (projected) result.push(projected);
            continue;
          }
          if (npIsAgentModerationCapabilityIdV1(row.capabilityId)) {
            const facade = options.resolveModerationCapabilities?.();
            const projected = facade?.runtimeEnabled
              ? await facade.projectRuntimeAction(context, row.id)
              : null;
            if (projected) result.push(projected);
            continue;
          }
          const current = await currentRuntimeAction(context, row);
          result.push({
            capabilityId: row.capabilityId as NpAgentInstalledCapabilityIdV1,
            state: "succeeded",
            safeCode: null,
            ...(row.capabilityId === "ops.status"
              ? { operatorOutput: npRequireAgentOpsStatusOutputV1(current.output) }
              : {}),
          });
        } catch {
          /* Missing, expired, modified or currently hidden action evidence is not provider input. */
        }
      }
      return result;
    },
    async inspectRuntimeApproval(context: NpAgentRuntimeRunContextV1, requestActionId: string) {
      npAssertAgentPreviewEffectsAllowed();
      const [action] = await context.db
        .select({ capabilityId: npAgentActions.capabilityId })
        .from(npAgentActions)
        .where(
          and(
            eq(npAgentActions.siteId, context.siteId),
            eq(npAgentActions.runId, context.run.id),
            eq(npAgentActions.id, requestActionId),
          ),
        )
        .limit(1);
      const facade =
        action?.capabilityId === "ops.plan"
          ? options.resolveOperatorCapabilities?.()
          : action && npIsAgentModerationCapabilityIdV1(action.capabilityId)
            ? options.resolveModerationCapabilities?.()
            : options.resolveChangeSetCapabilities?.();
      if (!context.staffUser || !action || !facade)
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
      return facade.inspectRuntimeApproval(context, requestActionId);
    },
    async resumeRuntimeApproval(
      input: Parameters<NpAgentChangeSetCapabilityFacadeV1["resumeRuntimeApproval"]>[0],
    ) {
      npAssertAgentPreviewEffectsAllowed();
      if (!options.runtimeAdmission)
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
      const capabilityId = await options.runtimeAdmission.withCurrentRun(
        { siteId: input.siteId, runId: input.runId, claim: input.claim },
        async (context) => {
          const [action] = await context.db
            .select({ capabilityId: npAgentActions.capabilityId })
            .from(npAgentActions)
            .where(
              and(
                eq(npAgentActions.siteId, context.siteId),
                eq(npAgentActions.runId, context.run.id),
                eq(npAgentActions.id, input.requestActionId),
              ),
            )
            .limit(1);
          if (!context.staffUser || !action)
            throw new NpAgentGatewayError(
              "CAPABILITY_UNAVAILABLE",
              404,
              "Capability is unavailable.",
            );
          return action.capabilityId;
        },
      );
      const facade =
        capabilityId === "ops.plan"
          ? options.resolveOperatorCapabilities?.()
          : npIsAgentModerationCapabilityIdV1(capabilityId)
            ? options.resolveModerationCapabilities?.()
            : options.resolveChangeSetCapabilities?.();
      if (!facade)
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
      return facade.resumeRuntimeApproval(input);
    },
    async invokeRuntime<C extends NpAgentInstalledCapabilityIdV1>(input: {
      siteId: string;
      runId: string;
      claim: NpAgentRuntimeExecutionClaimV1;
      sequence: number;
      request: NpAgentInstalledCapabilityInvocationRequestV1 & { capabilityId: C };
      abortSignal?: AbortSignal;
    }) {
      npAssertAgentPreviewEffectsAllowed();
      if (!options.runtimeAdmission || !Number.isSafeInteger(input.sequence) || input.sequence < 1)
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 404, "Capability is unavailable.");
      const request = npRequireAgentInstalledCapabilityInvocationRequestV1(input.request);
      if (npIsAgentModerationCapabilityIdV1(request.capabilityId)) {
        const facade = options.resolveModerationCapabilities?.();
        if (!facade?.runtimeEnabled || !facade.ids.includes(request.capabilityId))
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        await options.runtimeAdmission.withCurrentRun(
          { siteId: input.siteId, runId: input.runId, claim: input.claim },
          async (context) => {
            if (
              !context.staffUser ||
              !(await service.sourceEntries(context)).some(
                (entry) => entry.canonical.descriptor.id === request.capabilityId,
              )
            )
              throw runtimeUnavailable(context, request.capabilityId);
          },
        );
        return facade.invokeRuntime({
          siteId: input.siteId,
          runId: input.runId,
          claim: input.claim,
          sequence: input.sequence,
          request: request as NpAgentModerationCapabilityInvocationRequestV1,
        });
      }
      if (npIsAgentChangeSetCapabilityIdV1(request.capabilityId)) {
        const facade = options.resolveChangeSetCapabilities?.();
        if (!facade || !facade.ids.includes(request.capabilityId))
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        await options.runtimeAdmission.withCurrentRun(
          { siteId: input.siteId, runId: input.runId, claim: input.claim },
          async (context) => {
            if (
              !context.staffUser ||
              !(await service.sourceEntries(context)).some(
                (entry) => entry.canonical.descriptor.id === request.capabilityId,
              )
            )
              throw runtimeUnavailable(context, request.capabilityId);
          },
        );
        return facade.invokeRuntime({
          siteId: input.siteId,
          runId: input.runId,
          claim: input.claim,
          sequence: input.sequence,
          request: request as NpAgentChangeSetCapabilityInvocationRequestV1,
        });
      }
      if (npIsAgentOperatorCapabilityIdV1(request.capabilityId)) {
        const facade = options.resolveOperatorCapabilities?.();
        if (!facade || !facade.ids.includes(request.capabilityId))
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        await options.runtimeAdmission.withCurrentRun(
          {
            siteId: input.siteId,
            runId: input.runId,
            ...(input.claim ? { claim: input.claim } : {}),
          },
          async (context) => {
            if (
              !context.staffUser ||
              !(await service.sourceEntries(context)).some(
                (entry) => entry.canonical.descriptor.id === request.capabilityId,
              )
            )
              throw runtimeUnavailable(context, request.capabilityId);
          },
        );
        return facade.invokeRuntime({
          siteId: input.siteId,
          runId: input.runId,
          ...(input.claim ? { claim: input.claim } : {}),
          sequence: input.sequence,
          request: request as NpAgentOperatorCapabilityInvocationRequestV1,
        });
      }
      const result = await options.runtimeAdmission.withCurrentRun(
        { siteId: input.siteId, runId: input.runId, claim: input.claim },
        async (context) => {
          const [existing] = await context.db
            .select({ id: npAgentActions.id })
            .from(npAgentActions)
            .where(
              and(
                eq(npAgentActions.siteId, context.siteId),
                eq(npAgentActions.runId, context.run.id),
                eq(npAgentActions.sequence, input.sequence),
              ),
            )
            .limit(1);
          const [used] = await context.db
            .select({ total: count() })
            .from(npAgentActions)
            .where(
              and(
                eq(npAgentActions.siteId, context.siteId),
                eq(npAgentActions.runId, context.run.id),
              ),
            );
          if (!existing && used.total >= context.limits.maxCapabilityCalls)
            throw new NpAgentGatewayError(
              "RUNTIME_BUDGET_EXCEEDED",
              409,
              "Runtime action limit reached.",
            );
          try {
            return {
              value: await invokeRead({
                runtime: context,
                sequence: input.sequence,
                request: request as NpAgentReadCapabilityInvocationRequestV1,
                abortSignal: input.abortSignal,
              }),
            };
          } catch (error) {
            if (npIsAgentRuntimeObservationFailureV1(error)) throw error;
            return { error };
          }
        },
      );
      if ("error" in result) throw result.error;
      return result.value;
    },

    /** Resume an admitted server job from persisted authority; never accepts a presented credential. */
    async withStoredAuthority<T>(input: {
      authorizationContext: NpAgentAuthorizationContextCanonicalV1;
      authorizationContextFingerprint: string;
      requiredScopes: readonly NpAgentScope[];
      minimumExposure: "read" | "propose" | "approved-execute";
      prepareTransaction?: (db: Db) => Promise<void>;
      /** Optional server-owned whole-transaction deadline, including host callbacks. */
      transactionWorkBudgetMs?: number;
      resolveTransportAudience: NpAgentGatewayServiceV1["getTransportAudience"];
      mutate: (db: Db, now: Date, authentication: NpAgentCapabilityAuthenticationV1) => Promise<T>;
    }): Promise<T> {
      const context = npRequireAgentAuthorizationContextCanonical(input.authorizationContext);
      const ref = context.authorityRef;
      if (
        context.actor.kind !== "principal" ||
        !["service-family", "oauth-grant"].includes(ref.kind) ||
        (await npDigestAgentAuthorizationContextCanonical(context)) !==
          input.authorizationContextFingerprint
      )
        throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
      const [principal] = await getDb()
        .select()
        .from(npAgentPrincipals)
        .where(
          and(
            eq(npAgentPrincipals.siteId, context.siteId),
            eq(npAgentPrincipals.id, context.actor.principalId),
          ),
        )
        .limit(1);
      if (!principal)
        throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
      let authentication: NpAgentCapabilityAuthenticationV1;
      if (ref.kind === "service-family") {
        const [token] = await getDb()
          .select()
          .from(npAgentServiceTokens)
          .where(
            and(
              eq(npAgentServiceTokens.siteId, context.siteId),
              eq(npAgentServiceTokens.principalId, principal.id),
              eq(npAgentServiceTokens.rotationFamilyId, ref.rotationFamilyId),
              eq(npAgentServiceTokens.status, "active_head"),
            ),
          )
          .limit(1);
        const projectedToken = token ? npProjectAgentServiceTokenV1(token) : null;
        if (
          !projectedToken ||
          (await input.resolveTransportAudience(context.siteId, projectedToken.transport)) !==
            ref.audience
        )
          throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
        authentication = {
          principal: npProjectAgentPrincipalV1(principal),
          serviceToken: projectedToken,
          scopes: projectedToken.scopes,
          authorizationContext: context,
          authorizationContextFingerprint: input.authorizationContextFingerprint,
        };
      } else if (ref.kind === "oauth-grant") {
        const [grant] = await getDb()
          .select()
          .from(npAgentOauthGrants)
          .where(
            and(
              eq(npAgentOauthGrants.siteId, context.siteId),
              eq(npAgentOauthGrants.id, ref.grantId),
            ),
          )
          .limit(1);
        const [client] = grant
          ? await getDb()
              .select()
              .from(npAgentOauthClients)
              .where(
                and(
                  eq(npAgentOauthClients.siteId, context.siteId),
                  eq(npAgentOauthClients.id, grant.clientId),
                ),
              )
              .limit(1)
          : [];
        if (
          !grant ||
          !client ||
          (await input.resolveTransportAudience(context.siteId, "mcp-http")) !== ref.audience
        )
          throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
        authentication = {
          kind: "oauth",
          principal: npProjectAgentPrincipalV1(principal),
          client: npProjectAgentOauthClientV1(client),
          grantId: grant.id,
          scopes: npRequireAgentScopesV1(grant.scopes),
          authorizationContext: context,
          authorizationContextFingerprint: input.authorizationContextFingerprint,
        };
      } else throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
      return service.withCurrentAuthority({
        authentication,
        prepareTransaction: input.prepareTransaction,
        transactionWorkBudgetMs: input.transactionWorkBudgetMs,
        requiredScopes: input.requiredScopes,
        minimumExposure: input.minimumExposure,
        mutate: async (db, time) => {
          const result = await input.mutate(db, time, authentication);
          if (
            (await input.resolveTransportAudience(
              context.siteId,
              descriptorTransport(context.transport),
            )) !== ref.audience
          )
            throw new NpAgentGatewayError("AUTHORIZATION_CHANGED", 409, "Authorization changed.");
          return result;
        },
      });
    },
    /** Server-only domain transaction seam; installing it does not advertise a capability. */
    async withCurrentAuthority<T>(input: {
      authentication: NpAgentCapabilityAuthenticationV1;
      requiredScopes: readonly NpAgentScope[];
      minimumExposure: "read" | "propose" | "approved-execute";
      /** Server-owned site/quota locks, acquired before principal authority locks. */
      prepareTransaction?: (db: Db) => Promise<void>;
      /** Optional server-owned whole-transaction deadline, including host callbacks. */
      transactionWorkBudgetMs?: number;
      mutate: (db: Db, now: Date) => Promise<T>;
    }): Promise<T> {
      const authentication = input.authentication;
      const siteId = resolvedPrincipal(authentication).siteId;
      const key = transportSettingsKey(authentication.authorizationContext.transport);
      const exposure = { disabled: 0, read: 1, propose: 2, "approved-execute": 3 } as const;
      const assertExposure = async () => {
        const settings = npRequireAgentGatewaySettings(
          await options.resolveGatewaySettings(siteId),
        );
        const ceiling = authentication.authorizationContext.gatewayExposure;
        if (
          ceiling === null ||
          exposure[ceiling] < exposure[input.minimumExposure] ||
          exposure[settings[key]] < exposure[input.minimumExposure] ||
          input.requiredScopes.some((scope) => !authentication.scopes.includes(scope))
        ) {
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        }
      };
      if (input.transactionWorkBudgetMs === undefined) {
        await assertExposure();
        return getDb().transaction(
          async (tx) => {
            await input.prepareTransaction?.(tx);
            await assertCurrentAuthentication(tx, authentication, input.requiredScopes, nowFn);
            const result = await input.mutate(tx, nowFn());
            await assertExposure();
            await assertCurrentAuthentication(tx, authentication, input.requiredScopes, nowFn);
            return result;
          },
          { isolationLevel: "serializable" },
        );
      }
      const unavailable = (): never => {
        throw new NpAgentGatewayError("CAPABILITY_UNAVAILABLE", 503, "Capability is unavailable.");
      };
      if (
        !Number.isInteger(input.transactionWorkBudgetMs) ||
        input.transactionWorkBudgetMs < 1 ||
        input.transactionWorkBudgetMs > 5_000
      )
        unavailable();
      const deadline = performance.now() + input.transactionWorkBudgetMs;
      let live = true;
      let closeScope: (() => void) | undefined;
      const checkpoint = () => {
        if (!live || performance.now() >= deadline) {
          live = false;
          closeScope?.();
          unavailable();
        }
      };
      const bounded = async <R>(work: () => Promise<R>): Promise<R> => {
        checkpoint();
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            Promise.resolve().then(() => {
              checkpoint();
              return work();
            }),
            new Promise<never>((_, reject) => {
              timer = setTimeout(
                () => {
                  live = false;
                  closeScope?.();
                  reject(
                    new NpAgentGatewayError(
                      "CAPABILITY_UNAVAILABLE",
                      503,
                      "Capability is unavailable.",
                    ),
                  );
                },
                Math.max(0, deadline - performance.now()),
              );
            }),
          ]);
        } finally {
          if (timer !== undefined) clearTimeout(timer);
        }
      };
      try {
        await bounded(assertExposure);
        return await bounded(() =>
          getDb().transaction(
            async (rawTx) => {
              checkpoint();
              const scope = npCreateAgentGuardianTransactionScopeV1(rawTx, {
                checkpoint,
                unavailable,
                closed: unavailable,
              });
              closeScope = () => scope.close();
              try {
                // Reject the actual owning callback on deadline so rollback and
                // lock release do not depend on a stalled host promise settling.
                return await bounded(async () => {
                  const tx = scope.db;
                  await input.prepareTransaction?.(tx);
                  checkpoint();
                  await assertCurrentAuthentication(
                    tx,
                    authentication,
                    input.requiredScopes,
                    nowFn,
                  );
                  checkpoint();
                  const result = await input.mutate(tx, nowFn());
                  checkpoint();
                  await assertExposure();
                  checkpoint();
                  await assertCurrentAuthentication(
                    tx,
                    authentication,
                    input.requiredScopes,
                    nowFn,
                  );
                  checkpoint();
                  return result;
                });
              } finally {
                scope.close();
              }
            },
            { isolationLevel: "serializable" },
          ),
        );
      } finally {
        live = false;
        closeScope?.();
      }
    },
    async project(input: { authentication: NpAgentCapabilityAuthenticationV1 }) {
      const { principal, settings, registry, useProjectedFingerprint, entries } =
        await projectCapabilities(input);
      return {
        principal,
        settings,
        registryFingerprint: useProjectedFingerprint
          ? await npDigestAgentCapabilityRegistryCanonical(registry, registry.capabilities)
          : options.registry.registryFingerprint,
        entries,
      };
    },
    async invoke<C extends NpAgentInstalledCapabilityIdV1>(input: {
      authentication: NpAgentCapabilityAuthenticationV1;
      request: NpAgentInstalledCapabilityInvocationRequestV1 & { capabilityId: C };
      abortSignal?: AbortSignal;
      taskRequest?: NpAgentMcpTaskRequestV1;
    }): Promise<
      C extends NpAgentReadCapabilityIdV1
        ? NpAgentReadCapabilityInvocationResultV1<C>
        : C extends NpAgentOperatorCapabilityIdV1
          ? NpAgentOperatorCapabilityInvocationResultV1 & { task?: NpAgentMcpTaskV1 }
          : C extends NpAgentModerationCapabilityIdV1
            ? NpAgentModerationCapabilityInvocationResultV1
            : NpAgentChangeSetCapabilityInvocationResultV1 & {
                task?: NpAgentMcpTaskV1;
              }
    > {
      type Result = C extends NpAgentReadCapabilityIdV1
        ? NpAgentReadCapabilityInvocationResultV1<C>
        : C extends NpAgentOperatorCapabilityIdV1
          ? NpAgentOperatorCapabilityInvocationResultV1 & { task?: NpAgentMcpTaskV1 }
          : C extends NpAgentModerationCapabilityIdV1
            ? NpAgentModerationCapabilityInvocationResultV1
            : NpAgentChangeSetCapabilityInvocationResultV1;
      const request = npRequireAgentInstalledCapabilityInvocationRequestV1(input.request);
      if (npIsAgentOperatorCapabilityIdV1(request.capabilityId)) {
        const facade = options.resolveOperatorCapabilities?.();
        const projection = await projectCapabilities({ authentication: input.authentication });
        if (
          !facade ||
          (input.taskRequest && request.capabilityId !== "audit.run") ||
          !projection.entries.some(
            (entry) => entry.definition.descriptor.id === request.capabilityId,
          )
        )
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        return (await facade.invoke(
          input.authentication,
          request as NpAgentOperatorCapabilityInvocationRequestV1,
          input.taskRequest,
        )) as Result;
      }
      if (npIsAgentModerationCapabilityIdV1(request.capabilityId)) {
        const facade = options.resolveModerationCapabilities?.();
        const projection = await projectCapabilities({ authentication: input.authentication });
        if (
          !facade ||
          input.taskRequest ||
          !projection.entries.some(
            (entry) => entry.definition.descriptor.id === request.capabilityId,
          )
        )
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        return (await facade.invoke(
          input.authentication,
          request as NpAgentModerationCapabilityInvocationRequestV1,
        )) as Result;
      }
      if (npIsAgentChangeSetCapabilityIdV1(request.capabilityId)) {
        const facade = options.resolveChangeSetCapabilities?.();
        const projection = await projectCapabilities({ authentication: input.authentication });
        if (
          !facade ||
          !projection.entries.some(
            (entry) => entry.definition.descriptor.id === request.capabilityId,
          )
        )
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        return (await facade.invoke(
          input.authentication,
          request as NpAgentChangeSetCapabilityInvocationRequestV1,
          input.taskRequest,
        )) as Result;
      }
      return (await invokeRead({
        ...input,
        request: request as NpAgentReadCapabilityInvocationRequestV1,
      })) as Result;
    },
  };
  return service;
}

export type NpAgentCapabilityAdmissionServiceV1 = ReturnType<
  typeof createAgentCapabilityAdmissionServiceV1
>;
