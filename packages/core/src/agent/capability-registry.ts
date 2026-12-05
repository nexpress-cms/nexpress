import type { NpAuthUser } from "../config/types.js";
import { withCurrentSite } from "../sites/context.js";
import { npIsCanonicalSiteId } from "../sites/id-contract.js";
import { NpAgentGatewayError } from "./gateway-error.js";
import type { NpShopShiftReport } from "../agent-contract/shop-shift-report.js";
import type { getDb } from "../db/runtime.js";
import {
  npAgentReadCapabilityDescriptorsV1,
  npAgentReadCapabilityIdsV1,
  npAgentScopes,
  npDigestAgentCapabilityRegistryCanonical,
  npRequireAgentCapabilityRegistryCanonical,
  npRequireAgentReadCapabilityInputV1,
  npRequireAgentReadCapabilityOutputV1,
  type NpAgentCapabilityRegistryCanonicalV1,
  type NpAgentCapabilityRegistryEntryCanonicalV1,
  type NpAgentCapabilityRisk,
  type NpAgentReadCapabilityIdV1,
  type NpAgentReadCapabilityInputMapV1,
  type NpAgentReadCapabilityOutputMapV1,
  type NpAgentScope,
  type NpAgentPolicyRulesV1,
  type NpAgentTargetRef,
  type NpAgentRecipeSettingsV1,
} from "../agent-contract/index.js";
import { serializeAgentCanonicalJson } from "../agent-contract/canonical-foundation.js";
import {
  npFreezeAgentCapabilityEntryV1,
  npFreezeAgentCapabilityMetadataV1,
} from "./capability-registry-validation.js";

export interface NpAgentResolvedGatewayPrincipalV1 {
  kind: "service" | "oauth-user";
  principalId: string;
  siteId: string;
  authority: { kind: "user"; userId: string } | { kind: "deployment"; policyId: string };
  credentialId: string;
  gatewayExposureCeiling: "read" | "propose" | "approved-execute";
  scopes: readonly NpAgentScope[];
}

export interface NpAgentResolvedRuntimePrincipalV1 {
  kind: "runtime";
  principalId: string;
  siteId: string;
  authority: { kind: "user"; userId: string } | { kind: "deployment"; policyId: string };
  scopes: readonly NpAgentScope[];
  runId: string;
}
export type NpAgentResolvedCapabilityPrincipalV1 =
  NpAgentResolvedGatewayPrincipalV1 | NpAgentResolvedRuntimePrincipalV1;

export interface NpAgentReadRequirementContextV1 {
  siteId: string;
  principal: NpAgentResolvedCapabilityPrincipalV1;
  requestedAt: string;
  /** Authoritative live Runtime staff projection; never supplied by a provider. */
  staffUser?: NpAuthUser | null;
  /** Effective Runtime resource ceiling, supplied only by Runtime admission. */
  runtimeResources?: NpAgentPolicyRulesV1["resources"];
}

export interface NpAgentReadDerivedRequirementsV1 {
  additionalScopes: NpAgentScope[];
  targetRefs: NpAgentTargetRef[];
  riskFloor: NpAgentCapabilityRisk;
  approvalFloor: "none";
}

export interface NpAgentReadCapabilityContextV1 extends NpAgentReadRequirementContextV1 {
  /** Selected immutable recipe settings, supplied only by Runtime admission. */
  runtimeRecipeSettings?: NpAgentRecipeSettingsV1;
  invocationId: string;
  idempotencyKey: null;
  abortSignal: AbortSignal;
  transaction?: ReturnType<typeof getDb>;
}

export interface NpAgentReadExecutionResultV1<C extends NpAgentReadCapabilityIdV1> {
  kind: "completed-read";
  output: NpAgentReadCapabilityOutputMapV1[C];
}

export interface NpAgentReadCapabilityDefinitionV1<C extends NpAgentReadCapabilityIdV1> {
  descriptor: (typeof npAgentReadCapabilityDescriptorsV1)[C];
  implementationVersion: number;
  /** Host-installed sites. Absent for reads available throughout the deployment. */
  installedSiteIds?: readonly string[];
  effectContracts: {
    "domain.read": {
      profileId: "domain.read";
      kind: "read";
      effectContractVersion: number;
    };
  };
  resolveEffectProfile(input: NpAgentReadCapabilityInputMapV1[C]): "domain.read";
  parseInput(value: unknown): NpAgentReadCapabilityInputMapV1[C];
  parseOutput(value: unknown): NpAgentReadCapabilityOutputMapV1[C];
  deriveRequirements?(
    input: NpAgentReadCapabilityInputMapV1[C],
    context: NpAgentReadRequirementContextV1,
  ): NpAgentReadDerivedRequirementsV1 | Promise<NpAgentReadDerivedRequirementsV1>;
  execute(
    input: NpAgentReadCapabilityInputMapV1[C],
    context: NpAgentReadCapabilityContextV1,
  ): NpAgentReadExecutionResultV1<C> | Promise<NpAgentReadExecutionResultV1<C>>;
}

