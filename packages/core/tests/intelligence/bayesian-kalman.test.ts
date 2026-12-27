import { describe, it, expect } from "vitest";
import { kalmanPredict, kalmanUpdate, bayesianNormalNormalUpdate, latinHypercubeMonteCarlo } from "../../src/intelligence/bayesian-kalman.js";

describe("kalmanPredict", () => {
  it("increases variance and keeps mean on predict step", () => {
    const result = kalmanPredict({ mean: 10, variance: 2 }, 1);
    expect(result.mean).toBe(10);
    expect(result.variance).toBe(3);
  });
});

describe("kalmanUpdate", () => {
  it("moves mean toward observation and reduces variance", () => {
    const result = kalmanUpdate({ mean: 10, variance: 4 }, 12, 4);
    expect(result.mean).toBe(11);
    expect(result.variance).toBeLessThan(4);
    expect(result.variance).toBeGreaterThan(0);
  });
});

describe("bayesianNormalNormalUpdate", () => {
  it("blends prior with observations toward sample mean", () => {
    const result = bayesianNormalNormalUpdate(0, 100, [10, 10, 10], 1);
    expect(result.posteriorMean).toBeGreaterThan(0);
    expect(result.posteriorMean).toBeLessThan(10);
    expect(result.posteriorVariance).toBeLessThan(100);
  });
});

describe("latinHypercubeMonteCarlo", () => {
  it("is deterministic: same seed ⇒ same output", () => {
    const durations = [5, 8, 3];
    const corr = [[1, 0.5, 0], [0.5, 1, 0.3], [0, 0.3, 1]];
    const a = latinHypercubeMonteCarlo(durations, corr, 42, 1000);
    const b = latinHypercubeMonteCarlo(durations, corr, 42, 1000);
    expect(a).toEqual(b);
  });

  it("returns sensible percentile bounds", () => {
    const durations = [5, 8, 3];
    const corr = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const result = latinHypercubeMonteCarlo(durations, corr, 7, 5000);
    expect(result.p10).toBeLessThanOrEqual(result.p50);
    expect(result.p50).toBeLessThanOrEqual(result.p85);
    expect(result.p85).toBeLessThanOrEqual(result.p95);
    expect(result.trials).toBe(5000);
    expect(result.seed).toBe(7);
  });

  it("handles empty durations gracefully", () => {
    const result = latinHypercubeMonteCarlo([], [[]], 1, 100);
    expect(result.samples).toEqual([]);
    expect(result.mean).toBe(0);
  });

  it("falls back gracefully on non-positive-definite correlation matrix", () => {
    const durations = [5, 8];
    const badCorr = [[1, 2], [2, 1]]; // not positive definite
    expect(() => latinHypercubeMonteCarlo(durations, badCorr, 1, 100)).not.toThrow();
  });
});
