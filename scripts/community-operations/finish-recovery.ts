import assert from "node:assert/strict";
import {
  npAgentActions,
  npAgentApprovals,
  npAgentContainments,
  npAgentInvocations,
} from "@nexpress/core";
import {
  npRequireAgentQuarantineProposalV1,
  npRequireAgentRestoreProposalV1,
} from "@nexpress/core/agent-contract";
import { and, eq, inArray } from "drizzle-orm";
import type { getDb } from "../../src/lib/bootstrap.js";

type Db = ReturnType<typeof getDb>;

export function finishPlanKey(reportId: string, restoring: boolean) {
  return `community-pilot:${reportId}:${restoring ? "restore" : "quarantine"}`;
}

export function reviewFinishPlan(incidentId: string, approvalId: string): never {
  throw new Error(
    `Review the existing plan at /admin/agents/incidents/${incidentId} and /admin/agents/approvals/${approvalId}. Execution requires its original requester session.`,
  );
}

export async function readFinishRecovery(
  db: Db,
  siteId: string,
  staffId: string,
  reportId: string,
  targetId: string,
) {
  const keys = [false, true].map((restore) => finishPlanKey(reportId, restore) + ":plan");
  const rows = await db
    .select({
      actionId: npAgentActions.id,
      approvalId: npAgentActions.approvalId,
      capability: npAgentActions.capabilityId,
      proposal: npAgentActions.inputCanonical,
      state: npAgentActions.state,
      verification: npAgentActions.verificationState,
      containmentId: npAgentActions.containmentId,
      executed: npAgentActions.executionInvocationId,
      key: npAgentInvocations.idempotencyKey,
      invocationState: npAgentInvocations.state,
      requester: npAgentInvocations.staffUserId,
      incident: npAgentInvocations.requestBody,
      requestedAt: npAgentInvocations.requestedAt,
      approvalState: npAgentApprovals.state,
    })
    .from(npAgentInvocations)
    .leftJoin(
      npAgentActions,
      and(
        eq(npAgentActions.siteId, npAgentInvocations.siteId),
        eq(npAgentActions.invocationId, npAgentInvocations.id),
        eq(npAgentActions.id, npAgentInvocations.resultId),
      ),
    )
    .leftJoin(
      npAgentApprovals,
      and(
        eq(npAgentApprovals.siteId, npAgentActions.siteId),
        eq(npAgentApprovals.id, npAgentActions.approvalId),
      ),
    )
    .where(
      and(
        eq(npAgentInvocations.siteId, siteId),
        eq(npAgentInvocations.operationId, "agents.incidents.response_plan"),
        inArray(npAgentInvocations.idempotencyKey, keys),
      ),
    )
    .limit(3);
  if (!rows.length) return;
  const quarantine = rows.find((row) => row.key === keys[0]);
  const restore = rows.find((row) => row.key === keys[1]);
  assert.ok(
    quarantine && rows.length === (restore ? 2 : 1),
    "Ambiguous moderation plans for this report.",
  );
  assert.ok(
    rows.every((row) => row.invocationState === "completed" && row.actionId && row.approvalState),
    "The recorded plan has an incomplete action or approval journal. Review the Incident before continuing.",
  );
  const proposal = npRequireAgentQuarantineProposalV1(quarantine.proposal);
  const incidentId = proposal.incidentId;
  assert.ok(incidentId);
  const target = { kind: "comment", collection: "forum-posts", id: targetId };
  assert.deepEqual(proposal.target, target);
  assert.equal(quarantine.capability, "moderation.quarantine");
  for (const row of rows) {
    assert.equal(row.requester, staffId);
    assert.equal(row.incident.input?.targetId, incidentId);
  }
  function verified(row: (typeof rows)[number], incident: string) {
    assert.ok(row.actionId && row.approvalId);
    if (
      !row.executed ||
      row.verification !== "passed" ||
      row.approvalState !== "consumed" ||
      (row.state !== "succeeded" && row.state !== "compensated")
    )
      reviewFinishPlan(incident, row.approvalId);
    return { actionId: row.actionId, approvalId: row.approvalId };
  }
  const completed = verified(quarantine, incidentId);
  const [containment] = await db
    .select()
    .from(npAgentContainments)
    .where(
      and(
        eq(npAgentContainments.siteId, siteId),
        eq(npAgentContainments.sourceActionId, completed.actionId),
      ),
    );
  assert.ok(
    containment &&
      containment.id === quarantine.containmentId &&
      containment.incidentId === incidentId &&
      containment.kind === "content_quarantine",
    "The verified action has no matching containment.",
  );
  assert.deepEqual(containment.targetRef, target);
  if (restore) {
    assert.equal(restore.capability, "moderation.restore");
    assert.equal(npRequireAgentRestoreProposalV1(restore.proposal).containmentId, containment.id);
  }
  const restored = restore && verified(restore, incidentId);
  assert.deepEqual(
    [quarantine.state, containment.state, containment.restoreActionId],
    restored ? ["compensated", "restored", restored.actionId] : ["succeeded", "active", null],
    "The retained containment differs from the pilot actions.",
  );
  if (restored) {
    assert.equal(restore?.containmentId, containment.id);
    assert.equal(restore?.state, "compensated");
  }
  return {
    incidentId,
    containment,
    quarantine: completed,
    restore: restored,
    plannedAt: quarantine.requestedAt,
  };
}