export type NpAgentAnyReadCapabilityDefinitionV1 = {
  [C in NpAgentReadCapabilityIdV1]: NpAgentReadCapabilityDefinitionV1<C>;
}[NpAgentReadCapabilityIdV1];

export interface NpAgentReadCapabilityRegistryEntryV1<C extends NpAgentReadCapabilityIdV1> {
  definition: NpAgentReadCapabilityDefinitionV1<C>;
  canonical: NpAgentCapabilityRegistryEntryCanonicalV1;
  definitionCanonical: NpAgentCapabilityRegistryCanonicalV1;
  capabilityFingerprint: `cj1:sha256:${string}`;
}

export interface NpAgentReadCapabilityRegistryV1 {
  ids: readonly NpAgentReadCapabilityIdV1[];
  canonical: NpAgentCapabilityRegistryCanonicalV1;
  registryFingerprint: `cj1:sha256:${string}`;
  get<C extends NpAgentReadCapabilityIdV1>(id: C): NpAgentReadCapabilityRegistryEntryV1<C>;
}

export class NpAgentCapabilityRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NpAgentCapabilityRegistryError";
  }
}

function canonicalEntry(
  definition: NpAgentAnyReadCapabilityDefinitionV1,
): NpAgentCapabilityRegistryEntryCanonicalV1 {
  if (
    !Number.isSafeInteger(definition.implementationVersion) ||
    definition.implementationVersion < 1
  ) {
    throw new NpAgentCapabilityRegistryError("Capability implementation version must be positive.");
  }
  if (!npAgentReadCapabilityIdsV1.includes(definition.descriptor.id as NpAgentReadCapabilityIdV1)) {
    throw new NpAgentCapabilityRegistryError(
      `Capability ${JSON.stringify(definition.descriptor.id)} is not in the installed read inventory.`,
    );
  }
  const expectedDescriptor =
    npAgentReadCapabilityDescriptorsV1[definition.descriptor.id as NpAgentReadCapabilityIdV1];
  if (
    expectedDescriptor === undefined ||
    serializeAgentCanonicalJson(definition.descriptor) !==
      serializeAgentCanonicalJson(expectedDescriptor)
  ) {
    throw new NpAgentCapabilityRegistryError(
      `Capability ${JSON.stringify(definition.descriptor.id)} does not match its locked descriptor.`,
    );
  }
  const effect = definition.effectContracts["domain.read"];
  const descriptorEffect = definition.descriptor.effectProfiles[0];
  if (
    Object.keys(definition.effectContracts).length !== 1 ||
    effect.profileId !== "domain.read" ||
    effect.kind !== "read" ||
    !Number.isSafeInteger(effect.effectContractVersion) ||
    effect.effectContractVersion < 1 ||
    descriptorEffect?.id !== effect.profileId ||
    descriptorEffect.kind !== effect.kind ||
    descriptorEffect.reversibility !== "none" ||
    descriptorEffect.verifierId !== null ||
    descriptorEffect.compensatorId !== null
  ) {
    throw new NpAgentCapabilityRegistryError(
      `Capability ${definition.descriptor.id} has an invalid read effect contract.`,
    );
  }
  return {
    descriptor: definition.descriptor,
    implementationVersion: definition.implementationVersion,
    effectProfiles: [
      {
        schemaVersion: "np.agent-effect-profile.v1",
        capabilityId: definition.descriptor.id,
        capabilityContractVersion: definition.descriptor.contractVersion,
        implementationVersion: definition.implementationVersion,
        profileId: effect.profileId,
        kind: effect.kind,
        reversibility: "none",
        minimumGatewayExposure: descriptorEffect.minimumGatewayExposure,
        effectContractVersion: effect.effectContractVersion,
        verifierId: null,
        compensatorId: null,
      },
    ],
  };
}

function defaultRequirements(): NpAgentReadDerivedRequirementsV1 {
  return {
    additionalScopes: [],
    targetRefs: [],
    riskFloor: "read",
    approvalFloor: "none",
  };
}

function coreRequirements<C extends NpAgentReadCapabilityIdV1>(
  id: C,
  input: NpAgentReadCapabilityInputMapV1[C],
): NpAgentReadDerivedRequirementsV1 {
  if (id === "content.query") {
    const query = input as NpAgentReadCapabilityInputMapV1["content.query"];
    return {
      additionalScopes: query.status === "published" ? [] : ["content:draft"],
      targetRefs: [],
      riskFloor: "read",
      approvalFloor: "none",
    };
  }
  return defaultRequirements();
}

