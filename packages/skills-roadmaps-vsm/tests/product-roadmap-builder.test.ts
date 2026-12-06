// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — product_roadmap_builder tests
//
// Covers outcome-based Now/Next/Later allocation by value-per-effort,
// objective-to-horizon mapping, and HITL safety.
import { describe, it, expect } from "vitest";
import { productRoadmapBuilderHandler } from "../src/product-roadmap-builder";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const objectives = [
  { id: "11111111-1111-1111-1111-111111111111", outcome: "Improve conversion", successMetric: "Conversion +10%" },
  { id: "22222222-2222-2222-2222-222222222222", outcome: "Reduce churn", successMetric: "Churn -5%" },
];
const initiatives = [
  { id: "33333333-3333-3333-3333-333333333333", objectiveId: "11111111-1111-1111-1111-111111111111", effort: 4, value: 20 }, // score 5
  { id: "44444444-4444-4444-4444-444444444444", objectiveId: "11111111-1111-1111-1111-111111111111", effort: 8, value: 12 }, // score 1.5
  { id: "55555555-5555-5555-5555-555555555555", objectiveId: "22222222-2222-2222-2222-222222222222", effort: 2, value: 6 }, // score 3
];

describe("product_roadmap_builder", () => {
  it("allocates initiatives to Now/Next/Later by ROI and maps outcomes", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await productRoadmapBuilderHandler(
      { objectives, initiatives, timeframe: "quarterly" },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);

    const counts = result.data!.preview.horizonCounts;
    expect(counts.Now).toBe(1);
    expect(counts.Next).toBe(1);
    expect(counts.Later).toBe(1);

    const confirmed = await productRoadmapBuilderHandler(
      { objectives, initiatives, timeframe: "quarterly" },
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const roadmap = confirmed.data!.result.roadmap;
    const now = roadmap.find((h) => h.horizon === "Now")!;
    const later = roadmap.find((h) => h.horizon === "Later")!;

    // Highest-ROI initiative lands in Now; lowest-ROI lands in Later.
    expect(now.items.map((i) => i.initiativeId)).toContain("33333333-3333-3333-3333-333333333333");
    expect(later.items.map((i) => i.initiativeId)).toContain("44444444-4444-4444-4444-444444444444");

    // Outcomes pulled from linked objectives.
    expect(now.items.find((i) => i.initiativeId === "33333333-3333-3333-3333-333333333333")?.outcome).toBe("Improve conversion");

    // Each horizon carries the objectives' success metrics.
    roadmap.forEach((h) => {
      expect(h.metrics).toEqual(["Conversion +10%", "Churn -5%"]);
    });

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await productRoadmapBuilderHandler(
      { objectives, initiatives, timeframe: "quarterly" },
      { dryRun: true },
      deps,
    );
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await productRoadmapBuilderHandler(
      { objectives, initiatives, timeframe: "quarterly" },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      productRoadmapBuilderHandler(
        { objectives, initiatives, timeframe: "quarterly" },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await productRoadmapBuilderHandler(
      { objectives, initiatives: [{ id: "i1", effort: -1, value: 1 }], timeframe: "quarterly" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
