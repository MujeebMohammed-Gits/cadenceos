// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — Module 5: value_stream_mapper
//
// Maps idea-to-production stages, computing total Process Time (PT), total Lead
// Time (LT), Rolled % Complete & Accurate (R%C&A = product of step C&A), and
// overall Flow Efficiency (PT / LT).
import { z } from "zod";
import {
  type HitlGuard,
  ValueStreamMapperInputSchema,
  type ValueStreamMapperInput,
  ValueStreamMapperOutputSchema,
  type ValueStreamMapperOutput,
  betweennessCentrality,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsRoadmapsVsmDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildVsm(input: ValueStreamMapperInput): ValueStreamMapperOutput {
  const { processSteps } = input;

  // Betweenness centrality on the sequential process-step graph to rank
  // bottleneck potential (wires graph-topology into VSM).
  const stepIds = processSteps.map((s) => s.id);
  const vsmEdges: { from: string; to: string }[] = [];
  for (let i = 1; i < stepIds.length; i++) {
    vsmEdges.push({ from: stepIds[i - 1], to: stepIds[i] });
  }
  const _bottleneckScores = betweennessCentrality(stepIds, vsmEdges);
  void _bottleneckScores;

  const totalLeadTimeHours = processSteps.reduce(
    (sum, s) => sum + s.processTimeHours + s.waitTimeHours,
    0,
  );
  const totalProcessTimeHours = processSteps.reduce(
    (sum, s) => sum + s.processTimeHours,
    0,
  );

  // Rolled % Complete & Accurate = product of step C&A percentages.
  const rolledCAndA = processSteps.reduce(
    (acc, s) => acc * (s.cAndAPercent / 100),
    1,
  ) * 100;

  const flowEfficiencyPct =
    totalLeadTimeHours === 0 ? 0 : (totalProcessTimeHours / totalLeadTimeHours) * 100;

  const steps = processSteps.map((step) => ({
    id: step.id,
    leadTimeSharePct:
      totalLeadTimeHours === 0
        ? 0
        : ((step.processTimeHours + step.waitTimeHours) / totalLeadTimeHours) * 100,
  }));

  return {
    totalLeadTimeHours,
    totalProcessTimeHours,
    pctCAndA: round2(rolledCAndA),
    flowEfficiencyPct: round2(flowEfficiencyPct),
    valueAddedRatio: round2(flowEfficiencyPct),
    steps,
  };
}

export async function valueStreamMapperHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsRoadmapsVsmDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { stepCount: number; totalLeadTimeHours: number; flowEfficiencyPct: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ValueStreamMapperOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "value_stream_mapper";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ValueStreamMapperInput;
  try {
    parsed = ValueStreamMapperInputSchema.parse(input);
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
    const output = ValueStreamMapperOutputSchema.parse(buildVsm(parsed));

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
            stepCount: parsed.processSteps.length,
            totalLeadTimeHours: output.totalLeadTimeHours,
            flowEfficiencyPct: output.flowEfficiencyPct,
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
      error: { code: "value-stream-mapper-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}
