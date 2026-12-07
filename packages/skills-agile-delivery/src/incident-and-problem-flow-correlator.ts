// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 10: incident_and_problem_flow_correlator
//
// Correlates production incidents/problems back to backlog technical debt
// items, root-cause trends, and DORA MTTR/CFR impact.
import { z } from "zod";
import {
  type HitlGuard,
  IncidentAndProblemFlowCorrelatorInputSchema,
  type IncidentAndProblemFlowCorrelatorInput,
  IncidentAndProblemFlowCorrelatorOutputSchema,
  type IncidentAndProblemFlowCorrelatorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function correlateFlow(input: IncidentAndProblemFlowCorrelatorInput): IncidentAndProblemFlowCorrelatorOutput {
  const { incidents, problems, techDebtItems, mttrMinutes, cfrPct } = input;

  const correlations: z.infer<typeof IncidentAndProblemFlowCorrelatorOutputSchema>["correlations"][number][] = [];

  for (const incident of incidents) {
    const relatedProblem = problems.find(
      (p) => p.rootCause.toLowerCase().includes(incident.title.toLowerCase()),
    );
    const relatedDebt = techDebtItems.find((t) => t.linkedProblemId === relatedProblem?.id);

    correlations.push({
      incidentId: incident.id,
      linkedProblemId: relatedProblem?.id ?? undefined,
      linkedTechDebtId: relatedDebt?.id ?? undefined,
      correlationType: relatedProblem ? "root-cause-linked" : "no-linked-problem",
    });
  }

  const rootCauseTrends: string[] = [];
  const rootCauseCounts = new Map<string, number>();
  for (const problem of problems) {
    const count = (rootCauseCounts.get(problem.rootCause) ?? 0) + 1;
    rootCauseCounts.set(problem.rootCause, count);
  }
  for (const [cause, count] of rootCauseCounts) {
    if (count > 1) {
      rootCauseTrends.push(`${count} incidents share root cause: ${cause}`);
    }
  }

  const recommendedActions: string[] = [];
  if (mttrMinutes > 240) {
    recommendedActions.push("Reduce MTTR — improve incident response runbooks");
  }
  if (cfrPct > 15) {
    recommendedActions.push("Reduce CFR — strengthen pre-deployment testing");
  }
  if (techDebtItems.length > 0) {
    recommendedActions.push(`Address ${techDebtItems.length} technical debt item(s) linked to recurring problems`);
  }

  return {
    correlations,
    rootCauseTrends,
    doraImpact: {
      mttrMinutes,
      cfrPct,
    },
    recommendedActions,
  };
}

export async function incidentAndProblemFlowCorrelatorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { correlationCount: number; rootCauseTrendCount: number; mttrMinutes: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: IncidentAndProblemFlowCorrelatorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "incident_and_problem_flow_correlator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: IncidentAndProblemFlowCorrelatorInput;
  try {
    parsed = IncidentAndProblemFlowCorrelatorInputSchema.parse(input);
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
    const output = IncidentAndProblemFlowCorrelatorOutputSchema.parse(correlateFlow(parsed));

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
            correlationCount: output.correlations.length,
            rootCauseTrendCount: output.rootCauseTrends.length,
            mttrMinutes: output.doraImpact.mttrMinutes,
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
        code: "incident-and-problem-flow-correlator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
