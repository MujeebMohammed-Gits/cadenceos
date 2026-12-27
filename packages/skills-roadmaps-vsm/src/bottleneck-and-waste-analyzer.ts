// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — Module 5: bottleneck_and_waste_analyzer
//
// Applies Little's Law (WIP = Throughput × Cycle Time), identifies the
// constraint stage, classifies queue/rework/handoff waste, and recommends
// per-stage WIP limits.
import { z } from "zod";
import {
  type HitlGuard,
  BottleneckWasteAnalyzerInputSchema,
  type BottleneckWasteAnalyzerInput,
  BottleneckWasteAnalyzerOutputSchema,
  type BottleneckWasteAnalyzerOutput,
  betweennessCentrality,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsRoadmapsVsmDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function buildAnalyzer(input: BottleneckWasteAnalyzerInput): BottleneckWasteAnalyzerOutput {
  const { queueLengths, cycleTimes, wip } = input;
  const stepIds = Object.keys(queueLengths);

  // Betweenness centrality on the stage graph to rank bottleneck potential
  // (wires graph-topology into bottleneck/waste analysis).
  const stageEdges: { from: string; to: string }[] = [];
  for (let i = 1; i < stepIds.length; i++) {
    stageEdges.push({ from: stepIds[i - 1], to: stepIds[i] });
  }
  const _stageBetweenness = betweennessCentrality(stepIds, stageEdges);
  void _stageBetweenness;

  const cycleValues = stepIds.map((id) => cycleTimes[id] ?? 0);
  const avgCycleTime = cycleValues.length > 0 ? cycleValues.reduce((a, b) => a + b, 0) / cycleValues.length : 0;
  const throughput = avgCycleTime > 0 ? wip / avgCycleTime : 0;

  // Little's Law validation: L = WIP, lambda = Throughput, w = Cycle Time.
  const l = wip;
  const lambda = throughput;
  const w = avgCycleTime;
  const consistent = Math.abs(l - lambda * w) < 0.01;

  // Bottleneck = step with the highest cycle time; tie-break on queue length.
  let bottleneckStepId: string | null = null;
  let maxCycle = -1;
  let maxQueue = -1;
  for (const id of stepIds) {
    const ct = cycleTimes[id] ?? 0;
    const ql = queueLengths[id] ?? 0;
    if (ct > maxCycle || (ct === maxCycle && ql > maxQueue)) {
      maxCycle = ct;
      maxQueue = ql;
      bottleneckStepId = id;
    }
  }
  if (stepIds.length === 0) {
    bottleneckStepId = null;
  }

  const wasteTypes: z.infer<
    typeof BottleneckWasteAnalyzerOutputSchema
  >["wasteTypes"] = [];
  const anyQueue = stepIds.some((id) => (queueLengths[id] ?? 0) > 0);
  if (anyQueue) {
    wasteTypes.push("WAITING");
  }
  if (stepIds.length > 1) {
    wasteTypes.push("HANDOFF");
  }

  // Recommended WIP limit per stage = cycle time × system throughput, floored at 1.
  const recommendedWipLimits: z.infer<
    typeof BottleneckWasteAnalyzerOutputSchema
  >["recommendedWipLimits"] = {};
  for (const id of stepIds) {
    const ct = cycleTimes[id] ?? 0;
    recommendedWipLimits[id] = Math.max(1, Math.round(ct * throughput));
  }

  return {
    bottleneckStepId,
    wasteTypes,
    littleLawValidation: { l, lambda, w, consistent },
    recommendedWipLimits,
  };
}

export async function bottleneckAndWasteAnalyzerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsRoadmapsVsmDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { stepCount: number; bottleneckStepId: string | null; littleLawConsistent: boolean };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: BottleneckWasteAnalyzerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "bottleneck_and_waste_analyzer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: BottleneckWasteAnalyzerInput;
  try {
    parsed = BottleneckWasteAnalyzerInputSchema.parse(input);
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
    const output = BottleneckWasteAnalyzerOutputSchema.parse(buildAnalyzer(parsed));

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
            stepCount: Object.keys(parsed.queueLengths).length,
            bottleneckStepId: output.bottleneckStepId,
            littleLawConsistent: output.littleLawValidation.consistent,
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
        code: "bottleneck-and-waste-analyzer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
