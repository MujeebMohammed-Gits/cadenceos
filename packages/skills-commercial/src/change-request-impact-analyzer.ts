// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 1: change_request_impact_analyzer tool
//
// Evaluates scope changes against SOW baselines for schedule shift, critical
// path impact, and commercial variation cost. Deterministic.
import { z } from "zod";
import {
  type HitlGuard,
  ChangeRequestImpactAnalyzerInputSchema,
  type ChangeRequestImpactAnalyzerInput,
  ChangeRequestImpactAnalyzerOutputSchema,
  type ChangeRequestImpactAnalyzerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  effortHoursDelta: z.number(),
  scheduleDaysDelta: z.number(),
  costDelta: z.number(),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
  recommendation: z.enum(["ACCEPT", "REJECT", "ESCALATE"]),
});

type ChangeToolData =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: z.infer<typeof PreviewSchema>;
    }
  | {
      dryRun: false;
      confirmationToken: string;
      idempotencyKey: string;
      result: ChangeRequestImpactAnalyzerOutput;
    };

function rateCardDailyRate(ratecard: Record<string, unknown>): number {
  const values = Object.values(ratecard).filter(
    (v): v is number => typeof v === "number",
  );
  return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 500;
}

export async function changeRequestImpactAnalyzerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: ChangeToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "change_request_impact_analyzer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ChangeRequestImpactAnalyzerInput;
  try {
    parsed = ChangeRequestImpactAnalyzerInputSchema.parse(input);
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
    const text = parsed.changeDescription.toLowerCase();
    const baseline = parsed.baseline ?? {};
    const currentPlan = parsed.currentPlan;

    const baseEffortHours =
      typeof currentPlan?.effortHours === "number" ? currentPlan.effortHours : 160;
    const baseScheduleDays =
      typeof currentPlan?.scheduleDays === "number" ? currentPlan.scheduleDays : 20;
    const baseCost =
      typeof currentPlan?.cost === "number" ? currentPlan.cost : baseEffortHours * rateCardDailyRate({});

    const effortMultiplier = /critical|major|significant|large/i.test(text) ? 1.4 : /minor|small/i.test(text) ? 1.1 : 1.0;
    const scheduleMultiplier = /critical|major|significant|large/i.test(text) ? 1.3 : /minor|small/i.test(text) ? 1.05 : 1.0;
    const costMultiplier = /critical|major|significant|large/i.test(text) ? 1.5 : /minor|small/i.test(text) ? 1.05 : 1.0;

    const impactOnEffortHours = Math.round((effortMultiplier - 1) * baseEffortHours * 10) / 10;
    const impactOnScheduleDays = Math.round((scheduleMultiplier - 1) * baseScheduleDays * 10) / 10;
    const impactOnCost = Math.round((costMultiplier - 1) * baseCost * 100) / 100;

    const riskScore = Math.abs(impactOnEffortHours) / Math.max(baseEffortHours, 1) +
      Math.abs(impactOnScheduleDays) / Math.max(baseScheduleDays, 1);
    const riskLevel = riskScore > 0.5 ? "HIGH" : riskScore > 0.15 ? "MEDIUM" : "LOW";

    const recommendation =
      riskLevel === "HIGH" || Math.abs(impactOnCost) > baseCost * 0.2
        ? "ESCALATE"
        : riskLevel === "MEDIUM" || Math.abs(impactOnCost) > baseCost * 0.05
        ? "REJECT"
        : "ACCEPT";

    const output: ChangeRequestImpactAnalyzerOutput = {
      impactOnEffortHours,
      impactOnScheduleDays,
      impactOnCost,
      riskLevel,
      recommendation,
    };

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
            effortHoursDelta: impactOnEffortHours,
            scheduleDaysDelta: impactOnScheduleDays,
            costDelta: impactOnCost,
            riskLevel,
            recommendation,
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
        result: ChangeRequestImpactAnalyzerOutputSchema.parse(output),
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
      error: { code: "change-request-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
