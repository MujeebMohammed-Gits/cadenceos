// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — change_request_impact_analyzer tests
import { describe, it, expect } from "vitest";
import { changeRequestImpactAnalyzerHandler } from "../src/change-request-impact-analyzer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("change_request_impact_analyzer", () => {
  it("happy path computes effort/schedule/cost impact", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await changeRequestImpactAnalyzerHandler(
      {
        changeDescription: "Add a major new reporting module with custom dashboards",
        currentPlan: { effortHours: 160, scheduleDays: 20, cost: 160000 },
        baseline: { effortHours: 160, scheduleDays: 20 },
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(typeof preview.data?.confirmationToken).toBe("string");
    expect(preview.data?.preview.riskLevel).toMatch(/^(LOW|MEDIUM|HIGH)$/);
    expect(["ACCEPT", "REJECT", "ESCALATE"]).toContain(preview.data?.preview.recommendation);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await changeRequestImpactAnalyzerHandler(
      {
        changeDescription: "Add a major new reporting module with custom dashboards",
        currentPlan: { effortHours: 160, scheduleDays: 20, cost: 160000 },
        baseline: { effortHours: 160, scheduleDays: 20 },
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.impactOnEffortHours).toBeGreaterThan(0);
    expect(result.data?.result.impactOnScheduleDays).toBeGreaterThan(0);
    expect(result.data?.result.impactOnCost).toBeGreaterThan(0);
    expect(result.data?.result.recommendation).toBe("ESCALATE");
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("minor change accepts", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await changeRequestImpactAnalyzerHandler(
      {
        changeDescription: "Update documentation formatting",
        currentPlan: { effortHours: 160, scheduleDays: 20, cost: 160000 },
        baseline: {},
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await changeRequestImpactAnalyzerHandler(
      {
        changeDescription: "Update documentation formatting",
        currentPlan: { effortHours: 160, scheduleDays: 20, cost: 160000 },
        baseline: {},
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.result.recommendation).toBe("ACCEPT");
    expect(result.data?.result.riskLevel).toBe("LOW");
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await changeRequestImpactAnalyzerHandler(
      { changeDescription: "x", currentPlan: { effortHours: 100, scheduleDays: 10, cost: 50000 } },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await changeRequestImpactAnalyzerHandler(
      { changeDescription: "x", currentPlan: { effortHours: 100, scheduleDays: 10, cost: 50000 } },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      changeRequestImpactAnalyzerHandler(
        { changeDescription: "x", currentPlan: { effortHours: 100, scheduleDays: 10, cost: 50000 } },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await changeRequestImpactAnalyzerHandler(
      { changeDescription: "" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
