import { describe, it, expect } from "vitest";
import { cynefinClassifier, topsis, fmeaRpn, secondOrderConsequence } from "../../src/intelligence/mental-models.js";

describe("cynefinClassifier", () => {
  it("classifies high agreement/certainty as Clear", () => {
    expect(cynefinClassifier(0.9, 0.9, 0.1)).toBe("Clear");
  });

  it("classifies low certainty/high complexity as Chaotic", () => {
    expect(cynefinClassifier(0.2, 0.1, 0.9)).toBe("Chaotic");
  });

  it("is deterministic", () => {
    expect(cynefinClassifier(0.5, 0.5, 0.5)).toBe(cynefinClassifier(0.5, 0.5, 0.5));
  });

  it("returns a valid domain", () => {
    const domain = cynefinClassifier(0.3, 0.6, 0.4);
    expect(["Clear", "Complicated", "Complex", "Chaotic"]).toContain(domain);
  });
});

describe("topsis", () => {
  it("ranks alternatives by weighted distance to ideal", () => {
    const alternatives = [[10, 2], [8, 4], [6, 6]];
    const weights = [0.5, 0.5];
    const benefit = [true, false];
    const result = topsis(alternatives, weights, benefit);
    expect(result.scores).toHaveLength(3);
    expect(result.ranking).toHaveLength(3);
    expect(result.scores.every((s) => s >= 0 && s <= 1)).toBe(true);
  });

  it("is deterministic", () => {
    const alternatives = [[10, 2], [8, 4]];
    const weights = [0.5, 0.5];
    const benefit = [true, false];
    expect(topsis(alternatives, weights, benefit)).toEqual(topsis(alternatives, weights, benefit));
  });
});

describe("fmeaRpn", () => {
  it("computes RPN as severity × occurrence × detection", () => {
    const items = [{ severity: 5, occurrence: 4, detection: 3 }];
    const result = fmeaRpn(items);
    expect(result.rpn[0]).toBe(60);
  });

  it("ranks by RPN descending", () => {
    const items = [
      { severity: 3, occurrence: 2, detection: 1 }, // RPN 6
      { severity: 5, occurrence: 5, detection: 5 }, // RPN 125
    ];
    const result = fmeaRpn(items);
    expect(result.ranked[0]).toBe(1);
    expect(result.ranked[1]).toBe(0);
  });
});

describe("secondOrderConsequence", () => {
  it("computes score as product of inputs", () => {
    const result = secondOrderConsequence(4, 5, 0.8);
    expect(result.score).toBe(16);
    expect(typeof result.recommendation).toBe("string");
    expect(result.recommendation.length).toBeGreaterThan(0);
  });

  it("is deterministic", () => {
    expect(secondOrderConsequence(3, 4, 0.5)).toEqual(secondOrderConsequence(3, 4, 0.5));
  });
});
