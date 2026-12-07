// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — Module 5: flow_efficiency_optimizer
//
// Simulates queue reduction, rework elimination, and batch-size improvements
// to forecast end-to-end lead-time savings and optimized WIP limits.
import { z } from "zod";
import {
  type HitlGuard,
  FlowEfficiencyOptimizerInputSchema,
  type FlowEfficiencyOptimizerInput,
  FlowEfficiencyOptimizerOutputSchema,
  type FlowEfficiencyOptimizerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsRoadmapsVsmDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildOptimizer(input: FlowEfficiencyOptimizerInput): FlowEfficiencyOptimizerOutput {
  const { currentVsm, wipLimits } = input;

  // Forecast: queue reduction + rework elimination + batch-size cuts lift flow
  // efficiency by a deterministic 15 points, capped at 100%.
  const expectedFlowEfficiencyPct = round2(Math.min(100, currentVsm.flowEfficiencyPct + 15));

  // Optimized WIP limits: trim each current limit by 20% (less WIP = less queueing).
  const optimizedWipLimits: z.infer<
    typeof FlowEfficiencyOptimizerOutputSchema
  >["optimizedWipLimits"] = {};
  if (wipLimits) {
    for (const [stepId, limit] of Object.entries(wipLimits)) {
      optimizedWipLimits[stepId] = Math.max(1, Math.round(limit * 0.8));
    }
  }

  const experiments = [
    {
      hypothesis: "Reducing WIP limits decreases queueing and wait time",
      change: "Apply optimized WIP limits at constraint stages",
      successMetric: "Flow efficiency increases by >= 10 points",
    },
    {
      hypothesis: "Eliminating rework loops shortens total lead time",
      change: "Add first-pass quality gates before handoffs",
      successMetric: "Rolled % Complete & Accurate improves",
    },
    {
      hypothesis: "Reducing batch size improves flow and feedback",
      change: "Split large work items into smaller batches",
      successMetric: "Lead time share of queue steps decreases",
    },
  ];

  return {
    optimizedWipLimits,
    expectedFlowEfficiencyPct,
    experiments,
  };
}

export async function flowEfficiencyOptimizerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsRoadmapsVsmDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: {
      currentFlowEfficiencyPct: number;
      expectedFlowEfficiencyPct: number;
      optimizedStepCount: number;
    };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: FlowEfficiencyOptimizerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "flow_efficiency_optimizer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: FlowEfficiencyOptimizerInput;
  try {
    parsed = FlowEfficiencyOptimizerInputSchema.parse(input);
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
    const output = FlowEfficiencyOptimizerOutputSchema.parse(buildOptimizer(parsed));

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
            currentFlowEfficiencyPct: parsed.currentVsm.flowEfficiencyPct,
            expectedFlowEfficiencyPct: output.expectedFlowEfficiencyPct,
            optimizedStepCount: Object.keys(output.optimizedWipLimits).length,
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
      error: { code: "flow-efficiency-optimizer-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}
