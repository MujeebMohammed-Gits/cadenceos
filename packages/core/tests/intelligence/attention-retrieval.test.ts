import { describe, it, expect } from "vitest";
import { attentionWeighting, ebbinghausDecay, mmrDiversify } from "../../src/intelligence/attention-retrieval.js";

describe("attentionWeighting", () => {
  it("produces weights that sum to 1", () => {
    const query = [1, 0, 0];
    const items = [{ embedding: [1, 0, 0] }, { embedding: [0, 1, 0] }, { embedding: [0, 0, 1] }];
    const weights = attentionWeighting(query, items);
    const sum = weights.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
    expect(weights.every((w) => w >= 0 && w <= 1)).toBe(true);
  });

  it("is deterministic", () => {
    const query = [1, 0];
    const items = [{ embedding: [1, 0] }, { embedding: [0, 1] }];
    expect(attentionWeighting(query, items)).toEqual(attentionWeighting(query, items));
  });

  it("gives highest weight to most similar item", () => {
    const query = [1, 0];
    const items = [{ embedding: [1, 0] }, { embedding: [0, 1] }];
    const weights = attentionWeighting(query, items);
    expect(weights[0]).toBeGreaterThan(weights[1]);
  });
});

describe("ebbinghausDecay", () => {
  it("decays score as days increase", () => {
    const d1 = ebbinghausDecay(100, 0);
    const d7 = ebbinghausDecay(100, 7);
    const d30 = ebbinghausDecay(100, 30);
    expect(d1).toBeGreaterThan(d7);
    expect(d7).toBeGreaterThan(d30);
  });

  it("returns original score at 0 days", () => {
    expect(ebbinghausDecay(100, 0)).toBe(100);
  });
});

describe("mmrDiversify", () => {
  it("returns exactly topK IDs", () => {
    const query = [1, 0];
    const items = [
      { id: "a", embedding: [1, 0] },
      { id: "b", embedding: [0.9, 0.1] },
      { id: "c", embedding: [0, 1] },
      { id: "d", embedding: [0, 0.9] },
    ];
    const selected = mmrDiversify(query, items, 0.7, 2);
    expect(selected.length).toBe(2);
    expect(selected.every((id) => ["a", "b", "c", "d"].includes(id))).toBe(true);
  });

  it("is deterministic", () => {
    const query = [1, 0];
    const items = [{ id: "a", embedding: [1, 0] }, { id: "b", embedding: [0, 1] }];
    expect(mmrDiversify(query, items, 0.5, 2)).toEqual(mmrDiversify(query, items, 0.5, 2));
  });
});
