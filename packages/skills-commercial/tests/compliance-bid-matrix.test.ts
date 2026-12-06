// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — compliance_and_bid_matrix_builder tests
import { describe, it, expect } from "vitest";
import { complianceBidMatrixHandler } from "../src/compliance-bid-matrix";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

const deconstruction = {
  sections: [{ id: "s1", title: "Scope", summary: "Scope section", requirements: [] }],
  mandatoryCriteria: ["shall provide 99.9% uptime", "must use ISO 27001 controls"],
  evaluationCriteria: ["price competitiveness", "technical approach"],
  deadlines: [{ label: "Submission", date: "2027-01-15T00:00:00Z", type: "submission" }],
  estimatedEffortHours: 400,
  confidence: 0.8,
  citations: [],
};

describe("compliance_and_bid_matrix_builder", () => {
  it("happy path scores and recommends", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await complianceBidMatrixHandler(
      { deconstruction, noGoCriteria: [], capabilityProfile: { iso27001: true, uptime: 99.9 } },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(typeof preview.data?.confirmationToken).toBe("string");
    expect(preview.data?.preview.criteriaCount).toBeGreaterThan(0);
    expect(preview.data?.preview.estimatedScore).toBeGreaterThanOrEqual(0);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await complianceBidMatrixHandler(
      { deconstruction, noGoCriteria: [], capabilityProfile: { iso27001: true, uptime: 99.9 } },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.matrix.length).toBeGreaterThan(0);
    expect(["GO", "NO-GO", "CONDITIONAL"]).toContain(result.data?.result.goNoGoRecommendation);
    expect(result.data?.result.score).toBeGreaterThanOrEqual(0);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await complianceBidMatrixHandler(
      { deconstruction, noGoCriteria: [], capabilityProfile: {} },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await complianceBidMatrixHandler(
      { deconstruction, noGoCriteria: [], capabilityProfile: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      complianceBidMatrixHandler(
        { deconstruction, noGoCriteria: [], capabilityProfile: {} },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await complianceBidMatrixHandler(
      { deconstruction: {}, noGoCriteria: [], capabilityProfile: {} },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
