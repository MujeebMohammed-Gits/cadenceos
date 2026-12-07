// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — executive_steering_report_generator tests
//
import { describe, it, expect } from "vitest";
import { executiveSteeringReportGeneratorHandler } from "../src/executive-steering-report-generator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  reportType: "weekly",
  periodStart: new Date("2026-01-05T00:00:00Z").toISOString(),
  periodEnd: new Date("2026-01-11T23:59:59Z").toISOString(),
  squadName: "Squad Alpha",
  milestones: [
    { id: "11111111-1111-1111-1111-111111111111", name: "M1", targetDate: new Date("2026-01-10T00:00:00Z").toISOString(), completed: true },
    { id: "22222222-2222-2222-2222-222222222222", name: "M2", targetDate: new Date("2026-01-17T00:00:00Z").toISOString(), completed: false },
  ],
  raids: [
    { id: "33333333-3333-3333-3333-333333333333", type: "risk", title: "Key person dependency", impact: 5, probability: 4, status: "open" },
    { id: "44444444-4444-4444-4444-444444444444", type: "issue", title: "Env instability", impact: 3, probability: 3, status: "open" },
  ],
  budget: { total: 100000, spent: 40000, bac: 100000, ev: 45000, pv: 50000, ac: 40000 },
  decisionsNeeded: [
    { id: "55555555-5555-5555-5555-555555555555", title: "Approve scope change", description: "Approve M2 scope adjustment", dueDate: new Date("2026-01-12T00:00:00Z").toISOString() },
  ],
  workspaceId: "00000000-0000-0000-0000-000000000000",
};

describe("executive_steering_report_generator", () => {
  it("generates steering report with RAG status and EVM health", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await executiveSteeringReportGeneratorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await executiveSteeringReportGeneratorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.reportId).toBeDefined();
    expect(out.reportType).toBe("weekly");
    expect(["RED", "AMBER", "GREEN"]).toContain(out.ragStatus);
    expect(typeof out.ragRationale).toBe("string");
    expect(out.ragRationale.length).toBeGreaterThan(0);
    expect(out.highlightReport.projectStatus).toBeDefined();
    expect(Array.isArray(out.milestoneBurnup)).toBe(true);
    expect(out.milestoneBurnup.length).toBe(2);
    expect(["ON_TRACK", "AT_RISK", "OFF_TRACK"]).toContain(out.evmHealth.status);
    expect(Array.isArray(out.topRaids)).toBe(true);
    expect(Array.isArray(out.decisionsNeeded)).toBe(true);
    expect(Array.isArray(out.nextSteps)).toBe(true);
    expect(out.nextSteps.length).toBeGreaterThan(0);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await executiveSteeringReportGeneratorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await executiveSteeringReportGeneratorHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      executiveSteeringReportGeneratorHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await executiveSteeringReportGeneratorHandler(
      { ...input, reportType: "bad" as any },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
