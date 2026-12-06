// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — wbs_and_effort_estimator tests
import { describe, it, expect } from "vitest";
import { wbsEffortEstimatorHandler, pertExpected, pertStdDev, pertConfidenceIntervals } from "../src/wbs-effort-estimator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

const scopeItems = [
  { id: "i1", name: "Discovery", parentId: undefined as string | undefined, complexity: "medium" as const },
  { id: "i2", name: "Build API", parentId: "i1", complexity: "large" as const },
  { id: "i3", name: "Build UI", parentId: "i1", complexity: "large" as const },
  { id: "i4", name: "Deploy", parentId: undefined, complexity: "small" as const },
];

describe("wbs_and_effort_estimator", () => {
  it("PERT formulas are deterministic", () => {
    expect(pertExpected(4, 16, 40)).toBeCloseTo(18, 2);
    expect(pertStdDev(4, 40)).toBe(6);
    const ci = pertConfidenceIntervals(16.667, 6);
    expect(ci.p50).toBe(16.667);
    expect(ci.p85).toBeCloseTo(16.667 + 1.0364 * 6, 2);
    expect(ci.p95).toBeCloseTo(16.667 + 1.645 * 6, 2);
  });

  it("happy path produces WBS with PERT intervals and critical path", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await wbsEffortEstimatorHandler(
      { scopeItems, methodology: "scrum", teamProfile: {}, confidenceFactors: [] },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.nodeCount).toBe(4);
    expect(preview.data?.preview.totalEffortHours).toBeGreaterThan(0);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await wbsEffortEstimatorHandler(
      { scopeItems, methodology: "scrum", teamProfile: {}, confidenceFactors: [] },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.wbs.length).toBe(4);
    for (const node of result.data!.result.wbs) {
      expect(node.effortOptimistic).toBeGreaterThan(0);
      expect(node.effortMostLikely).toBeGreaterThan(node.effortOptimistic);
      expect(node.effortPessimistic).toBeGreaterThan(node.effortMostLikely);
      expect(node.confidenceRange[0]).toBe(node.pertEffort);
      expect(node.confidenceRange[1]).toBeGreaterThan(node.pertEffort);
    }
    expect(result.data?.result.totalEffortHours).toBeGreaterThan(0);
    expect(Array.isArray(result.data?.result.criticalPath)).toBe(true);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await wbsEffortEstimatorHandler(
      { scopeItems, methodology: "scrum", teamProfile: {} },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await wbsEffortEstimatorHandler(
      { scopeItems, methodology: "scrum", teamProfile: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      wbsEffortEstimatorHandler(
        { scopeItems, methodology: "scrum", teamProfile: {} },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await wbsEffortEstimatorHandler(
      { scopeItems: [{ id: "x", name: "x", complexity: "invalid-complexity" as never }], methodology: "scrum", teamProfile: {} },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