type ReadExecutors = {
  [C in NpAgentReadCapabilityIdV1]: (
    input: NpAgentReadCapabilityInputMapV1[C],
    context: NpAgentReadCapabilityContextV1,
  ) => NpAgentReadCapabilityOutputMapV1[C] | Promise<NpAgentReadCapabilityOutputMapV1[C]>;
};

export type NpAgentReadCapabilityExecutorsV1 = Pick<
  ReadExecutors,
  "content.query" | "schema.get" | "site.inspect"
> &
  Partial<Pick<ReadExecutors, "incident.get" | "incident.list" | "ops.status">> & {
    "shop.shiftReport"?: {
      siteIds: readonly string[];
      /** Called only under the site selected by agent admission. */
      read: (sinceSequence: number) => Promise<NpShopShiftReport>;
    };
  };

function definition<C extends NpAgentReadCapabilityIdV1>(
  id: C,
  execute: ReadExecutors[C],
): NpAgentReadCapabilityDefinitionV1<C> {
  return {
    descriptor: npAgentReadCapabilityDescriptorsV1[id],
    implementationVersion: 1,
    effectContracts: {
      "domain.read": { profileId: "domain.read", kind: "read", effectContractVersion: 1 },
    },
    resolveEffectProfile: () => "domain.read",
    parseInput: (value) => npRequireAgentReadCapabilityInputV1(id, value),
    parseOutput: (value) => npRequireAgentReadCapabilityOutputV1(id, value),
    deriveRequirements: (input) => coreRequirements(id, input),
    execute: async (input, context) => ({
      kind: "completed-read",
      output: npRequireAgentReadCapabilityOutputV1(id, await execute(input, context)),
    }),
  };
}

export type NpAgentReadCapabilityRequirementResolversV1 = Partial<{
  [C in NpAgentReadCapabilityIdV1]: NpAgentReadCapabilityDefinitionV1<C>["deriveRequirements"];
}>;

async function mergedRequirements<C extends NpAgentReadCapabilityIdV1>(
  id: C,
  input: NpAgentReadCapabilityInputMapV1[C],
  context: NpAgentReadRequirementContextV1,
  resolver: NpAgentReadCapabilityRequirementResolversV1[C],
): Promise<NpAgentReadDerivedRequirementsV1> {
  const base = coreRequirements(id, input);
  if (!resolver) return base;
  const extension = npRequireAgentReadDerivedRequirementsV1(await resolver(input, context));
  return {
    additionalScopes: [
      ...new Set([...base.additionalScopes, ...extension.additionalScopes]),
    ].sort(),
    targetRefs: [...base.targetRefs, ...extension.targetRefs],
    riskFloor: "read",
    approvalFloor: "none",
  };
}

