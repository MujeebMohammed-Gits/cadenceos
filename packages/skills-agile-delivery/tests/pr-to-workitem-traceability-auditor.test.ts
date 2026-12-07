// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — pr_to_workitem_traceability_auditor tests
//
import { describe, it, expect } from "vitest";
import { prToWorkitemTraceabilityAuditorHandler } from "../src/pr-to-workitem-traceability-auditor";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  prs: [
    { id: "11111111-1111-1111-1111-111111111111", number: 1, title: "Feature PR", author: "33333333-3333-3333-3333-333333333333", linkedWorkItemId: "44444444-4444-4444-4444-444444444444", linkedEpicId: "55555555-5555-5555-5555-555555555555", linkedSowId: undefined },
    { id: "22222222-2222-2222-2222-222222222222", number: 2, title: "Untracked PR", author: "66666666-6666-6666-6666-666666666666", linkedWorkItemId: undefined, linkedEpicId: undefined, linkedSowId: undefined },
  ],
  workItems: [{ id: "44444444-4444-4444-4444-444444444444", title: "Work item 1", status: "Done" }],
  epics: [{ id: "55555555-5555-5555-5555-555555555555", name: "Epic 1", approved: true }],
  sows: [{ id: "77777777-7777-7777-7777-777777777777", title: "SOW 1", approved: true }],
};

describe("pr_to_workitem_traceability_auditor", () => {
  it("audits PR-to-workitem traceability", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await prToWorkitemTraceabilityAuditorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await prToWorkitemTraceabilityAuditorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.traceabilityResults.length).toBe(2);
    expect(out.traceabilityResults[0].traceable).toBe(true);
    expect(out.traceabilityResults[1].traceable).toBe(false);
    expect(out.unlinkedPrs.length).toBe(1);
    expect(out.unlinkedPrs[0].prNumber).toBe(2);
    expect(out.traceabilityPct).toBe(50);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await prToWorkitemTraceabilityAuditorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await prToWorkitemTraceabilityAuditorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      prToWorkitemTraceabilityAuditorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await prToWorkitemTraceabilityAuditorHandler(
      { ...input, prs: [{ id: "x", number: 0, title: "", author: "y", linkedWorkItemId: undefined, linkedEpicId: undefined, linkedSowId: undefined }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
