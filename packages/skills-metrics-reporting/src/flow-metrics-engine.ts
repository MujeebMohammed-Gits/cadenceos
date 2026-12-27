// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 11: flow_metrics_engine
//
// Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP
// count, Flow Efficiency, and Aging Work-in-Progress items for a time window.
import { z } from "zod";
import {
  type HitlGuard,
  FlowMetricsEngineInputSchema,
  type FlowMetricsEngineInput,
  FlowMetricsEngineOutputSchema,
  type FlowMetricsEngineOutput,
  DeliveryProfileEngine,
  type Sector,
  type Methodology,
  kalmanPredict,
  kalmanUpdate,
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

function variance(nums: number[]): number {
  if (nums.length < 2) return 0;
  const m = mean(nums);
  return nums.reduce((acc, v) => acc + Math.pow(v - m, 2), 0) / (nums.length - 1);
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

function computeFlowMetrics(input: FlowMetricsEngineInput): FlowMetricsEngineOutput {
  const { workItems, timeWindowStart, timeWindowEnd, wipLimit } = input;
  const start = new Date(timeWindowStart).getTime();
  const end = new Date(timeWindowEnd).getTime();

  const completed = workItems.filter((wi) => !!wi.completedAt);
  const cycleTimes: number[] = [];
  const leadTimes: number[] = [];
  for (const wi of completed) {
    const started = wi.startedAt ? new Date(wi.startedAt).getTime() : new Date(wi.createdAt).getTime();
    const finished = new Date(wi.completedAt!).getTime();
    const created = new Date(wi.createdAt).getTime();
    if (finished >= start && finished <= end) {
      cycleTimes.push(Math.max(0, (finished - started) / MS_PER_HOUR));
      leadTimes.push(Math.max(0, (finished - created) / MS_PER_HOUR));
    }
  }

  // Kalman smoothing on cycle time series (state = mean cycle time, process noise = variance).
  let kalmanState = { mean: mean(cycleTimes), variance: cycleTimes.length > 1 ? variance(cycleTimes) : 1 };
  const smoothedCycleTimes: number[] = [];
  for (const ct of cycleTimes) {
    kalmanState = kalmanPredict(kalmanState, 0.5);
    kalmanState = kalmanUpdate(kalmanState, ct, 1.0);
    smoothedCycleTimes.push(kalmanState.mean);
  }

  // CUSUM drift detection on cycle times; EWMA drift detection on lead times.
  const cycleDrift = cusum(cycleTimes, mean(cycleTimes), 2.0, "both");
  const leadDrift = ewma(leadTimes, 0.2, mean(leadTimes), 3.0);

  cycleTimes.sort((a: number, b: number) => a - b);
  leadTimes.sort((a: number, b: number) => a - b);

  const wipCount = workItems.filter((wi) => !wi.completedAt).length;

  let totalProcessTime = 0;
  let totalLeadTime = 0;
  for (const wi of workItems) {
    const created = new Date(wi.createdAt).getTime();
    const finished = wi.completedAt ? new Date(wi.completedAt).getTime() : end;
    const started = wi.startedAt ? new Date(wi.startedAt).getTime() : created;
    totalProcessTime += Math.max(0, finished - started);
    totalLeadTime += Math.max(0, finished - created);
  }
  const windowMs = Math.max(end - start, 1);
  const flowEfficiencyPct = totalLeadTime > 0
    ? Math.min(100, Math.round((totalProcessTime / totalLeadTime) * 100))
    : 0;

  const agingWip = workItems
    .filter((wi) => !wi.completedAt)
    .map((wi) => {
      const created = new Date(wi.createdAt).getTime();
      const ageHours = Math.max(0, (end - created) / MS_PER_HOUR);
      const overByHours = Math.max(0, ageHours - (wipLimit ?? 0));
      return { itemId: wi.id, title: wi.title, cycleTimeHours: ageHours, overByHours };
    })
    .filter((a) => a.cycleTimeHours > 0);

  return {
    cycleTime: {
      p50: percentile(cycleTimes, 50),
      p85: percentile(cycleTimes, 85),
      p95: percentile(cycleTimes, 95),
      mean: mean(cycleTimes),
    },
    leadTime: {
      p50: percentile(leadTimes, 50),
      p85: percentile(leadTimes, 85),
      p95: percentile(leadTimes, 95),
      mean: mean(leadTimes),
    },
    throughput: completed.length,
    wipCount,
    flowEfficiencyPct,
    agingWip,
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function flowMetricsEngineHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { throughput: number; wipCount: number; flowEfficiencyPct: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: FlowMetricsEngineOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "flow_metrics_engine";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: FlowMetricsEngineInput;
  try {
    parsed = FlowMetricsEngineInputSchema.parse(input);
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
    const output = FlowMetricsEngineOutputSchema.parse(computeFlowMetrics(parsed));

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
            throughput: output.throughput,
            wipCount: output.wipCount,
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
      error: {
        code: "flow-metrics-engine-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
