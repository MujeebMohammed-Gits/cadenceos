// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — dora_and_devops_metrics_aggregator tests
//
import { describe, it, expect } from "vitest";
import { doraAndDevopsMetricsAggregatorHandler } from "../src/dora-and-devops-metrics-aggregator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  deployments: [
    { id: "11111111-1111-1111-1111-111111111111", environment: "prod", deployedAt: new Date("2026-01-05T00:00:00Z").toISOString(), success: true, changeFailure: false },
    { id: "22222222-2222-2222-2222-222222222222", environment: "prod", deployedAt: new Date("2026-01-06T00:00:00Z").toISOString(), success: true, changeFailure: false },
    { id: "33333333-3333-3333-3333-333333333333", environment: "prod", deployedAt: new Date("2026-01-07T00:00:00Z").toISOString(), success: true, changeFailure: false },
  ],
  leadTimes: [
    { id: "44444444-4444-4444-4444-444444444444", minutes: 60 },
    { id: "55555555-5555-5555-5555-555555555555", minutes: 120 },
    { id: "66666666-6666-6666-6666-666666666666", minutes: 180 },
  ],
  mttrMinutes: 30,
  deploymentFrequencyPerWeek: 7,
};

describe("dora_and_devops_metrics_aggregator", () => {
  it("computes DORA metrics and classifies performance tier", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await doraAndDevopsMetricsAggregatorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await doraAndDevopsMetricsAggregatorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.deploymentFrequencyPerWeek).toBe(7);
    expect(out.changeFailureRatePct).toBe(0);
    expect(out.mttrMinutes).toBe(30);
    expect(out.leadTimeForChanges.mean).toBe(2);
    expect(["ELITE", "HIGH", "MEDIUM", "LOW"]).toContain(out.doraTier);
    expect(Array.isArray(out.recommendations)).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await doraAndDevopsMetricsAggregatorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await doraAndDevopsMetricsAggregatorHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      doraAndDevopsMetricsAggregatorHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await doraAndDevopsMetricsAggregatorHandler(
      { ...input, mttrMinutes: -1 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
