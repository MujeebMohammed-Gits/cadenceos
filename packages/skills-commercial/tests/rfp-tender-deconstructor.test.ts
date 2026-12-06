// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — rfp_tender_deconstructor tests
import { describe, it, expect } from "vitest";
import { rfpTenderDeconstructorHandler } from "../src/rfp-tender-deconstructor";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "123e4567-e89b-42d3-a456-426614174000";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

const rfpText = `
Section 1 — Scope
The Supplier shall deliver a cloud-native platform within 12 weeks.
The Supplier must provide weekly status reports.

Section 2 — Evaluation
Bids will be evaluated on price (40%), technical approach (40%) and experience (20%).
Evaluation criteria include capability evidence and past performance.

Deadlines: clarification request due 2026-12-10; submission due 2027-01-15; award 2027-02-01.
`;

describe("rfp_tender_deconstructor", () => {
  it("happy path extracts sections, criteria, deadlines, effort", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await rfpTenderDeconstructorHandler(
      { rfpText, docId: workspaceId },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(typeof preview.data?.confirmationToken).toBe("string");
    expect(typeof preview.data?.idempotencyKey).toBe("string");
    expect(preview.data?.preview.sections).toBeGreaterThan(0);
    expect(preview.data?.preview.mandatoryCriteria).toBeGreaterThan(0);
    expect(preview.data?.preview.evaluationCriteria).toBeGreaterThan(0);
    expect(preview.data?.preview.deadlines).toBeGreaterThan(0);
    expect(preview.data?.preview.estimatedEffortHours).toBeGreaterThan(0);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await rfpTenderDeconstructorHandler(
      { rfpText, docId: workspaceId },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.sections.length).toBeGreaterThan(0);
    expect(result.data?.result.mandatoryCriteria.length).toBeGreaterThan(0);
    expect(result.data?.result.deadlines.some((d) => d.type === "submission")).toBe(true);
    expect(result.data?.result.estimatedEffortHours).toBeGreaterThan(0);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay of confirmation token throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await rfpTenderDeconstructorHandler(
      { rfpText, docId: workspaceId },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await rfpTenderDeconstructorHandler(
      { rfpText, docId: workspaceId },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      rfpTenderDeconstructorHandler(
        { rfpText, docId: workspaceId },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await rfpTenderDeconstructorHandler(
      { rfpText: "" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
