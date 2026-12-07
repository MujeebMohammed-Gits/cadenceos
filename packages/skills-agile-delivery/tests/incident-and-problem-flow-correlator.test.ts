// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — incident_and_problem_flow_correlator tests
//
import { describe, it, expect } from "vitest";
import { incidentAndProblemFlowCorrelatorHandler } from "../src/incident-and-problem-flow-correlator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  incidents: [
    { id: "11111111-1111-1111-1111-111111111111", title: "Payment timeout", severity: "P1", resolvedAt: new Date().toISOString(), createdAt: new Date(Date.now() - 300 * 60 * 1000).toISOString() },
    { id: "22222222-2222-2222-2222-222222222222", title: "Payment timeout", severity: "P2", resolvedAt: new Date().toISOString(), createdAt: new Date(Date.now() - 200 * 60 * 1000).toISOString() },
  ],
  problems: [
    { id: "33333333-3333-3333-3333-333333333333", title: "Payment gateway root cause", rootCause: "payment timeout", status: "open" },
    { id: "44444444-4444-4444-4444-444444444444", title: "Payment latency issue", rootCause: "payment timeout", status: "open" },
  ],
  techDebtItems: [
    { id: "44444444-4444-4444-4444-444444444444", title: "Legacy payment client", severity: "high", linkedProblemId: "33333333-3333-3333-3333-333333333333" },
  ],
  mttrMinutes: 300,
  cfrPct: 20,
};

describe("incident_and_problem_flow_correlator", () => {
  it("correlates incidents to problems and tech debt", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await incidentAndProblemFlowCorrelatorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await incidentAndProblemFlowCorrelatorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.correlations.length).toBe(2);
    expect(out.correlations[0].linkedProblemId).toBe("33333333-3333-3333-3333-333333333333");
    expect(out.correlations[0].linkedTechDebtId).toBe("44444444-4444-4444-4444-444444444444");
    expect(out.rootCauseTrends.length).toBe(1);
    expect(out.rootCauseTrends[0]).toContain("payment timeout");
    expect(out.doraImpact.mttrMinutes).toBe(300);
    expect(out.doraImpact.cfrPct).toBe(20);
    expect(out.recommendedActions.length).toBeGreaterThan(0);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await incidentAndProblemFlowCorrelatorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await incidentAndProblemFlowCorrelatorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      incidentAndProblemFlowCorrelatorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await incidentAndProblemFlowCorrelatorHandler(
      { ...input, cfrPct: 101 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
