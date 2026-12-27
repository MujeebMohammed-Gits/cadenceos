// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 11: monte_carlo_delivery_forecaster
//
// Runs deterministic seeded (or configurable) 10,000-trial throughput
// simulations for "When will N items finish?" and "How many items by Date X?",
// returning P50/P70/P85/P95 completion dates/counts plus cold-start fallback.
import { z } from "zod";
import {
  type HitlGuard,
  MonteCarloDeliveryForecasterInputSchema,
  type MonteCarloDeliveryForecasterInput,
  MonteCarloDeliveryForecasterOutputSchema,
  type MonteCarloDeliveryForecasterOutput,
  DeliveryProfileEngine,
  type Sector,
  type Methodology,
  latinHypercubeMonteCarlo,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsMetricsReportingDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-000000000000";
const DEFAULT_TRIALS = 10000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state >>> 0) / 0xffffffff;
  };
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a: number, b: number) => a + b, 0) / nums.length;
}

function percentile(sorted: number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const idx = Math.ceil((p / 100) * n) - 1;
  return sorted[Math.max(0, Math.min(idx, n - 1))];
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

function computeForecast(input: MonteCarloDeliveryForecasterInput): MonteCarloDeliveryForecasterOutput {
  const {
    historicalThroughput,
    mode,
    itemsRemaining,
    targetDate,
    trials = DEFAULT_TRIALS,
    seed,
  } = input;

  const rng = createSeededRandom(seed ?? Date.now());
  const history = historicalThroughput.length > 0 ? historicalThroughput : [1];
  const coldStart = historicalThroughput.length === 0;
  const fallbackUsed = coldStart;

  const now = new Date().getTime();

  const draw = (): number => history[Math.floor(rng() * history.length)]!;

  const results: number[] = [];
  const completionDates: number[] = [];

  if (mode === "forecast-completion-date") {
    const remaining = itemsRemaining ?? 0;
    for (let t = 0; t < trials; t++) {
      let accumulated = 0;
      let weeks = 0;
      while (accumulated < remaining) {
        accumulated += draw();
        weeks += 1;
        if (weeks > 520) break; // safety cap (~10 years)
      }
      results.push(accumulated);
      completionDates.push(now + weeks * WEEK_MS);
    }
  } else {
    const target = targetDate ? new Date(targetDate).getTime() : now;
    const weeks = Math.max(1, Math.ceil((target - now) / WEEK_MS));
    for (let t = 0; t < trials; t++) {
      let total = 0;
      for (let w = 0; w < weeks; w++) {
        total += draw();
      }
      results.push(total);
      completionDates.push(target);
    }
  }

  results.sort((a: number, b: number) => a - b);
  completionDates.sort((a: number, b: number) => a - b);

  const p = (arr: number[], pct: number) => percentile(arr, pct);
  const toDate = (ms: number): string => new Date(ms).toISOString();

  // Cross-validate with seeded Latin Hypercube Monte Carlo over historical throughput.
  let lhsP85ItemCount: number | undefined;
  if (historicalThroughput.length > 0) {
    const weeks = mode === "forecast-completion-date"
      ? Math.max(1, Math.ceil((itemsRemaining ?? 0) / mean(historicalThroughput)))
      : Math.max(1, Math.ceil(((targetDate ? new Date(targetDate).getTime() : now) - now) / WEEK_MS));
    const n = historicalThroughput.length;
    const identityCorr: number[][] = historicalThroughput.map((_, i) =>
      historicalThroughput.map((_, j) => (i === j ? 1 : 0)),
    );
    const lhs = latinHypercubeMonteCarlo(historicalThroughput, identityCorr, seed ?? 42, trials);
    lhsP85ItemCount = lhs.p85;
  }

  return {
    trials,
    seed: seed ?? undefined,
    p50: mode === "forecast-completion-date"
      ? { completionDate: toDate(p(completionDates, 50)), itemCount: p(results, 50) }
      : { completionDate: undefined, itemCount: p(results, 50) },
    p70: mode === "forecast-completion-date"
      ? { completionDate: toDate(p(completionDates, 70)), itemCount: p(results, 70) }
      : { completionDate: undefined, itemCount: p(results, 70) },
    p85: mode === "forecast-completion-date"
      ? { completionDate: toDate(p(completionDates, 85)), itemCount: p(results, 85) }
      : { completionDate: undefined, itemCount: p(results, 85) },
    p95: mode === "forecast-completion-date"
      ? { completionDate: toDate(p(completionDates, 95)), itemCount: p(results, 95) }
      : { completionDate: undefined, itemCount: p(results, 95) },
    coldStart,
    fallbackUsed,
    forecastSummary: mode === "forecast-completion-date"
      ? `P85 completion in ~${Math.round(p(completionDates, 85) / WEEK_MS)} weeks (LHS cross-check p85: ${lhsP85ItemCount ?? "n/a"} items)`
      : `P85 throughput of ~${Math.round(p(results, 85))} items (LHS cross-check p85: ${lhsP85ItemCount ?? "n/a"} items)`,
    confidenceInterval: [toDate(p(completionDates, 50)), toDate(p(completionDates, 95))],
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function monteCarloDeliveryForecasterHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { p85ItemCount: number; trials: number; coldStart: boolean };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: MonteCarloDeliveryForecasterOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "monte_carlo_delivery_forecaster";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: MonteCarloDeliveryForecasterInput;
  try {
    parsed = MonteCarloDeliveryForecasterInputSchema.parse(input);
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
    const output = MonteCarloDeliveryForecasterOutputSchema.parse(computeForecast(parsed));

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
            p85ItemCount: output.p85.itemCount ?? 0,
            trials: output.trials,
            coldStart: output.coldStart,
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
        code: "monte-carlo-delivery-forecaster-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
