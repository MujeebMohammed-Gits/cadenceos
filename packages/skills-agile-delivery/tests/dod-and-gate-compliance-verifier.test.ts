// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — dod_and_gate_compliance_verifier tests
//
import { describe, it, expect } from "vitest";
import { dodAndGateComplianceVerifierHandler } from "../src/dod-and-gate-compliance-verifier";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  workItem: { id: "11111111-1111-1111-1111-111111111111", title: "Login feature", type: "feature" },
  automatedTestsPassed: true,
  testCoveragePct: 85,
  peerReviewApproved: true,
  sastScanPassed: true,
  dastScanPassed: true,
  complianceEvidence: [{ framework: "SOC2", evidenceId: "ev-1", valid: true }],
  documentationComplete: true,
};

describe("dod_and_gate_compliance_verifier", () => {
  it("verifies Definition of Done and gate compliance", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await dodAndGateComplianceVerifierHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await dodAndGateComplianceVerifierHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.dodPassed).toBe(true);
    expect(out.complianceScore).toBe(100);
    expect(out.missingEvidence.length).toBe(0);
    expect(out.gateResults.length).toBe(6);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("fails DoD when coverage is low", async () => {
    const result = await dodAndGateComplianceVerifierHandler(
      { ...input, testCoveragePct: 50 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(true);
    const out = result.data!.preview;
    expect(out.dodPassed).toBe(false);
    expect(out.complianceScore).toBeLessThan(100);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await dodAndGateComplianceVerifierHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await dodAndGateComplianceVerifierHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      dodAndGateComplianceVerifierHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await dodAndGateComplianceVerifierHandler(
      { ...input, testCoveragePct: 101 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
