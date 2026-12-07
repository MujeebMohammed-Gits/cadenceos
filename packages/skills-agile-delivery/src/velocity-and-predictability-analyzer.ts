// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 7: velocity_and_predictability_analyzer
//
// Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion
// reliability %, and carryover rate.
import { z } from "zod";
import {
  type HitlGuard,
  VelocityPredictabilityAnalyzerInputSchema,
  type VelocityPredictabilityAnalyzerInput,
  VelocityPredictabilityAnalyzerOutputSchema,
  type VelocityPredictabilityAnalyzerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function analyzeVelocity(input: VelocityPredictabilityAnalyzerInput): VelocityPredictabilityAnalyzerOutput {
  const { historicalVelocities } = input;

  if (historicalVelocities.length === 0) {
    return {
      averageVelocity: 0,
      stdDev: 0,
      predictabilityPct: 0,
      forecastRange: [0, 0],
    };
  }

  const n = historicalVelocities.length;
  const sum = historicalVelocities.reduce((a, b) => a + b, 0);
  const averageVelocity = sum / n;

  const variance =
    historicalVelocities.reduce((acc, v) => acc + (v - averageVelocity) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);

  let predictabilityPct = 0;
  if (averageVelocity > 0) {
    const cv = stdDev / averageVelocity;
    predictabilityPct = Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
  }

  const forecastRange: [number, number] = [
    Math.max(0, Math.round(averageVelocity - stdDev)),
    Math.round(averageVelocity + stdDev),
  ];

  return {
    averageVelocity: Math.round(averageVelocity * 100) / 100,
    stdDev: Math.round(stdDev * 100) / 100,
    predictabilityPct,
    forecastRange,
  };
}

export async function velocityAndPredictabilityAnalyzerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { averageVelocity: number; stdDev: number; predictabilityPct: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: VelocityPredictabilityAnalyzerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "velocity_and_predictability_analyzer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: VelocityPredictabilityAnalyzerInput;
  try {
    parsed = VelocityPredictabilityAnalyzerInputSchema.parse(input);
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
    const output = VelocityPredictabilityAnalyzerOutputSchema.parse(analyzeVelocity(parsed));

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
            averageVelocity: output.averageVelocity,
            stdDev: output.stdDev,
            predictabilityPct: output.predictabilityPct,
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
        code: "velocity-and-predictability-analyzer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
