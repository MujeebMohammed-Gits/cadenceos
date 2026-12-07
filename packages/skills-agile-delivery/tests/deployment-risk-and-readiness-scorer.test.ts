// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — deployment_risk_and_readiness_scorer tests
//
import { describe, it, expect } from "vitest";
import { deploymentRiskAndReadinessScorerHandler } from "../src/deployment-risk-and-readiness-scorer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  diffSizeLines: 1500,
  criticalModuleCount: 5,
  testCoverageDeltaPct: -10,
  rollbackPlanExists: false,
  featureFlagsCount: 12,
};

describe("deployment_risk_and_readiness_scorer", () => {
  it("scores deployment risk and readiness", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await deploymentRiskAndReadinessScorerHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await deploymentRiskAndReadinessScorerHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.riskScore).toBeGreaterThan(50);
    expect(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).toContain(out.riskLevel);
    expect(out.riskFactors.length).toBeGreaterThan(0);
    expect(out.readinessChecklist.length).toBe(5);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("low risk for safe deployment", async () => {
    const result = await deploymentRiskAndReadinessScorerHandler(
      { ...input, diffSizeLines: 100, criticalModuleCount: 0, testCoverageDeltaPct: 0, rollbackPlanExists: true, featureFlagsCount: 1 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(true);
    const out = result.data!.preview;
    expect(out.riskScore).toBeLessThan(15);
    expect(out.riskLevel).toBe("LOW");
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await deploymentRiskAndReadinessScorerHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await deploymentRiskAndReadinessScorerHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      deploymentRiskAndReadinessScorerHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await deploymentRiskAndReadinessScorerHandler(
      { ...input, testCoverageDeltaPct: -101 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
