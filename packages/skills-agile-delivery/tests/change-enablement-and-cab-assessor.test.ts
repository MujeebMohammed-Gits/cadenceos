// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — change_enablement_and_cab_assessor tests
//
import { describe, it, expect } from "vitest";
import { changeEnablementAndCabAssessorHandler } from "../src/change-enablement-and-cab-assessor";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  changeType: "normal",
  affectedServices: ["payment-service", "auth-service"],
  blastRadius: "regional",
  backoutPlanExists: true,
  cabApproval: [
    { approverId: "33333333-3333-3333-3333-333333333333", name: "Approver 1", role: "manager", approved: true },
    { approverId: "44444444-4444-4444-4444-444444444444", name: "Approver 2", role: "lead", approved: false },
  ],
  changeWindow: "Saturday 02:00-04:00 UTC",
};

describe("change_enablement_and_cab_assessor", () => {
  it("assesses ITIL 4 change and CAB readiness", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await changeEnablementAndCabAssessorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await changeEnablementAndCabAssessorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.changeCategory).toBe("Normal change — requires CAB assessment");
    expect(out.blastRadiusAssessment).toContain("multiple");
    expect(out.backoutPlanValid).toBe(true);
    expect(out.recommendedApprovers.length).toBe(1);
    expect(["LOW", "MEDIUM", "HIGH"]).toContain(out.riskLevel);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await changeEnablementAndCabAssessorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await changeEnablementAndCabAssessorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      changeEnablementAndCabAssessorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await changeEnablementAndCabAssessorHandler(
      { ...input, changeType: "invalid" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
