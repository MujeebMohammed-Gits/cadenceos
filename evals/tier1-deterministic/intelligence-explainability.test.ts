// Tier 1 — Intelligence explainability evals.
//
// Validates the Quantitative ML & Mental Models engine's deterministic,
// backwards-compatible `intelligence` envelope across modules.

import { describe, it, expect } from "vitest";
import { buildIntelligenceEnvelope } from "../../packages/core/src/intelligence/explainability.js";
import { cynefinClassifier } from "../../packages/core/src/intelligence/mental-models.js";
import { fmeaRpn } from "../../packages/core/src/intelligence/mental-models.js";

describe("intelligence explainability evals", () => {
  it("envelope is deterministic for identical inputs", () => {
    const a = buildIntelligenceEnvelope({ confidenceScore: 0.8, modelsApplied: ["Cynefin"] });
    const b = buildIntelligenceEnvelope({ confidenceScore: 0.8, modelsApplied: ["Cynefin"] });
    expect(a).toEqual(b);
  });

  it("envelope returns a fresh object each call (no shared mutation)", () => {
    const a = buildIntelligenceEnvelope({ confidenceScore: 0.5 });
    const b = buildIntelligenceEnvelope({ confidenceScore: 0.9 });
    expect(a).not.toBe(b);
    expect(a.confidenceScore).toBe(0.5);
    expect(b.confidenceScore).toBe(0.9);
  });

  it("Cynefin classifier returns a valid domain", () => {
    const domain = cynefinClassifier(0.5, 0.5, 0.5);
    expect(["Clear", "Complicated", "Complex", "Chaotic"]).toContain(domain);
  });

  it("Cynefin classifies Clear for high agreement/certainty", () => {
    expect(cynefinClassifier(0.9, 0.9, 0.1)).toBe("Clear");
  });

  it("Cynefin classifies Chaotic for low agreement/certainty/high complexity", () => {
    expect(cynefinClassifier(0.2, 0.1, 0.9)).toBe("Chaotic");
  });

  it("FMEA RPN = severity × occurrence × detection", () => {
    const items = [{ severity: 5, occurrence: 4, detection: 3 }];
    const result = fmeaRpn(items);
    expect(result.rpn[0]).toBe(60);
  });

  it("FMEA ranks by RPN descending", () => {
    const items = [
      { severity: 3, occurrence: 2, detection: 1 }, // RPN 6
      { severity: 5, occurrence: 5, detection: 5 }, // RPN 125
    ];
    const result = fmeaRpn(items);
    expect(result.ranked[0]).toBe(1);
    expect(result.ranked[1]).toBe(0);
  });

  it("confidenceScore clamps within [0, 1]", () => {
    const low = buildIntelligenceEnvelope({ confidenceScore: -0.5 } as { confidenceScore: number });
    const high = buildIntelligenceEnvelope({ confidenceScore: 1.5 } as { confidenceScore: number });
    expect(low.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(low.confidenceScore).toBeLessThanOrEqual(1);
    expect(high.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(high.confidenceScore).toBeLessThanOrEqual(1);
  });

  it("envelope has all required fields", () => {
    const env = buildIntelligenceEnvelope({
      modelsApplied: ["Kalman", "Cynefin"],
      mentalModels: ["Cynefin Domain Classifier"],
      confidenceScore: 0.75,
      anomalyAlerts: ["spike detected"],
      calibratedRecommendation: "escalate",
    });
    expect(Array.isArray(env.modelsApplied)).toBe(true);
    expect(Array.isArray(env.mentalModels)).toBe(true);
    expect(Array.isArray(env.featureAttributions)).toBe(true);
    expect(Array.isArray(env.anomalyAlerts)).toBe(true);
    expect(typeof env.confidenceScore).toBe("number");
    expect(typeof env.calibratedRecommendation).toBe("string");
  });
});
