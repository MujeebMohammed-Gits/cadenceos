import { describe, it, expect } from "vitest";
import { isolationForest, modifiedMADZScore, cusum, ewma } from "../../src/intelligence/anomaly-drift.js";

describe("isolationForest", () => {
  it("is deterministic: same seed ⇒ same scores", () => {
    const points = [[1, 2], [2, 1], [100, 100], [101, 99]];
    const a = isolationForest(points, 42);
    const b = isolationForest(points, 42);
    expect(a).toEqual(b);
  });

  it("flags the outlier as more anomalous", () => {
    const points = [[1, 2], [1.1, 1.9], [0.9, 2.1], [100, 100]];
    const scores = isolationForest(points, 7);
    expect(scores[3]).toBeGreaterThan(scores[0]);
    expect(scores[3]).toBeGreaterThan(scores[1]);
    expect(scores[3]).toBeGreaterThan(scores[2]);
  });

  it("handles empty input", () => {
    const scores = isolationForest([], 1);
    expect(scores).toEqual([]);
  });
});

describe("modifiedMADZScore", () => {
  it("returns zeros for constant input", () => {
    const scores = modifiedMADZScore([5, 5, 5, 5]);
    expect(scores.every((s) => s === 0)).toBe(true);
  });

  it("flags the outlier with high score", () => {
    const scores = modifiedMADZScore([1, 1, 1, 100]);
    expect(scores[3]).toBeGreaterThan(scores[0]);
  });
});

describe("cusum", () => {
  it("triggers alarm on sustained upward drift", () => {
    const values = Array(30).fill(10).concat(Array(30).fill(15));
    const result = cusum(values, 10, 5, "up");
    expect(result.alarm).toBe(true);
  });

  it("no alarm on stable series", () => {
    const values = Array(50).fill(10);
    const result = cusum(values, 10, 5, "up");
    expect(result.alarm).toBe(false);
  });
});

describe("ewma", () => {
  it("triggers alarm on sustained shift", () => {
    const values = Array(30).fill(100).concat(Array(30).fill(150));
    const result = ewma(values, 0.2, 100, 3);
    expect(result.alarm).toBe(true);
  });

  it("no alarm on stable series", () => {
    const values = Array(50).fill(100);
    const result = ewma(values, 0.2, 100, 3);
    expect(result.alarm).toBe(false);
  });
});
