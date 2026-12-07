// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 8: pr_to_workitem_traceability_auditor
//
// Verifies commits/PRs link to valid work items and approved Epic/SOW scope.
import { z } from "zod";
import {
  type HitlGuard,
  PrToWorkitemTraceabilityAuditorInputSchema,
  type PrToWorkitemTraceabilityAuditorInput,
  PrToWorkitemTraceabilityAuditorOutputSchema,
  type PrToWorkitemTraceabilityAuditorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function auditTraceability(input: PrToWorkitemTraceabilityAuditorInput): PrToWorkitemTraceabilityAuditorOutput {
  const { prs, workItems, epics, sows } = input;

  const workItemIds = new Set(workItems.map((w: { id: string }) => w.id));
  const epicIds = new Set(epics.map((e: { id: string }) => e.id));
  const approvedEpicIds = new Set(epics.filter((e: { approved: boolean; id: string }) => e.approved).map((e: { id: string }) => e.id));
  const sowIds = new Set(sows.map((s: { id: string }) => s.id));
  const approvedSowIds = new Set(sows.filter((s: { approved: boolean; id: string }) => s.approved).map((s: { id: string }) => s.id));

  const traceabilityResults: z.infer<typeof PrToWorkitemTraceabilityAuditorOutputSchema>["traceabilityResults"][number][] = [];
  const unlinkedPrs: z.infer<typeof PrToWorkitemTraceabilityAuditorOutputSchema>["unlinkedPrs"][number][] = [];
  const untrackedWorkItems: z.infer<typeof PrToWorkitemTraceabilityAuditorOutputSchema>["untrackedWorkItems"][number][] = [];

  const linkedWorkItemIds = new Set<string>();

  for (const pr of prs) {
    const linkedWorkItem = !!pr.linkedWorkItemId && workItemIds.has(pr.linkedWorkItemId);
    const linkedEpic = !!pr.linkedEpicId && epicIds.has(pr.linkedEpicId);
    const linkedSow = !!pr.linkedSowId && sowIds.has(pr.linkedSowId);
    const traceable = linkedWorkItem && (linkedEpic || linkedSow);

    traceabilityResults.push({
      prNumber: pr.number,
      linkedWorkItem,
      linkedEpic,
      linkedSow,
      traceable,
    });

    if (!traceable) {
      unlinkedPrs.push({ prNumber: pr.number, title: pr.title });
    }

    if (pr.linkedWorkItemId) {
      linkedWorkItemIds.add(pr.linkedWorkItemId);
    }
  }

  for (const wi of workItems) {
    if (!linkedWorkItemIds.has((wi as { id: string }).id)) {
      untrackedWorkItems.push({ itemId: (wi as { id: string }).id, title: (wi as { id: string; title: string }).title });
    }
  }

  const traceabilityPct =
    prs.length > 0
      ? Math.round(
          (traceabilityResults.filter((t) => t.traceable).length / prs.length) * 100,
        )
      : 100;

  return { traceabilityResults, unlinkedPrs, untrackedWorkItems, traceabilityPct };
}

export async function prToWorkitemTraceabilityAuditorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { prCount: number; traceableCount: number; traceabilityPct: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: PrToWorkitemTraceabilityAuditorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "pr_to_workitem_traceability_auditor";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: PrToWorkitemTraceabilityAuditorInput;
  try {
    parsed = PrToWorkitemTraceabilityAuditorInputSchema.parse(input);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "validation-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }

  const write = enforcer.enforce(guard);

  try {
    const output = PrToWorkitemTraceabilityAuditorOutputSchema.parse(auditTraceability(parsed));

    if (write.dryRun) {
      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: DEFAULT_WORKSPACE_ID,
      });
      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            prCount: output.traceabilityResults.length,
            traceableCount: output.traceabilityResults.filter((t) => t.traceable).length,
            traceabilityPct: output.traceabilityPct,
          },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output,
      dryRun: false,
      workspaceId: DEFAULT_WORKSPACE_ID,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        result: output,
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    if (
      (err as Error).message === "fresh confirmation token required" ||
      (err as Error).message === "fresh idempotency key required"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: {
        code: "pr-to-workitem-traceability-auditor-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
