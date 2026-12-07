// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — scope_creep_and_churn_guard tests
//
import { describe, it, expect } from "vitest";
import { scopeCreepAndChurnGuardHandler } from "../src/scope-creep-and-churn-guard";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  initialCommitmentPoints: 40,
  additions: [
    { id: "33333333-3333-3333-3333-333333333333", title: "Extra feature", sizePoints: 5, addedAt: new Date().toISOString() },
  ],
  removals: [
    { id: "44444444-4444-4444-4444-444444444444", title: "Dropped task", sizePoints: 3, removedAt: new Date().toISOString() },
  ],
  reEstimates: [
    { id: "55555555-5555-5555-5555-555555555555", title: "Re-estimated", oldPoints: 5, newPoints: 8, reEstimatedAt: new Date().toISOString() },
  ],
};

describe("scope_creep_and_churn_guard", () => {
  it("calculates scope creep and churn percentages", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await scopeCreepAndChurnGuardHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await scopeCreepAndChurnGuardHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.additionsPoints).toBe(5);
    expect(out.removalsPoints).toBe(3);
    expect(out.reEstimateDelta).toBe(3);
    expect(out.netPointChange).toBe(5);
    expect(out.scopeCreepPct).toBe(13); // Math.round(5/40*100) = Math.round(12.5) = 13
    expect(out.churnPct).toBe(20); // Math.round((5+3)/40*100) = 20
    expect(out.withinBaseline).toBe(false);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await scopeCreepAndChurnGuardHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await scopeCreepAndChurnGuardHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      scopeCreepAndChurnGuardHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await scopeCreepAndChurnGuardHandler(
      { ...input, initialCommitmentPoints: -1 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
