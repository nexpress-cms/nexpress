import { describe, expect, it } from "vitest";

import { npAgentReadCapabilityDescriptorsV1 } from "../agent-contract/index.js";
import { NpAgentContractError } from "../agent-contract/contract.js";
import {
  npCreateAgentCapabilityRegistryValidatorV1,
  npFreezeAgentCapabilityEntryV1,
} from "./capability-registry-validation.js";
import {
  type NpAgentReadCapabilityContextV1,
  NpAgentCapabilityRegistryError,
  createAgentReadCapabilityRegistryV1,
} from "./capability-registry.js";

const output = {
  "site.inspect": {
    schemaVersion: "np.agent-site-inspect.v1" as const,
    site: { id: "default", name: "Default", defaultLocale: "en", locales: ["en"] },
    features: { remoteMcp: false, agentHttp: false, runtime: "disabled" as const },
    counts: { collections: 0, blocks: 0, activePlugins: 0 },
    resourceUris: [],
  },
  "schema.get": {
    schemaVersion: "np.agent-schema-resource.v1" as const,
    selector: { selector: "catalog" as const },
    digest: "cj1:sha256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    schema: {
      $schema: "https://json-schema.org/draft/2020-12/schema" as const,
      type: "object" as const,
      additionalProperties: false as const,
      properties: {},
      required: [],
    },
  },
  "content.query": {
    schemaVersion: "np.agent-content-query.v1" as const,
    collection: "posts",
    items: [],
    nextCursor: null,
  },
};

const executors = {
  "site.inspect": () => output["site.inspect"],
  "schema.get": () => output["schema.get"],
  "content.query": () => output["content.query"],
};

