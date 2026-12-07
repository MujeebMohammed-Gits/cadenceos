// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — retro_action_accountability_tracker tests
//
import { describe, it, expect } from "vitest";
import { retroActionAccountabilityTrackerHandler } from "../src/retro-action-accountability-tracker";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  retroId: "Retro Sprint 12",
  actions: [
    { id: "11111111-1111-1111-1111-111111111111", title: "Automate PR reviews", owner: "alice", status: "completed", dueDate: new Date("2026-01-10T00:00:00Z").toISOString(), completedAt: new Date("2026-01-09T00:00:00Z").toISOString(), linkedMetric: "prReviewLatencyHours", baselineValue: 72, currentValue: 36 },
    { id: "22222222-2222-2222-2222-222222222222", title: "Reduce WIP", owner: "bob", status: "open", dueDate: new Date("2026-01-20T00:00:00Z").toISOString(), linkedMetric: "wipCount", baselineValue: 10, currentValue: 10 },
  ],
  previousFlowMetrics: { flowEfficiencyPct: 40, cycleTimeP95Hours: 120, throughput: 8 },
  currentFlowMetrics: { flowEfficiencyPct: 55, cycleTimeP95Hours: 100, throughput: 10 },
  previousDora: { deploymentFrequencyPerWeek: 2, leadTimeForChangesHours: 48, changeFailureRatePct: 20, mttrMinutes: 120 },
  currentDora: { deploymentFrequencyPerWeek: 5, leadTimeForChangesHours: 24, changeFailureRatePct: 10, mttrMinutes: 60 },
  workspaceId: "00000000-0000-0000-0000-000000000000",
};

describe("retro_action_accountability_tracker", () => {
  it("tracks retro actions and measures flow/DORA improvement", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await retroActionAccountabilityTrackerHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await retroActionAccountabilityTrackerHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.trackerId).toBeDefined();
    expect(out.retroId).toBe("Retro Sprint 12");
    expect(out.actionStatus.length).toBe(2);
    const done = out.actionStatus.find((a) => a.id === "11111111-1111-1111-1111-111111111111");
    expect(done!.completed).toBe(true);
    expect(done!.improvedMetric).toBe(true);
    expect(done!.improvementPct).toBe(-50);

    expect(out.overallImprovement.flowEfficiencyDeltaPct).toBe(15);
    expect(out.overallImprovement.mttrDeltaMinutes).toBe(-60);
    expect(["Improved", "Stable", "Declined"]).toContain(out.overallImprovement.doraTierChange);
    expect(Array.isArray(out.atRiskActions)).toBe(true);
    expect(Array.isArray(out.recommendations)).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await retroActionAccountabilityTrackerHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await retroActionAccountabilityTrackerHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      retroActionAccountabilityTrackerHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await retroActionAccountabilityTrackerHandler(
      { ...input, actions: [{ id: "x", title: "", owner: "", status: "bad", dueDate: "bad" }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
