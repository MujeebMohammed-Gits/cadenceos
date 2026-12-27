import { describe, it, expect } from "vitest";
import { buildIntelligenceEnvelope, type IntelligenceEnvelope } from "../../src/intelligence/explainability.js";

describe("buildIntelligenceEnvelope", () => {
  it("applies defaults for missing fields", () => {
    const result = buildIntelligenceEnvelope({});
    expect(result.modelsApplied).toEqual([]);
    expect(result.mentalModels).toEqual([]);
    expect(result.confidenceScore).toBe(0);
    expect(result.featureAttributions).toEqual([]);
    expect(result.anomalyAlerts).toEqual([]);
    expect(result.calibratedRecommendation).toBe("");
  });

  it("preserves provided values", () => {
    const result = buildIntelligenceEnvelope({
      modelsApplied: ["Cynefin"],
      mentalModels: ["Cynefin Domain Classifier"],
      confidenceScore: 0.92,
      featureAttributions: [{ factor: "volume", weight: 0.7, impact: "high" }],
      anomalyAlerts: ["spike detected"],
      calibratedRecommendation: "escalate",
    });
    expect(result.confidenceScore).toBe(0.92);
    expect(result.anomalyAlerts).toEqual(["spike detected"]);
    expect(result.calibratedRecommendation).toBe("escalate");
  });

  it("returns a new object each call (no shared mutation)", () => {
    const a = buildIntelligenceEnvelope({ confidenceScore: 0.5 });
    const b = buildIntelligenceEnvelope({ confidenceScore: 0.9 });
    expect(a.confidenceScore).toBe(0.5);
    expect(b.confidenceScore).toBe(0.9);
    expect(a).not.toBe(b);
  });

  it("clamps confidenceScore within [0,1]", () => {
    const result = buildIntelligenceEnvelope({
      confidenceScore: 1.5,
    } as unknown as { confidenceScore: number });
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(result.confidenceScore).toBeLessThanOrEqual(1);
  });
});
