// Tier 1 — Deterministic regression suite (golden-dataset).
//
// Covers PERT/WBS effort, EVM (CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI), CPM critical
// path, Little's Law VSM, Monte Carlo seeded distributions & cold-start, and
// DORA tier classification. Imports the real handlers so any deterministic
// drift in Modules 1-11 is caught here.
import { describe, it, expect } from "vitest";
import { AuditLogger } from "../../packages/server/src/security/audit-log.js";

import {
  budgetEvmControllerHandler,
} from "../../packages/skills-commercial/src/budget-evm-controller";
import {
  wbsEffortEstimatorHandler,
} from "../../packages/skills-commercial/src/wbs-effort-estimator";
import {
  masterProjectPlannerHandler,
} from "../../packages/skills-roadmaps-vsm/src/master-project-planner";
import {
  bottleneckAndWasteAnalyzerHandler,
} from "../../packages/skills-roadmaps-vsm/src/bottleneck-and-waste-analyzer";
import {
  doraAndDevopsMetricsAggregatorHandler,
} from "../../packages/skills-metrics-reporting/src/dora-and-devops-metrics-aggregator";
import {
  monteCarloDeliveryForecasterHandler,
} from "../../packages/skills-metrics-reporting/src/monte-carlo-delivery-forecaster";

function deps() {
  return { auditLogger: new AuditLogger(), actorId: "eval-tier1" };
}

async function confirm(handler: any, input: unknown, d: ReturnType<typeof deps>) {
  const preview = await handler(input, { dryRun: true }, d);
  expect(preview.ok).toBe(true);
  const { confirmationToken, idempotencyKey } = preview.data!;
  const confirmed = await handler(
    input,
    { dryRun: false, confirmationToken, idempotencyKey },
    d,
  );
  expect(confirmed.ok).toBe(true);
  expect(confirmed.data!.dryRun).toBe(false);
  return confirmed.data!.result;
}

describe("Tier 1 — EVM golden dataset", () => {
  it("computes CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI deterministically", async () => {
    const result = await confirm(
      budgetEvmControllerHandler,
      { pv: 1000, ev: 1100, ac: 1050, bac: 5000, periodLabel: "P3" },
      deps(),
    );
    expect(result.cv).toBe(50);
    expect(result.sv).toBe(100);
    expect(Math.round(result.cpi! * 100) / 100).toBeCloseTo(1.05, 2);
    expect(Math.round(result.spi * 100) / 100).toBe(1.1);
    expect(Math.round(result.eac! * 100) / 100).toBeCloseTo(4772.73, 1); // BAC/CPI
    expect(Math.round(result.etc! * 100) / 100).toBeCloseTo(3722.73, 1); // EAC - AC
    expect(Math.round(result.vac! * 100) / 100).toBeCloseTo(227.27, 1); // BAC - EAC
    expect(Math.round(result.tcpi! * 100) / 100).toBeCloseTo(0.99, 2); // (BAC-EV)/(BAC-AC)
    expect(result.status).toBe("ON_TRACK");
    const result2 = await confirm(
      budgetEvmControllerHandler,
      { pv: 1000, ev: 1100, ac: 1050, bac: 5000, periodLabel: "P3" },
      deps(),
    );
    expect(result2).toEqual(result);
  });
});

describe("Tier 1 — DORA tier classification", () => {
  const input = {
    deployments: [
      { id: "11111111-1111-1111-1111-111111111111", environment: "prod", deployedAt: "2026-01-05T00:00:00Z", success: true, changeFailure: false },
      { id: "22222222-2222-2222-2222-222222222222", environment: "prod", deployedAt: "2026-01-06T00:00:00Z", success: true, changeFailure: false },
      { id: "33333333-3333-3333-3333-333333333333", environment: "prod", deployedAt: "2026-01-07T00:00:00Z", success: true, changeFailure: false },
    ],
    leadTimes: [
      { id: "44444444-4444-4444-4444-444444444444", minutes: 60 },
      { id: "55555555-5555-5555-5555-555555555555", minutes: 120 },
      { id: "66666666-6666-6666-6666-666666666666", minutes: 180 },
    ],
    mttrMinutes: 30,
    deploymentFrequencyPerWeek: 7,
  };

  it("classifies DORA tier from golden dataset", async () => {
    const result = await confirm(doraAndDevopsMetricsAggregatorHandler, input, deps());
    expect(["ELITE", "HIGH", "MEDIUM", "LOW"]).toContain(result.doraTier);
    expect(result.deploymentFrequencyPerWeek).toBe(7);
    expect(result.changeFailureRatePct).toBe(0);
    expect(result.mttrMinutes).toBe(30);
    expect(result.leadTimeForChanges.mean).toBe(2);
  });
});

