import { describe, it, expect } from "vitest";
import { pagerank, tarjanSCC, betweennessCentrality, criticalChainBuffer } from "../../src/intelligence/graph-topology.js";

describe("pagerank", () => {
  it("distributes rank across a simple link graph deterministically", () => {
    const nodes = ["A", "B", "C"];
    const edges = [{ from: "A", "to": "B" }, { from: "B", "to": "C" }, { from: "C", "to": "A" }];
    const r1 = pagerank(nodes, edges, 0.85, 100);
    const r2 = pagerank(nodes, edges, 0.85, 100);
    expect(r1).toEqual(r2);
    expect(Object.values(r1).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
  });

  it("gives higher rank to nodes with more inbound links", () => {
    const nodes = ["A", "B", "C"];
    const edges = [{ from: "A", "to": "C" }, { from: "B", "to": "C" }];
    const r = pagerank(nodes, edges, 0.85, 100);
    expect(r["C"]).toBeGreaterThan(r["A"]);
    expect(r["C"]).toBeGreaterThan(r["B"]);
  });
});

describe("tarjanSCC", () => {
  it("finds a single SCC in a cycle", () => {
    const nodes = ["A", "B", "C"];
    const edges = [{ from: "A", "to": "B" }, { from: "B", "to": "C" }, { from: "C", "to": "A" }];
    const sccs = tarjanSCC(nodes, edges);
    const cycleScc = sccs.find((s) => s.length === 3);
    expect(cycleScc).toBeDefined();
  });

  it("returns singleton SCCs for a DAG", () => {
    const nodes = ["A", "B"];
    const edges = [{ from: "A", "to": "B" }];
    const sccs = tarjanSCC(nodes, edges);
    expect(sccs.every((s) => s.length === 1)).toBe(true);
  });

  it("handles empty graph", () => {
    const sccs = tarjanSCC([], []);
    expect(sccs).toEqual([]);
  });
});

describe("betweennessCentrality", () => {
  it("returns zero betweenness for isolated nodes", () => {
    const nodes = ["A", "B"];
    const edges: { from: string; to: string }[] = [];
    const bc = betweennessCentrality(nodes, edges);
    expect(bc["A"]).toBe(0);
    expect(bc["B"]).toBe(0);
  });

  it("gives high betweenness to bridge nodes", () => {
    const nodes = ["A", "B", "C"];
    const edges = [{ from: "A", "to": "B" }, { from: "B", "to": "C" }];
    const bc = betweennessCentrality(nodes, edges);
    expect(bc["B"]).toBeGreaterThan(bc["A"]);
    expect(bc["B"]).toBeGreaterThan(bc["C"]);
  });
});

describe("criticalChainBuffer", () => {
  it("computes critical path and buffer", () => {
    const tasks = [
      { id: "T1", duration: 5, dependencies: [] },
      { id: "T2", duration: 3, dependencies: ["T1"] },
      { id: "T3", duration: 2, dependencies: ["T1"] },
    ];
    const result = criticalChainBuffer(tasks, 20);
    expect(result.criticalPath).toContain("T1");
    expect(result.bufferDays).toBeGreaterThan(0);
  });

  it("handles empty task list", () => {
    const result = criticalChainBuffer([], 20);
    expect(result.criticalPath).toEqual([]);
    expect(result.bufferDays).toBe(0);
  });

  it("handles single task", () => {
    const tasks = [{ id: "T1", duration: 10, dependencies: [] }];
    const result = criticalChainBuffer(tasks, 20);
    expect(result.criticalPath).toEqual(["T1"]);
    expect(result.bufferDays).toBe(2);
  });
});
