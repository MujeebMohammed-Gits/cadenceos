// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — velocity_and_predictability_analyzer tests
//
import { describe, it, expect } from "vitest";
import { velocityAndPredictabilityAnalyzerHandler } from "../src/velocity-and-predictability-analyzer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

describe("velocity_and_predictability_analyzer", () => {
  it("computes average velocity, std dev, predictability, forecast range", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const velocities = [20, 22, 18, 24, 20];
    const result = await velocityAndPredictabilityAnalyzerHandler(
      { historicalVelocities: velocities },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);

    const confirmed = await velocityAndPredictabilityAnalyzerHandler(
      { historicalVelocities: velocities },
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    const avg = 20.8;
    expect(out.averageVelocity).toBeCloseTo(avg, 1);
    expect(out.stdDev).toBeGreaterThanOrEqual(0);
    expect(out.predictabilityPct).toBeGreaterThanOrEqual(0);
    expect(out.predictabilityPct).toBeLessThanOrEqual(100);
    expect(out.forecastRange[0]).toBeLessThanOrEqual(out.forecastRange[1]);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("empty history returns zeros", async () => {
    const result = await velocityAndPredictabilityAnalyzerHandler(
      { historicalVelocities: [] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(true);
    const out = result.data!.preview;
    expect(out.averageVelocity).toBe(0);
    expect(out.stdDev).toBe(0);
    expect(out.predictabilityPct).toBe(0);
  });

  it("invalid input returns validation-error", async () => {
    const result = await velocityAndPredictabilityAnalyzerHandler(
      { historicalVelocities: [-1] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
