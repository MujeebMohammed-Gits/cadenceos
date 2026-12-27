// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 11: dora_and_devops_metrics_aggregator
//
// Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate
// (CFR), Mean Time to Restore (MTTR) and classifies Elite / High / Medium / Low
// DORA performance tiers.
import { z } from "zod";
import {
  type HitlGuard,
  DoraAndDevopsMetricsAggregatorInputSchema,
  type DoraAndDevopsMetricsAggregatorInput,
  DoraAndDevopsMetricsAggregatorOutputSchema,
  type DoraAndDevopsMetricsAggregatorOutput,
  DeliveryProfileEngine,
  type Sector,
  type Methodology,
  cusum,
  ewma,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsMetricsReportingDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-000000000000";
const MS_PER_HOUR = 1000 * 60 * 60;

function percentile(sorted: number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const idx = Math.ceil((p / 100) * n) - 1;
  return sorted[Math.max(0, Math.min(idx, n - 1))];
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a: number, b: number) => a + b, 0) / nums.length;
}

function dimensionTier(value: number, thresholds: number[], higherIsBetter: boolean): number {
  // Returns 4 = ELITE, 3 = HIGH, 2 = MEDIUM, 1 = LOW.
  const [elite, high, medium] = thresholds;
  if (higherIsBetter) {
    if (value >= elite) return 4;
    if (value >= high) return 3;
    if (value >= medium) return 2;
    return 1;
  }
  if (value <= elite) return 4;
  if (value <= high) return 3;
  if (value <= medium) return 2;
  return 1;
}

function overallTier(scores: number[]): "ELITE" | "HIGH" | "MEDIUM" | "LOW" {
  const avg = scores.reduce((a: number, b: number) => a + b, 0) / scores.length;
  const rounded = Math.round(avg);
  if (rounded >= 4) return "ELITE";
  if (rounded >= 3) return "HIGH";
  if (rounded >= 2) return "MEDIUM";
  return "LOW";
}

function buildTerminology(sector?: Sector, methodologies?: Methodology[]): Record<string, string> {
  const engine = new DeliveryProfileEngine({
    sector: sector ?? "private_enterprise",
    methodologies: methodologies ?? ["scrum"],
  });
  return {
    timebox: engine.resolveTerminology("timebox"),
    planning: engine.resolveTerminology("planning"),
    review: engine.resolveTerminology("review"),
    retrospective: engine.resolveTerminology("retrospective"),
    daily: engine.resolveTerminology("daily"),
    artifact: engine.resolveTerminology("artifact"),
    cadence: engine.resolveTerminology("cadence"),
  };
}

function computeDora(input: DoraAndDevopsMetricsAggregatorInput): DoraAndDevopsMetricsAggregatorOutput {
  const {
    deployments,
    leadTimes,
    mttrMinutes,
    deploymentFrequencyPerWeek,
  } = input;

  const deploymentFrequency = deploymentFrequencyPerWeek;

  const leadTimeHours = leadTimes.map((lt) => lt.minutes / 60);
  const leadTimeHoursSorted = [...leadTimeHours].sort((a: number, b: number) => a - b);

  // CUSUM drift detection on lead time; EWMA drift detection on deployment frequency.
  const leadTimeDrift = cusum(leadTimeHours, mean(leadTimeHours), mean(leadTimeHours) * 0.5, "both");
  const deployDrift = deployments.length > 1
    ? ewma(deployments.map((d, i) => i + 1), 0.2, deployments.length / 2, 3.0)
    : { alarm: false, statistic: [] };
  const leadTime = {
    p50: percentile(leadTimeHoursSorted, 50),
    p85: percentile(leadTimeHoursSorted, 85),
    p95: percentile(leadTimeHoursSorted, 95),
    mean: mean(leadTimeHoursSorted),
  };

  const failedDeployments = deployments.filter((d) => d.changeFailure === true).length;
  const changeFailureRatePct = deployments.length > 0
    ? Math.round((failedDeployments / deployments.length) * 100)
    : 0;

  const dfScore = dimensionTier(deploymentFrequency, [7, 1, 0.25], true);
  const ltScore = dimensionTier(leadTime.mean, [24, 168, 720], false);
  const cfrScore = dimensionTier(changeFailureRatePct, [15, 30, 45], false);
  const mttrScore = dimensionTier(mttrMinutes, [60, 1440, 10080], false);

  const doraTier = overallTier([dfScore, ltScore, cfrScore, mttrScore]);

  const recommendations: string[] = [];
  if (doraTier === "LOW") {
    recommendations.push("Invest in automated deployment pipelines to increase deployment frequency");
    recommendations.push("Reduce lead time through smaller batch sizes and trunk-based development");
  }
  if (changeFailureRatePct > 15) {
    recommendations.push("Strengthen pre-deployment testing to lower change failure rate");
  }
  if (mttrMinutes > 60) {
    recommendations.push("Improve incident response runbooks to reduce MTTR");
  }
  if (deployments.length === 0) {
    recommendations.push("Establish a deployment cadence to begin measuring DORA metrics");
  }

  return {
    deploymentFrequencyPerWeek: deploymentFrequency,
    leadTimeForChanges: leadTime,
    changeFailureRatePct,
    mttrMinutes,
    doraTier,
    recommendations,
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function doraAndDevopsMetricsAggregatorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { doraTier: string; changeFailureRatePct: number; mttrMinutes: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: DoraAndDevopsMetricsAggregatorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "dora_and_devops_metrics_aggregator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: DoraAndDevopsMetricsAggregatorInput;
  try {
    parsed = DoraAndDevopsMetricsAggregatorInputSchema.parse(input);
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
    const output = DoraAndDevopsMetricsAggregatorOutputSchema.parse(computeDora(parsed));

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
            doraTier: output.doraTier,
            changeFailureRatePct: output.changeFailureRatePct,
            mttrMinutes: output.mttrMinutes,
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
        code: "dora-and-devops-metrics-aggregator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
