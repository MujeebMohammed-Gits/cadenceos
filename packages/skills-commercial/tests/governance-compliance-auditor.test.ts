// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — governance_and_compliance_auditor tests
import { describe, it, expect } from "vitest";
import { governanceComplianceAuditorHandler } from "../src/governance-compliance-auditor";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("governance_and_compliance_auditor", () => {
  it("GDS 14-point returns PASS/FAIL/PARTIAL with score", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await governanceComplianceAuditorHandler(
      {
        artifacts: [
          { id: "123e4567-e89b-42d3-a456-426614174000", type: "policy", content: "We conduct ongoing user research and usability testing. Agile sprints deliver iteratively. Accessibility meets WCAG. Open code on GitHub. Open standards adopted. Testing covers the service. Consistent GOV.UK design. End-to-end service controlled. Assurance review performed. Retirement planned. Works on all devices. User needs understood." },
        ],
        framework: "gds_14_point",
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.controlCount).toBe(14);
    expect(preview.data?.preview.overallScore).toBeGreaterThanOrEqual(0);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await governanceComplianceAuditorHandler(
      {
        artifacts: [
          { id: "123e4567-e89b-42d3-a456-426614174000", type: "policy", content: "We conduct ongoing user research and usability testing. Agile sprints deliver iteratively. Accessibility meets WCAG. Open code on GitHub. Open standards adopted. Testing covers the service. Consistent GOV.UK design. End-to-end service controlled. Assurance review performed. Retirement planned. Works on all devices. User needs understood." },
        ],
        framework: "gds_14_point",
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.results.length).toBe(14);
    expect(result.data?.result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.data?.result.gateRecommendation).toMatch(/^(PASS|FAIL|CONDITIONAL_PASS)$/);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("empty content fails all controls", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await governanceComplianceAuditorHandler(
      { artifacts: [{ id: "00000000-0000-0000-0000-000000000002", type: "policy", content: "" }], framework: "iso_27001" },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await governanceComplianceAuditorHandler(
      { artifacts: [{ id: "00000000-0000-0000-0000-000000000002", type: "policy", content: "" }], framework: "iso_27001" },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.result.overallScore).toBe(0);
    expect(result.data?.result.gateRecommendation).toBe("FAIL");
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await governanceComplianceAuditorHandler(
      { artifacts: [{ id: "00000000-0000-0000-0000-000000000002", type: "policy", content: "x" }], framework: "soc2_type_ii" },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await governanceComplianceAuditorHandler(
      { artifacts: [{ id: "00000000-0000-0000-0000-000000000002", type: "policy", content: "x" }], framework: "soc2_type_ii" },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      governanceComplianceAuditorHandler(
        { artifacts: [{ id: "00000000-0000-0000-0000-000000000002", type: "policy", content: "x" }], framework: "soc2_type_ii" },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await governanceComplianceAuditorHandler(
      { artifacts: [], framework: "invalid-framework" as never },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
