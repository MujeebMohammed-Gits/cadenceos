// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — bottleneck_and_waste_analyzer tests
//
// Covers Little's Law (WIP = Throughput × Cycle Time), constraint detection,
// waste classification, recommended WIP limits, and HITL safety.
import { describe, it, expect } from "vitest";
import { bottleneckAndWasteAnalyzerHandler } from "../src/bottleneck-and-waste-analyzer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const queueLengths = { S1: 5, S2: 0, S3: 2 };
const cycleTimes = { S1: 4, S2: 2, S3: 6 };

describe("bottleneck_and_waste_analyzer", () => {
  it("validates Little's Law and identifies the constraint", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await bottleneckAndWasteAnalyzerHandler(
      { queueLengths, cycleTimes, wip: 10 },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);

    const confirmed = await bottleneckAndWasteAnalyzerHandler(
      { queueLengths, cycleTimes, wip: 10 },
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const ll = confirmed.data!.result.littleLawValidation;
    // avg cycle time = (4+2+6)/3 = 4 ; throughput = WIP / avgCT = 10/4 = 2.5
    expect(ll.w).toBe(4);
    expect(ll.lambda).toBe(2.5);
    expect(ll.l).toBe(10);
    // L = lambda * w → 2.5 * 4 = 10 → consistent
    expect(ll.consistent).toBe(true);

    // Bottleneck = highest cycle time = S3 (6)
    expect(confirmed.data!.result.bottleneckStepId).toBe("S3");

    // Waste: queues present → WAITING; multiple steps → HANDOFF
    expect(confirmed.data!.result.wasteTypes).toContain("WAITING");
    expect(confirmed.data!.result.wasteTypes).toContain("HANDOFF");

    // Recommended WIP = round(cycleTime * throughput), floored at 1
    const wipLimits = confirmed.data!.result.recommendedWipLimits;
    expect(wipLimits["S1"]).toBe(Math.round(4 * 2.5));
    expect(wipLimits["S2"]).toBe(Math.round(2 * 2.5));
    expect(wipLimits["S3"]).toBe(Math.round(6 * 2.5));
    expect(Object.values(wipLimits).every((v) => v >= 1)).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("empty input yields null bottleneck and consistent trivial Little's Law", async () => {
    const result = await bottleneckAndWasteAnalyzerHandler(
      { queueLengths: {}, cycleTimes: {}, wip: 0 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(true);
    const out = result.data!.preview;
    expect(out.bottleneckStepId).toBeNull();
    expect(out.littleLawConsistent).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await bottleneckAndWasteAnalyzerHandler(
      { queueLengths, cycleTimes, wip: 10 },
      { dryRun: true },
      deps,
    );
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await bottleneckAndWasteAnalyzerHandler(
      { queueLengths, cycleTimes, wip: 10 },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      bottleneckAndWasteAnalyzerHandler(
        { queueLengths, cycleTimes, wip: 10 },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await bottleneckAndWasteAnalyzerHandler(
      { queueLengths: { S1: -1 }, cycleTimes: { S1: 4 }, wip: 10 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
