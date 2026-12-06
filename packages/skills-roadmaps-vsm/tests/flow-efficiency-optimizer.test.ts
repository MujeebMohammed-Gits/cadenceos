// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — flow_efficiency_optimizer tests
//
// Covers flow-efficiency forecast, optimized WIP limits, experiment list,
// and HITL safety.
import { describe, it, expect } from "vitest";
import { flowEfficiencyOptimizerHandler } from "../src/flow-efficiency-optimizer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const currentVsm = {
  totalLeadTimeHours: 26,
  totalProcessTimeHours: 12,
  pctCAndA: 40,
  flowEfficiencyPct: 30,
  valueAddedRatio: 30,
  steps: [
    { id: "s1", leadTimeSharePct: 38.46 },
    { id: "s2", leadTimeSharePct: 38.46 },
    { id: "s3", leadTimeSharePct: 23.08 },
  ],
};

describe("flow_efficiency_optimizer", () => {
  it("forecasts lead-time savings and optimized WIP limits", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await flowEfficiencyOptimizerHandler(
      { currentVsm, wipLimits: { S1: 10, S2: 20 } },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data!.preview.currentFlowEfficiencyPct).toBe(30);
    expect(result.data!.preview.expectedFlowEfficiencyPct).toBe(45);

    const confirmed = await flowEfficiencyOptimizerHandler(
      { currentVsm, wipLimits: { S1: 10, S2: 20 } },
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.expectedFlowEfficiencyPct).toBe(45);
    expect(out.optimizedWipLimits["S1"]).toBe(8);
    expect(out.optimizedWipLimits["S2"]).toBe(16);
    expect(Object.values(out.optimizedWipLimits).every((v) => v >= 1)).toBe(true);
    expect(out.experiments.length).toBe(3);
    expect(out.experiments[0].hypothesis).toContain("WIP");

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("caps expected flow efficiency at 100", async () => {
    const result = await flowEfficiencyOptimizerHandler(
      { currentVsm: { ...currentVsm, flowEfficiencyPct: 95 }, wipLimits: {} },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.data!.preview.expectedFlowEfficiencyPct).toBe(100);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await flowEfficiencyOptimizerHandler(
      { currentVsm, wipLimits: {} },
      { dryRun: true },
      deps,
    );
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await flowEfficiencyOptimizerHandler(
      { currentVsm, wipLimits: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      flowEfficiencyOptimizerHandler(
        { currentVsm, wipLimits: {} },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await flowEfficiencyOptimizerHandler(
      { currentVsm: { ...currentVsm, flowEfficiencyPct: 200 }, wipLimits: {} },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