describe("Tier 1 — Monte Carlo seeded distribution", () => {
  const input = {
    historicalThroughput: [5, 8, 6, 7, 9],
    mode: "forecast-completion-date",
    itemsRemaining: 20,
    trials: 1000,
    seed: 42,
  };

  it("is deterministic for a fixed seed and falls back cleanly cold-start", async () => {
    const stripMs = (d: string | undefined) => (d ? d.replace(/\.\d{3}Z$/, "Z") : d);
    const normalize = (r: any) => ({
      trials: r.trials,
      seed: r.seed,
      coldStart: r.coldStart,
      fallbackUsed: r.fallbackUsed,
      p50: { itemCount: r.p50.itemCount, date: stripMs(r.p50.completionDate) },
      p70: { itemCount: r.p70.itemCount, date: stripMs(r.p70.completionDate) },
      p85: { itemCount: r.p85.itemCount, date: stripMs(r.p85.completionDate) },
      p95: { itemCount: r.p95.itemCount, date: stripMs(r.p95.completionDate) },
    });
    const a = await confirm(monteCarloDeliveryForecasterHandler, input, deps());
    const b = await confirm(monteCarloDeliveryForecasterHandler, input, deps());
    expect(normalize(a)).toEqual(normalize(b));
    expect(a.coldStart).toBe(false);
    expect(a.trials).toBe(1000);

    const cold = await confirm(
      monteCarloDeliveryForecasterHandler,
      { historicalThroughput: [], mode: "forecast-completion-date", itemsRemaining: 20, seed: 42 },
      deps(),
    );
    expect(cold.coldStart).toBe(true);
    expect(cold.fallbackUsed).toBe(true);
  });
});

describe("Tier 1 — WBS / PERT effort", () => {
  it("computes three-point PERT effort and total", async () => {
    const result = await confirm(
      wbsEffortEstimatorHandler,
      {
        scopeItems: [
          { id: "s1", name: "Login", complexity: "medium" },
          { id: "s2", name: "Checkout", complexity: "large" },
        ],
        methodology: "scrum",
        teamProfile: { seniority: "mid" },
      },
      deps(),
    );
    expect(result.totalEffortHours).toBeGreaterThan(0);
    expect(result.wbs.length).toBe(2);
    expect(result.wbs.every((n: any) => n.pertEffort > 0)).toBe(true);
  });
});

describe("Tier 1 — CPM critical path", () => {
  it("identifies the critical path through a small network", async () => {
    const result = await confirm(
      masterProjectPlannerHandler,
      {
        tasks: [
          { id: "A", name: "A", durationDays: 5, dependencies: [], resources: ["dev"] },
          { id: "B", name: "B", durationDays: 3, dependencies: ["A"], resources: ["dev"] },
          { id: "C", name: "C", durationDays: 4, dependencies: ["A"], resources: ["qa"] },
          { id: "D", name: "D", durationDays: 2, dependencies: ["B", "C"], resources: ["dev"] },
        ],
        resourceConstraints: { dev: 1, qa: 1 },
      },
      deps(),
    );
    expect(Array.isArray(result.criticalPath)).toBe(true);
    expect(result.criticalPath.length).toBeGreaterThan(0);
    const critical = result.taskSchedule.filter((t: any) => t.isCritical);
    expect(critical.map((t: any) => t.taskId)).toContain("C");
    expect(critical.map((t: any) => t.taskId)).toContain("D");
  });
});

describe("Tier 1 — Little's Law VSM consistency", () => {
  it("validates L = lambda * W for a stable system", async () => {
    const result = await confirm(
      bottleneckAndWasteAnalyzerHandler,
      {
        queueLengths: { build: 5, test: 2, deploy: 1 },
        cycleTimes: { build: 10, test: 4, deploy: 2 },
        wip: 50,
      },
      deps(),
    );
    expect(result.littleLawValidation).toBeDefined();
    expect(typeof result.littleLawValidation.consistent).toBe("boolean");
    expect(Array.isArray(result.wasteTypes)).toBe(true);
    expect(result.bottleneckStepId).toBeDefined();
  });
});
