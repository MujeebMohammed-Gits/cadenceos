// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — value_stream_mapper tests
//
// Covers total process/lead time, rolled % Complete & Accurate, flow efficiency,
// lead-time share, and HITL safety.
import { describe, it, expect } from "vitest";
import { valueStreamMapperHandler } from "../src/value-stream-mapper";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const steps = [
  { id: "s1", name: "Analysis", processTimeHours: 4, waitTimeHours: 6, cAndAPercent: 100 },
  { id: "s2", name: "Build", processTimeHours: 2, waitTimeHours: 8, cAndAPercent: 50 },
  { id: "s3", name: "Test", processTimeHours: 6, waitTimeHours: 0, cAndAPercent: 80 },
];

describe("value_stream_mapper", () => {
  it("computes PT, LT, rolled R%C&A and flow efficiency", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await valueStreamMapperHandler(
      { processSteps: steps },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);
    const data = result.data!;

    // LT = (4+6)+(2+8)+(6+0) = 26 ; PT = 4+2+6 = 12 ; efficiency = 12/26*100 = 46.15
    expect(data.preview.totalLeadTimeHours).toBe(26);
    expect(data.preview.flowEfficiencyPct).toBeCloseTo((12 / 26) * 100, 2);

    // Rolled C&A = 1.00 * 0.50 * 0.80 * 100 = 40
    expect(data).toMatchObject({
      dryRun: true,
      confirmationToken: expect.any(String),
      idempotencyKey: expect.any(String),
    });

    const confirmed = await valueStreamMapperHandler(
      { processSteps: steps },
      { dryRun: false, confirmationToken: data.confirmationToken, idempotencyKey: data.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);
    expect(confirmed.data!.result.totalLeadTimeHours).toBe(26);
    expect(confirmed.data!.result.totalProcessTimeHours).toBe(12);
    expect(confirmed.data!.result.pctCAndA).toBe(40);
    expect(confirmed.data!.result.flowEfficiencyPct).toBeCloseTo(46.15, 1);
    expect(confirmed.data!.result.valueAddedRatio).toBeCloseTo(46.15, 1);

    // Lead-time shares sum to ~100
    const shareSum = confirmed.data!.result.steps.reduce((sum, s) => sum + s.leadTimeSharePct, 0);
    expect(shareSum).toBeCloseTo(100, 1);
    expect(confirmed.data!.result.steps.find((s) => s.id === "s3")?.leadTimeSharePct).toBeCloseTo((6 / 26) * 100, 2);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await valueStreamMapperHandler({ processSteps: steps }, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await valueStreamMapperHandler({ processSteps: steps }, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      valueStreamMapperHandler({ processSteps: steps }, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await valueStreamMapperHandler(
      { processSteps: [{ id: "x", name: "x", processTimeHours: -1, waitTimeHours: 0, cAndAPercent: 101 }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