describe("Agent capability registry", () => {
  it("reuses one immutable assembly and revalidates changed or custom entries", async () => {
    const registry = await createAgentReadCapabilityRegistryV1(executors);
    const entries = registry.ids.map((id) => registry.get(id));
    const validate = npCreateAgentCapabilityRegistryValidatorV1();
    const installed = validate(entries);
    expect(installed).toEqual(registry.canonical);
    expect(validate([...entries])).toBe(installed);
    expect(validate(entries.slice(0, -1)).capabilities).toEqual(
      installed.capabilities.slice(0, -1),
    );
    validate(entries);
    expect(() => validate([...entries].reverse())).toThrow(NpAgentContractError);
    expect(() => validate([...entries, registry.get("site.inspect")])).toThrow(
      NpAgentContractError,
    );

    const site = registry.get("site.inspect");
    const shallow = Object.freeze(structuredClone(site.canonical));
    const frozen = npFreezeAgentCapabilityEntryV1({ canonical: shallow });
    expect(Reflect.set(frozen.canonical.descriptor.requiredScopes, 0, "changeset:apply")).toBe(
      false,
    );
    const custom = Object.freeze({ ...site, canonical: structuredClone(site.canonical) });
    const customAssembly = [registry.get("content.query"), registry.get("schema.get"), custom];
    expect(validate(customAssembly)).toEqual(installed);
    custom.canonical.implementationVersion = 0;
    expect(() => validate(customAssembly)).toThrow(NpAgentContractError);
  });

  it("freezes the exact installed registry and stable per-definition fingerprints", async () => {
    const first = await createAgentReadCapabilityRegistryV1(executors);
    const second = await createAgentReadCapabilityRegistryV1({
      ...executors,
      "site.inspect": () => ({ ...output["site.inspect"], resourceUris: ["ignored"] }),
    });
    expect(first.ids).toEqual(["content.query", "schema.get", "site.inspect"]);
    expect(first.registryFingerprint).toBe(second.registryFingerprint);
    expect(first.get("content.query").capabilityFingerprint).toBe(
      second.get("content.query").capabilityFingerprint,
    );
    expect(first.get("schema.get").canonical.descriptor).toEqual(
      npAgentReadCapabilityDescriptorsV1["schema.get"],
    );
    expect(Object.isFrozen(first.get("schema.get"))).toBe(true);
    expect(Object.isFrozen(first.get("schema.get").definition)).toBe(true);
    expect(Object.isFrozen(first.get("schema.get").definitionCanonical.capabilities)).toBe(true);
    expect(() => {
      (
        first.get("schema.get").definition as { implementationVersion: number }
      ).implementationVersion = 2;
    }).toThrow(TypeError);
  });

  it("advertises Incident reads only after explicit executor installation", async () => {
    const disabled = await createAgentReadCapabilityRegistryV1(executors);
    expect(() => disabled.get("incident.get")).toThrow(NpAgentCapabilityRegistryError);
    const enabled = await createAgentReadCapabilityRegistryV1({
      ...executors,
      "incident.get": () => {
        throw new Error("Not executed by discovery");
      },
      "incident.list": () => ({
        schemaVersion: "np.agent-incident-list.v1",
        items: [],
        nextCursor: null,
      }),
    });
    expect(enabled.ids).toEqual([
      "content.query",
      "incident.get",
      "incident.list",
      "schema.get",
      "site.inspect",
    ]);
    expect(enabled.registryFingerprint).not.toBe(disabled.registryFingerprint);
    expect(enabled.get("content.query").capabilityFingerprint).toBe(
      disabled.get("content.query").capabilityFingerprint,
    );
    expect(enabled.get("incident.get").definition.descriptor.requiredScopes).toEqual([
      "incident:read",
    ]);
    expect(() =>
      enabled.get("incident.get").definition.parseInput({ incidentId: "bad" }),
    ).toThrow();
    expect(() =>
      enabled.get("incident.list").definition.parseOutput({
        schemaVersion: "np.agent-incident-list.v1",
        items: [],
        nextCursor: null,
        evidence: {},
      }),
    ).toThrow();
  });

  it("keeps operational status disabled until its host collector is installed", async () => {
    const disabled = await createAgentReadCapabilityRegistryV1(executors);
    expect(() => disabled.get("ops.status")).toThrow(NpAgentCapabilityRegistryError);
    const enabled = await createAgentReadCapabilityRegistryV1({
      ...executors,
      "ops.status": () => {
        throw new Error("Discovery cannot run host collectors");
      },
    });
    expect(enabled.ids).toContain("ops.status");
    expect(enabled.get("ops.status").definition.descriptor).toMatchObject({
      requiredScopes: ["ops:read"],
      scopeDerivation: "ops-selection",
      execution: "inline",
      idempotency: "none",
      risk: "read",
    });
    expect(enabled.registryFingerprint).not.toBe(disabled.registryFingerprint);
    expect(enabled.get("content.query").capabilityFingerprint).toBe(
      disabled.get("content.query").capabilityFingerprint,
    );
    expect(() => enabled.get("ops.status").definition.parseInput({ families: [] })).toThrow();
    expect(() =>
      enabled.get("ops.status").definition.parseInput({ families: ["jobs"], siteId: "other" }),
    ).toThrow();
  });

  it("rejects a valid Shop report for a different site or cursor", async () => {
    const report = {
      schemaVersion: "np.shop-shift-report.v1" as const,
      siteId: "other",
      sinceSequence: 0,
      nextSequence: 0,
      latestSequence: 0,
      checks: [],
      hasMore: false,
      historyGap: false,
      lastCheckedAt: null,
      nextDueAt: null,
      freshness: "disabled" as const,
    };
    const registry = await createAgentReadCapabilityRegistryV1({
      ...executors,
      "shop.shiftReport": { siteIds: ["default"], read: () => Promise.resolve(report) },
    });
    const context: NpAgentReadCapabilityContextV1 = {
      siteId: "default",
      principal: {
        kind: "service",
        principalId: "01900000-0000-7000-8000-000000000001",
        siteId: "default",
        authority: { kind: "user", userId: "01900000-0000-7000-8000-000000000002" },
        credentialId: "01900000-0000-7000-8000-000000000003",
        gatewayExposureCeiling: "read",
        scopes: ["shop:shift-report", "site:read"],
      },
      requestedAt: "2026-08-30T00:00:00.000Z",
      invocationId: "01900000-0000-7000-8000-000000000004",
      idempotencyKey: null,
      abortSignal: new AbortController().signal,
    };
    const { definition } = registry.get("shop.shiftReport");
    await expect(definition.execute({ sinceSequence: 0 }, context)).rejects.toThrow(
      "site and cursor",
    );
    report.siteId = "default";
    await expect(definition.execute({ sinceSequence: 1 }, context)).rejects.toThrow(
      "site and cursor",
    );
  });

  it("fails closed for unavailable capability ids", async () => {
    const registry = await createAgentReadCapabilityRegistryV1(executors);
    expect(() => registry.get("unknown" as never)).toThrow(NpAgentCapabilityRegistryError);
  });

  it("derives draft scope without changing published-read requirements", async () => {
    const registry = await createAgentReadCapabilityRegistryV1(executors, {
      "content.query": () => ({
        additionalScopes: [],
        targetRefs: [],
        riskFloor: "read",
        approvalFloor: "none",
      }),
    });
    const definition = registry.get("content.query").definition;
    const context = {
      siteId: "default",
      principal: {
        kind: "service" as const,
        principalId: "01900000-0000-7000-8000-000000000001",
        siteId: "default",
        authority: {
          kind: "user" as const,
          userId: "01900000-0000-7000-8000-000000000002",
        },
        credentialId: "01900000-0000-7000-8000-000000000003",
        gatewayExposureCeiling: "read" as const,
        scopes: ["content:read" as const, "content:draft" as const, "site:read" as const],
      },
      requestedAt: "2026-08-30T00:00:00.000Z",
    };
    const input = {
      collection: "posts",
      filter: null,
      fields: [],
      audience: "public" as const,
      status: "published" as const,
      sort: [],
      limit: 10,
      cursor: null,
    };
    expect(await definition.deriveRequirements?.(input, context)).toMatchObject({
      additionalScopes: [],
    });
    expect(
      await definition.deriveRequirements?.({ ...input, status: "any" }, context),
    ).toMatchObject({
      additionalScopes: ["content:draft"],
    });
    expect(registry.get("content.query").definitionCanonical).toMatchObject({
      projection: "definition",
      capabilities: [{ descriptor: { id: "content.query" } }],
    });
  });

  it("rejects unknown scopes and incomplete versioned-target requirements", async () => {
    const unknownScope = await createAgentReadCapabilityRegistryV1(executors, {
      "site.inspect": () => ({
        additionalScopes: ["unknown:read" as never],
        targetRefs: [],
        riskFloor: "read",
        approvalFloor: "none",
      }),
    });
    const versionedTarget = await createAgentReadCapabilityRegistryV1(executors, {
      "site.inspect": () => ({
        additionalScopes: [],
        targetRefs: [{ kind: "document", collection: "posts", documentId: "post-1" }],
        riskFloor: "read",
        approvalFloor: "none",
      }),
    });
    const context = {
      siteId: "default",
      principal: {
        kind: "service" as const,
        principalId: "01900000-0000-7000-8000-000000000001",
        siteId: "default",
        authority: {
          kind: "user" as const,
          userId: "01900000-0000-7000-8000-000000000002",
        },
        credentialId: "01900000-0000-7000-8000-000000000003",
        gatewayExposureCeiling: "read" as const,
        scopes: ["site:read" as const],
      },
      requestedAt: "2026-08-30T00:00:00.000Z",
    };
    await expect(
      unknownScope.get("site.inspect").definition.deriveRequirements?.({}, context),
    ).rejects.toThrow(NpAgentCapabilityRegistryError);
    await expect(
      versionedTarget.get("site.inspect").definition.deriveRequirements?.({}, context),
    ).rejects.toThrow(NpAgentCapabilityRegistryError);
  });
});
