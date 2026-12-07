// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — flow_metrics_engine tests
//
import { describe, it, expect } from "vitest";
import { flowMetricsEngineHandler } from "../src/flow-metrics-engine";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const baseTime = new Date("2026-01-05T00:00:00Z").toISOString();
const input = {
  workItems: [
    { id: "11111111-1111-1111-1111-111111111111", title: "Item A", status: "Done", createdAt: baseTime, startedAt: baseTime, completedAt: new Date("2026-01-05T02:00:00Z").toISOString(), enteredStatusAt: baseTime, cycleTimeHours: 2 },
    { id: "22222222-2222-2222-2222-222222222222", title: "Item B", status: "Done", createdAt: baseTime, startedAt: baseTime, completedAt: new Date("2026-01-05T04:00:00Z").toISOString(), enteredStatusAt: baseTime, cycleTimeHours: 4 },
    { id: "33333333-3333-3333-3333-333333333333", title: "Item C", status: "Done", createdAt: baseTime, startedAt: baseTime, completedAt: new Date("2026-01-05T06:00:00Z").toISOString(), enteredStatusAt: baseTime, cycleTimeHours: 6 },
    { id: "44444444-4444-4444-4444-444444444444", title: "Item D", status: "Done", createdAt: baseTime, startedAt: baseTime, completedAt: new Date("2026-01-05T08:00:00Z").toISOString(), enteredStatusAt: baseTime, cycleTimeHours: 8 },
    { id: "55555555-5555-5555-5555-555555555555", title: "Item E", status: "Done", createdAt: baseTime, startedAt: baseTime, completedAt: new Date("2026-01-05T10:00:00Z").toISOString(), enteredStatusAt: baseTime, cycleTimeHours: 10 },
    { id: "66666666-6666-6666-6666-666666666666", title: "Item F", status: "In Progress", createdAt: baseTime, enteredStatusAt: baseTime },
  ],
  timeWindowStart: new Date("2026-01-05T00:00:00Z").toISOString(),
  timeWindowEnd: new Date("2026-01-05T23:59:59Z").toISOString(),
  wipLimit: 24,
};

describe("flow_metrics_engine", () => {
  it("computes cycle time / lead time percentiles, throughput, WIP and flow efficiency", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await flowMetricsEngineHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await flowMetricsEngineHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.cycleTime.p50).toBe(6);
    expect(out.cycleTime.p85).toBe(10);
    expect(out.cycleTime.p95).toBe(10);
    expect(out.cycleTime.mean).toBe(6);
    expect(out.throughput).toBe(5);
    expect(out.wipCount).toBe(1);
    expect(out.flowEfficiencyPct).toBeGreaterThanOrEqual(0);
    expect(out.flowEfficiencyPct).toBeLessThanOrEqual(100);
    expect(Array.isArray(out.agingWip)).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await flowMetricsEngineHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await flowMetricsEngineHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      flowMetricsEngineHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await flowMetricsEngineHandler(
      { ...input, timeWindowStart: "not-a-date" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