export async function createAgentReadCapabilityRegistryV1(
  executors: NpAgentReadCapabilityExecutorsV1,
  requirementResolvers: NpAgentReadCapabilityRequirementResolversV1 = {},
): Promise<NpAgentReadCapabilityRegistryV1> {
  const contentRequirements = requirementResolvers["content.query"];
  const schemaRequirements = requirementResolvers["schema.get"];
  const siteRequirements = requirementResolvers["site.inspect"];
  const definitions: NpAgentAnyReadCapabilityDefinitionV1[] = [
    {
      ...definition("content.query", executors["content.query"]),
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["content.query"],
        context: NpAgentReadRequirementContextV1,
      ) => mergedRequirements("content.query", input, context, contentRequirements),
    },
    {
      ...definition("schema.get", executors["schema.get"]),
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["schema.get"],
        context: NpAgentReadRequirementContextV1,
      ) => mergedRequirements("schema.get", input, context, schemaRequirements),
    },
    {
      ...definition("site.inspect", executors["site.inspect"]),
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["site.inspect"],
        context: NpAgentReadRequirementContextV1,
      ) => mergedRequirements("site.inspect", input, context, siteRequirements),
    },
  ];
  const incidentGet = executors["incident.get"];
  if (incidentGet)
    definitions.push({
      ...definition("incident.get", incidentGet),
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["incident.get"],
        context: NpAgentReadRequirementContextV1,
      ) => mergedRequirements("incident.get", input, context, requirementResolvers["incident.get"]),
    });
  const incidentList = executors["incident.list"];
  if (incidentList)
    definitions.push({
      ...definition("incident.list", incidentList),
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["incident.list"],
        context: NpAgentReadRequirementContextV1,
      ) =>
        mergedRequirements("incident.list", input, context, requirementResolvers["incident.list"]),
    });
  const opsStatus = executors["ops.status"];
  if (opsStatus)
    definitions.push({
      ...definition("ops.status", opsStatus),
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["ops.status"],
        context: NpAgentReadRequirementContextV1,
      ) => mergedRequirements("ops.status", input, context, requirementResolvers["ops.status"]),
    });
  const shop = executors["shop.shiftReport"];
  if (shop) {
    if (
      !Array.isArray(shop.siteIds) ||
      !shop.siteIds.length ||
      !shop.siteIds.every(npIsCanonicalSiteId) ||
      typeof shop.read !== "function"
    ) {
      throw new Error("Shop shift report requires a reader and explicitly installed sites.");
    }
    const installedSiteIds = Object.freeze([...new Set(shop.siteIds)]);
    const read = shop.read;
    const base = definition("shop.shiftReport", ({ sinceSequence }, context) =>
      withCurrentSite(context.siteId, () => read(sinceSequence)),
    );
    definitions.push({
      ...base,
      async execute(
        input: NpAgentReadCapabilityInputMapV1["shop.shiftReport"],
        context: NpAgentReadCapabilityContextV1,
      ) {
        if (
          !installedSiteIds.includes(context.siteId) ||
          context.siteId !== context.principal.siteId
        )
          throw new NpAgentGatewayError(
            "CAPABILITY_UNAVAILABLE",
            404,
            "Capability is unavailable.",
          );
        const result = await base.execute(input, context);
        if (
          result.output.siteId !== context.siteId ||
          result.output.sinceSequence !== input.sinceSequence
        )
          throw new Error("Shop shift report does not match the requested site and cursor.");
        return result;
      },
      installedSiteIds,
      deriveRequirements: (
        input: NpAgentReadCapabilityInputMapV1["shop.shiftReport"],
        context: NpAgentReadRequirementContextV1,
      ) =>
        mergedRequirements(
          "shop.shiftReport",
          input,
          context,
          requirementResolvers["shop.shiftReport"],
        ),
    });
  }
  definitions.sort((a, b) => a.descriptor.id.localeCompare(b.descriptor.id));
  definitions.forEach(npFreezeAgentCapabilityMetadataV1);
  const canonicalEntries = definitions.map((definitionValue) =>
    npFreezeAgentCapabilityMetadataV1(canonicalEntry(definitionValue)),
  );
  const canonical = npFreezeAgentCapabilityMetadataV1(
    npRequireAgentCapabilityRegistryCanonical({
      schemaVersion: "np.agent-capability-registry.v1",
      projection: "registry",
      capabilities: canonicalEntries,
    }),
  );
  const entries = new Map<
    NpAgentReadCapabilityIdV1,
    NpAgentReadCapabilityRegistryEntryV1<NpAgentReadCapabilityIdV1>
  >();
  for (const [index, definitionValue] of definitions.entries()) {
    const entry = canonicalEntries[index];
    if (!entry) throw new NpAgentCapabilityRegistryError("Capability entry disappeared.");
    const definitionBody = {
      schemaVersion: "np.agent-capability-registry.v1",
      projection: "definition",
      capabilities: [entry],
    };
    const capabilityFingerprint = await npDigestAgentCapabilityRegistryCanonical(
      definitionBody,
      canonicalEntries,
    );
    entries.set(
      definitionValue.descriptor.id as NpAgentReadCapabilityIdV1,
      npFreezeAgentCapabilityEntryV1({
        definition: definitionValue,
        canonical: entry,
        definitionCanonical: npRequireAgentCapabilityRegistryCanonical(definitionBody),
        capabilityFingerprint,
      }),
    );
  }
  const registryFingerprint = await npDigestAgentCapabilityRegistryCanonical(
    canonical,
    canonicalEntries,
  );
  return Object.freeze({
    ids: Object.freeze([...entries.keys()]),
    canonical,
    registryFingerprint,
    get<C extends NpAgentReadCapabilityIdV1>(id: C): NpAgentReadCapabilityRegistryEntryV1<C> {
      const entry = entries.get(id);
      if (!entry)
        throw new NpAgentCapabilityRegistryError(
          `Capability ${JSON.stringify(id)} is unavailable.`,
        );
      return entry as NpAgentReadCapabilityRegistryEntryV1<C>;
    },
  });
}

export function npRequireAgentReadDerivedRequirementsV1(
  value: NpAgentReadDerivedRequirementsV1,
): NpAgentReadDerivedRequirementsV1 {
  const scopes = [...value.additionalScopes].sort();
  if (
    scopes.some((scope) => !(npAgentScopes as readonly string[]).includes(scope)) ||
    scopes.some((scope, index) => scope === scopes[index - 1]) ||
    value.targetRefs.length !== 0 ||
    value.riskFloor !== "read" ||
    value.approvalFloor !== "none"
  ) {
    throw new NpAgentCapabilityRegistryError(
      "Inline read requirements must use known sorted scopes, no versioned targets, and fixed read policy.",
    );
  }
  return {
    additionalScopes: scopes,
    targetRefs: [...value.targetRefs],
    riskFloor: "read",
    approvalFloor: "none",
  };
}
