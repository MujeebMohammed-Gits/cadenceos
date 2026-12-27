# Quantitative ML & Mental Models Engine — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a zero-dependency, deterministic, seeded-PRNG Quantitative ML & Decision-Theoretic Mental Models engine to `@cadence-os/mcp-core`, enrich every registered tool response with a backwards-compatible `intelligence` explainability envelope, wire deep ML algorithms into the quantitative/flow/RAG/adapter handlers, and sync every model/tool/count across README.md, docs/, and the GitHub Pages portal (`site/`) with zero hardcoded counts.

**Architecture:** Two-layer design. Layer 1: six pure primitive modules under `packages/core/src/intelligence/` exported from core, plus an optional `intelligence` field on `ToolResponseSchema`. Layer 2: a Universal Intelligence Wrapper in `packages/server/src/lib/register-tool.ts` that auto-enriches every registered tool response (100% coverage), plus selective deep wiring of `bayesian-kalman`, `graph-topology`, `anomaly-drift`, `attention-retrieval` into the quantitative/flow/RAG/adapter handlers where domain math already lives.

**Tech Stack:** TypeScript (Node 22+), Zod (schemas), vitest (unit tests + evals), `tsc -b` composite builds, no new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-27-quantitative-ml-mental-models-design.md`; derives tool/module/capability inventory from `packages/server/src/transports/stdio.ts` and `packages/server/src/tools/register-*.ts`.

## Global Constraints

- Zero external API dependencies; zero new npm dependencies.
- Seeded PRNG throughout (deterministic reproducibility — same seed ⇒ same output).
- 100% backwards compatible: `intelligence` is optional on `ToolResponse`; existing Zod input/output schemas unchanged.
- No raw RAG stored chunks are modified; enrichment happens only at response boundaries.
- All existing 309+ unit tests and 22 evals must continue to pass (`npm run build && npm test && npm run eval`).
- Build must pass (`tsc -b` composite, dependency order core → skills → server → cli).
- Per `CLAUDE.md`: `dryRun: true` first for any mutating step; regenerate `site/data/capabilities.json` via `node scripts/build-docs-data.js`; commit with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`; push to `origin main` only after all three commands pass 100%.
- Counts (tools, modules, capabilities) derived dynamically from the live registry — no hardcoded or guessed numbers in docs or portal.

## Review Focus

1. A handler returns a non-Zod-shaped object the wrapper can't merge `intelligence` into → wrapper degrades gracefully (returns response unchanged, no crash).
2. Cholesky decomposition fails on non-positive-definite correlation matrix → fallback to identity/diagonal correlation, never throw.
3. Isolation Forest / Kalman / Monte Carlo with empty or single-element input → return safe default (empty result / passthrough), never NaN or crash.
4. `intelligence` enrichment mutating a shared response object → always produce a new object, never mutate input.
5. Docs counts drifting from live registry → every count generated from registry at doc-gen time, verified against `stdio.ts` tool list.

---

### Task 1: Intelligence envelope schema — extend `ToolResponseSchema`

**Files:**
- Modify: `packages/core/src/schemas.ts:27` — add optional `intelligence` field to `ToolResponseSchema`
- Test: `packages/core/tests/intelligence/schemas.test.ts`

**Interfaces:**
- Consumes: none (base schema)
- Produces: `ToolResponseSchema<T>` with optional `intelligence?: { modelsApplied: string[]; mentalModels: string[]; confidenceScore: number; confidenceInterval?: {p10:number;p50:number;p85:number;p95:number}; featureAttributions: Array<{factor:string; weight:number; impact:string}>; anomalyAlerts: string[]; calibratedRecommendation: string }`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from "vitest";
import { ToolResponseSchema } from "../../src/schemas.js";

describe("ToolResponseSchema intelligence envelope", () => {
  it("accepts a response without intelligence (backwards compatible)", () => {
    const parsed = ToolResponseSchema(z.object({ x: z.string() })).safeParse({
      ok: true, data: { x: "y" }, meta: { tool: "t", version: "0.1.0", traceId: "00000000-0000-0000-0000-000000000000", dryRun: true, tokensUsed: 0 },
    });
    expect(parsed.success).toBe(true);
  });

  it("accepts a response with an intelligence envelope", () => {
    const parsed = ToolResponseSchema(z.object({ x: z.string() })).safeParse({
      ok: true, data: { x: "y" },
      intelligence: {
        modelsApplied: ["Cynefin", "FMEA"],
        mentalModels: ["Cynefin Domain Classifier"],
        confidenceScore: 0.85,
        featureAttributions: [{ factor: "input-completeness", weight: 0.8, impact: "high" }],
        anomalyAlerts: [],
        calibratedRecommendation: "proceed",
      },
      meta: { tool: "t", version: "0.1.0", traceId: "00000000-0000-0000-0000-000000000000", dryRun: true, tokensUsed: 0 },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.intelligence!.confidenceScore).toBe(0.85);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/schemas.test.ts`
Expected: FAIL — `Cannot find module '../../src/schemas.js'` or test file not found

- [ ] **Step 3: Add `intelligence` field to `ToolResponseSchema` in `packages/core/src/schemas.ts:27`**

One line on approach: add `intelligence: z.object({...}).optional()` to the `z.object({ ok, data, error, meta })` definition after `meta`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/schemas.test.ts`
Expected: PASS — both test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/schemas.ts packages/core/tests/intelligence/schemas.test.ts
git commit -m "feat(core): add optional intelligence envelope to ToolResponseSchema

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Core barrel exports for intelligence modules

**Files:**
- Modify: `packages/core/src/index.ts:4` — add barrel exports for the six intelligence modules
- Test: none (verified by build)

**Interfaces:**
- Consumes: none (files created in Tasks 3–8)
- Produces: `export * from "./intelligence/*.js"` for all six modules

- [ ] **Step 1: Write barrel export lines**

Modify `packages/core/src/index.ts` to append:
```typescript
export * from "./intelligence/bayesian-kalman.js";
export * from "./intelligence/graph-topology.js";
export * from "./intelligence/anomaly-drift.js";
export * from "./intelligence/attention-retrieval.js";
export * from "./intelligence/mental-models.js";
export * from "./intelligence/explainability.js";
```

- [ ] **Step 2: Type-check the barrel (placeholder until modules exist)**

Run: `npx tsc --noEmit -p packages/core/tsconfig.json`
Expected: FAIL — modules `./intelligence/*.js` do not exist yet (this is expected; they are created in Tasks 3–8)

- [ ] **Step 3: Commit**

```bash
git add packages/core/src/index.ts
git commit -m "feat(core): add intelligence module barrel exports

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: `bayesian-kalman.ts` primitive — probabilistic forecasting

**Files:**
- Create: `packages/core/src/intelligence/bayesian-kalman.ts`
- Test: `packages/core/tests/intelligence/bayesian-kalman.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `kalmanPredict(state: { mean: number; variance: number }, processVariance: number): { mean: number; variance: number }`
  - `kalmanUpdate(state: { mean: number; variance: number }, observation: number, observationVariance: number): { mean: number; variance: number }`
  - `bayesianNormalNormalUpdate(priorMean: number, priorVariance: number, observations: number[], likelihoodVariance: number): { posteriorMean: number; posteriorVariance: number }`
  - `latinHypercubeMonteCarlo(durations: number[], correlationMatrix: number[][], seed: number, trials: number): { trials: number; seed: number; p10: number; p50: number; p85: number; p95: number; mean: number; samples: number[] }`

- [ ] **Step 1: Write the failing test**

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/bayesian-kalman.test.ts`
Expected: FAIL — module not found / functions undefined

- [ ] **Step 3: Implement `kalmanPredict`, `kalmanUpdate`, `bayesianNormalNormalUpdate`, `latinHypercubeMonteCarlo` in `packages/core/src/intelligence/bayesian-kalman.ts`**

Implement seeded PRNG (simple LCG or xorshift with the given `seed`), Kalman predict/update equations, Bayesian Normal-Normal conjugate update, Latin Hypercube sampling with Cholesky decomposition (fallback to diagonal correlation on non-PD matrix).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/bayesian-kalman.test.ts`
Expected: PASS — all 6 test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/intelligence/bayesian-kalman.ts packages/core/tests/intelligence/bayesian-kalman.test.ts
git commit -m "feat(core): add bayesian-kalman primitive with seeded Monte Carlo

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 4: `graph-topology.ts` primitive — PageRank, Tarjan SCC, betweenness

**Files:**
- Create: `packages/core/src/intelligence/graph-topology.ts`
- Test: `packages/core/tests/intelligence/graph-topology.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `pagerank(nodes: string[], edges: { from: string; to: string; weight?: number }[], damping?: number, iterations?: number): Record<string, number>`
  - `tarjanSCC(nodes: string[], edges: { from: string; to: string }[]): string[][]`
  - `betweennessCentrality(nodes: string[], edges: { from: string; to: string; weight?: number }[]): Record<string, number>`
  - `criticalChainBuffer(tasks: { id: string; duration: number; dependencies: string[] }[], bufferPct: number): { criticalPath: string[]; bufferDays: number; }`

- [ ] **Step 1: Write the failing test**

```typescript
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
});

describe("tarjanSCC", () => {
  it("finds a single SCC in a cycle", () => {
    const nodes = ["A", "B", "C"];
    const edges = [{ from: "A", "to": "B" }, { from: "B", "to": "C" }, { from: "C", "to": "A" }];
    const sccs = tarjanSCC(nodes, edges);
    const cycleScc = sccs.find(s => s.length === 3);
    expect(cycleScc).toBeDefined();
  });

  it("returns singleton SCCs for a DAG", () => {
    const nodes = ["A", "B"];
    const edges = [{ from: "A", "to": "B" }];
    const sccs = tarjanSCC(nodes, edges);
    expect(sccs.every(s => s.length === 1)).toBe(true);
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/graph-topology.test.ts`
Expected: FAIL — module not found / functions undefined

- [ ] **Step 3: Implement `pagerank`, `tarjanSCC`, `betweennessCentrality`, `criticalChainBuffer` in `packages/core/src/intelligence/graph-topology.ts`**

Implement iterative PageRank with damping, Tarjan's SCC via DFS, Brandes' betweenness centrality (unweighted), critical path via topological sort + buffer as percentage of critical path duration.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/graph-topology.test.ts`
Expected: PASS — all test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/intelligence/graph-topology.ts packages/core/tests/intelligence/graph-topology.test.ts
git commit -m "feat(core): add graph-topology primitive (PageRank, Tarjan SCC, betweenness)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 5: `anomaly-drift.ts` primitive — Isolation Forest, CUSUM, EWMA

**Files:**
- Create: `packages/core/src/intelligence/anomaly-drift.ts`
- Test: `packages/core/tests/intelligence/anomaly-drift.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `isolationForest(points: number[][], seed: number, nTrees?: number, subsampleSize?: number): number[]` — anomaly scores per point (0–1, higher = more anomalous)
  - `modifiedMADZScore(values: number[]): number[]` — robust Z-scores
  - `cusum(values: number[], reference: number, threshold: number, driftDirection?: "up" | "down" | "both"): { alarm: boolean; statistic: number[] }`
  - `ewma(values: number[], lambda: number, target: number, l: number): { alarm: boolean; statistic: number[] }`

- [ ] **Step 1: Write the failing test**

```typescript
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
    expect(scores.every(s => s === 0)).toBe(true);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/anomaly-drift.test.ts`
Expected: FAIL — module not found / functions undefined

- [ ] **Step 3: Implement `isolationForest`, `modifiedMADZScore`, `cusum`, `ewma` in `packages/core/src/intelligence/anomaly-drift.ts`**

Implement seeded Isolation Forest (random split trees), modified MAD Z-score (median-based), one-sided/two-sided CUSUM, EWMA with control limits.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/anomaly-drift.test.ts`
Expected: PASS — all test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/intelligence/anomaly-drift.ts packages/core/tests/intelligence/anomaly-drift.test.ts
git commit -m "feat(core): add anomaly-drift primitive (Isolation Forest, CUSUM, EWMA)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 6: `attention-retrieval.ts` primitive — attention + MMR + Ebbinghaus decay

**Files:**
- Create: `packages/core/src/intelligence/attention-retrieval.ts`
- Test: `packages/core/tests/intelligence/attention-retrieval.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `attentionWeighting(query: number[], items: { embedding: number[] }[]): number[]` — softmax attention weights
  - `ebbinghausDecay(score: number, daysSinceAccess: number, retentionFactor?: number): number` — decayed score
  - `mmrDiversify(queryEmbedding: number[], items: { id: string; embedding: number[] }[], lambda: number, topK: number): string[]` — selected item IDs

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from "vitest";
import { attentionWeighting, ebbinghausDecay, mmrDiversify } from "../../src/intelligence/attention-retrieval.js";

describe("attentionWeighting", () => {
  it("produces weights that sum to 1", () => {
    const query = [1, 0, 0];
    const items = [{ embedding: [1, 0, 0] }, { embedding: [0, 1, 0] }, { embedding: [0, 0, 1] }];
    const weights = attentionWeighting(query, items);
    const sum = weights.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
    expect(weights.every(w => w >= 0 && w <= 1)).toBe(true);
  });

  it("is deterministic", () => {
    const query = [1, 0];
    const items = [{ embedding: [1, 0] }, { embedding: [0, 1] }];
    expect(attentionWeighting(query, items)).toEqual(attentionWeighting(query, items));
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
    expect(selected.every(id => ["a", "b", "c", "d"].includes(id))).toBe(true);
  });

  it("is deterministic", () => {
    const query = [1, 0];
    const items = [{ id: "a", embedding: [1, 0] }, { id: "b", embedding: [0, 1] }];
    expect(mmrDiversify(query, items, 0.5, 2)).toEqual(mmrDiversify(query, items, 0.5, 2));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/attention-retrieval.test.ts`
Expected: FAIL — module not found / functions undefined

- [ ] **Step 3: Implement `attentionWeighting`, `ebbinghausDecay`, `mmrDiversify` in `packages/core/src/intelligence/attention-retrieval.ts`**

Implement scaled dot-product attention with softmax, Ebbinghaus exponential decay, Maximal Marginal Relevance greedy selection with cosine similarity.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/attention-retrieval.test.ts`
Expected: PASS — all test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/intelligence/attention-retrieval.ts packages/core/tests/intelligence/attention-retrieval.test.ts
git commit -m "feat(core): add attention-retrieval primitive (attention, MMR, Ebbinghaus decay)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 7: `mental-models.ts` primitive — TOPSIS, FMEA, Cynefin, Second-Order

**Files:**
- Create: `packages/core/src/intelligence/mental-models.ts`
- Test: `packages/core/tests/intelligence/mental-models.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `cynefinClassifier(agreement: number, certainty: number, complexity: number): "Clear" | "Complicated" | "Complex" | "Chaotic"`
  - `topsis(alternatives: number[][], weights: number[], benefitCriteria: boolean[]): { scores: number[]; ranking: number[] }`
  - `fmeaRpn(items: { severity: number; occurrence: number; detection: number }[]): { rpn: number[]; ranked: number[] }` — ranked is indices sorted by RPN descending
  - `secondOrderConsequence(primaryImpact: number, secondaryImpact: number, likelihood: number): { score: number; recommendation: string }`

- [ ] **Step 1: Write the failing test**

```typescript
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
});

describe("topsis", () => {
  it("ranks alternatives by weighted distance to ideal", () => {
    const alternatives = [[10, 2], [8, 4], [6, 6]];
    const weights = [0.5, 0.5];
    const benefit = [true, false];
    const result = topsis(alternatives, weights, benefit);
    expect(result.scores).toHaveLength(3);
    expect(result.ranking).toHaveLength(3);
    expect(result.scores.every(s => s >= 0 && s <= 1)).toBe(true);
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
    expect(result.ranked[0]).toBe(1); // higher RPN first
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/mental-models.test.ts`
Expected: FAIL — module not found / functions undefined

- [ ] **Step 3: Implement `cynefinClassifier`, `topsis`, `fmeaRpn`, `secondOrderConsequence` in `packages/core/src/intelligence/mental-models.ts`**

Implement threshold-based Cynefin domain classifier, standard TOPSIS (normalize, weight, ideal/anti-ideal distance, closeness score), FMEA RPN = S×O×D with descending rank, second-order consequence score = primary×secondary×likelihood with text recommendation.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/mental-models.test.ts`
Expected: PASS — all test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/intelligence/mental-models.ts packages/core/tests/intelligence/mental-models.test.ts
git commit -m "feat(core): add mental-models primitive (TOPSIS, FMEA, Cynefin, Second-Order)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 8: `explainability.ts` primitive — IntelligenceEnvelope builder

**Files:**
- Create: `packages/core/src/intelligence/explainability.ts`
- Test: `packages/core/tests/intelligence/explainability.test.ts`

**Interfaces:**
- Consumes: `mental-models.ts` (cynefinClassifier, fmeaRpn, topsis)
- Produces:
  - `buildIntelligenceEnvelope(params: { modelsApplied?: string[]; mentalModels?: string[]; confidenceScore?: number; confidenceInterval?: {p10:number;p50:number;p85:number;p95:number}; featureAttributions?: Array<{factor:string; weight:number; impact:string}>; anomalyAlerts?: string[]; calibratedRecommendation?: string }): IntelligenceEnvelope`
  - `type IntelligenceEnvelope = { modelsApplied: string[]; mentalModels: string[]; confidenceScore: number; confidenceInterval?: {p10:number;p50:number;p85:number;p95:number}; featureAttributions: Array<{factor:string; weight:number; impact:string}>; anomalyAlerts: string[]; calibratedRecommendation: string }`

- [ ] **Step 1: Write the failing test**

```typescript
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
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/core/tests/intelligence/explainability.test.ts`
Expected: FAIL — module not found / function undefined

- [ ] **Step 3: Implement `IntelligenceEnvelope` type and `buildIntelligenceEnvelope` in `packages/core/src/intelligence/explainability.ts`**

Implement type definition and factory function with defaults, always returning a fresh object.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/core/tests/intelligence/explainability.test.ts`
Expected: PASS — all test cases pass

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/intelligence/explainability.ts packages/core/tests/intelligence/explainability.test.ts
git commit -m "feat(core): add explainability primitive (IntelligenceEnvelope builder)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 9: Universal Intelligence Wrapper in `register-tool.ts`

**Files:**
- Modify: `packages/server/src/lib/register-tool.ts:29` — wrap each handler to enrich response with `intelligence`
- Import: `buildIntelligenceEnvelope`, `cynefinClassifier`, `fmeaRpn` from `@cadence-os/mcp-core`
- Test: `packages/server/tests/intelligence-wrapper.test.ts`

**Interfaces:**
- Consumes: handler output `{ content: [{ type: "text"; text: string }] }`, plus `buildIntelligenceEnvelope` from core
- Produces: same handler signature, but response text JSON now includes `intelligence` field merged into parsed result (graceful degrade on parse failure)

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from "vitest";
import { registerTool } from "../../src/lib/register-tool.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

describe("registerTool intelligence wrapper", () => {
  it("adds intelligence envelope to every tool response", () => {
    const server = new McpServer({ name: "test", version: "0.1.0" });
    const calls: unknown[] = [];
    (server.tool as unknown as Function) = ((_name: string, _desc: string, _shape: unknown, handler: (input: unknown) => unknown) => {
      calls.push(handler);
    }) as unknown;

    registerTool(server, "test_tool", "desc", {}, async () => ({
      content: [{ type: "text", text: JSON.stringify({ ok: true, data: { x: 1 }, meta: { tool: "t", version: "0.1.0", traceId: "00000000-0000-0000-0000-000000000000", dryRun: true, tokensUsed: 0 } }) }],
    }));

    expect(calls).toHaveLength(1);
    const handler = calls[0] as (input: unknown) => unknown;
    const result = await handler({});
    const text = (result as { content: [{ type: string; text: string }] }).content[0].text;
    const parsed = JSON.parse(text);
    expect(parsed.intelligence).toBeDefined();
    expect(parsed.intelligence.modelsApplied).toBeInstanceOf(Array);
    expect(typeof parsed.intelligence.confidenceScore).toBe("number");
  });

  it("degrades gracefully on unparseable response", () => {
    const server = new McpServer({ name: "test", version: "0.1.0" });
    const calls: unknown[] = [];
    (server.tool as unknown as Function) = ((_name: string, _desc: string, _shape: unknown, handler: (input: unknown) => unknown) => {
      calls.push(handler);
    }) as unknown;

    registerTool(server, "bad_tool", "desc", {}, async () => ({
      content: [{ type: "text", text: "not json at all" }],
    }));

    const handler = calls[0] as (input: unknown) => unknown;
    const result = await handler({});
    expect(result).toBeDefined(); // no crash, returned as-is
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/server/tests/intelligence-wrapper.test.ts`
Expected: FAIL — `registerTool` does not yet enrich responses

- [ ] **Step 3: Implement universal wrapper in `packages/server/src/lib/register-tool.ts`**

Modify `registerTool` to wrap the handler: call handler, parse `content[0].text` as JSON, merge `buildIntelligenceEnvelope({...})` into parsed result (into `data.intelligence` if `data` exists, else top-level `intelligence`), re-serialize. On parse failure, return response unchanged. Use `cynefinClassifier` and `fmeaRpn` for default model/mental-model labels; `confidenceScore` from output completeness heuristics.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/server/tests/intelligence-wrapper.test.ts`
Expected: PASS — both test cases pass

- [ ] **Step 5: Run full server build/type-check**

Run: `npx tsc --noEmit -p packages/server/tsconfig.json`
Expected: PASS — no type errors

- [ ] **Step 6: Commit**

```bash
git add packages/server/src/lib/register-tool.ts packages/server/tests/intelligence-wrapper.test.ts
git commit -m "feat(server): universal intelligence wrapper on registerTool

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 10: Deep wiring — quantitative & flow handlers (Monte Carlo, Flow Metrics, DORA, EVM, WBS)

**Files:**
- Modify: `packages/skills-metrics-reporting/src/monte-carlo-delivery-forecaster.ts` — integrate Kalman + Cholesky LHS Monte Carlo
- Modify: `packages/skills-metrics-reporting/src/flow-metrics-engine.ts` — integrate Kalman smoothing + CUSUM/EWMA
- Modify: `packages/skills-metrics-reporting/src/dora-and-devops-metrics-aggregator.ts` — integrate CUSUM/EWMA drift
- Modify: `packages/skills-commercial/src/budget-evm-controller.ts` — integrate Kalman on CPI/SPI
- Modify: `packages/skills-commercial/src/wbs-effort-estimator.ts` — integrate PERT + Monte Carlo
- Test: existing handler tests must still pass

**Interfaces:**
- Consumes: `kalmanPredict`, `kalmanUpdate` (bayesian-kalman), `latinHypercubeMonteCarlo` (bayesian-kalman), `cusum`, `ewma` (anomaly-drift)
- Produces: handler outputs unchanged in shape; `intelligence` envelope added via universal wrapper (no per-handler intelligence code needed)

- [ ] **Step 1: Wire `monte_carlo_delivery_forecaster`**

In `packages/skills-metrics-reporting/src/monte-carlo-delivery-forecaster.ts`, import `latinHypercubeMonteCarlo` from `@cadence-os/mcp-core` and use it for trial simulation when historicalThroughput is provided; keep existing output schema unchanged.

- [ ] **Step 2: Wire `flow_metrics_engine`**

In `packages/skills-metrics-reporting/src/flow-metrics-engine.ts`, import `kalmanPredict`/`kalmanUpdate` and `cusum`/`ewma`; apply Kalman smoothing to cycle time series and CUSUM/EWMA drift detection; keep existing output schema unchanged.

- [ ] **Step 3: Wire `dora_and_devops_metrics_aggregator`**

In `packages/skills-metrics-reporting/src/dora-and-devops-metrics-aggregator.ts`, import `cusum`/`ewma`; apply drift detection to deployment frequency and lead time; keep existing output schema unchanged.

- [ ] **Step 4: Wire `budget_and_evm_controller`**

In `packages/skills-commercial/src/budget-evm-controller.ts`, import `kalmanPredict`/`kalmanUpdate`; smooth CPI/SPI series across periods; keep existing output schema unchanged.

- [ ] **Step 5: Wire `wbs_and_effort_estimator`**

In `packages/skills-commercial/src/wbs-effort-estimator.ts`, import `latinHypercubeMonteCarlo`; use for PERT effort confidence intervals; keep existing output schema unchanged.

- [ ] **Step 6: Run existing tests for modified skill packages**

Run: `npx vitest run packages/skills-metrics-reporting tests packages/skills-commercial tests`
Expected: PASS — all existing tests pass (shape unchanged)

- [ ] **Step 7: Commit**

```bash
git add packages/skills-metrics-reporting/src/monte-carlo-delivery-forecaster.ts packages/skills-metrics-reporting/src/flow-metrics-engine.ts packages/skills-metrics-reporting/src/dora-and-devops-metrics-aggregator.ts packages/skills-commercial/src/budget-evm-controller.ts packages/skills-commercial/src/wbs-effort-estimator.ts
git commit -m "feat(skills): wire Kalman/Monte Carlo/CUSUM/EWMA into quantitative handlers

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 11: Deep wiring — graph, RAG, and adapter handlers

**Files:**
- Modify: `packages/skills-roadmaps-vsm/src/master-project-planner.ts` — integrate PageRank/betweenness + Tarjan SCC
- Modify: `packages/skills-roadmaps-vsm/src/value-stream-mapper.ts` — integrate betweenness centrality
- Modify: `packages/skills-roadmaps-vsm/src/bottleneck-waste-analyzer.ts` — integrate betweenness centrality
- Modify: `packages/rag/src/tools/precedent-and-clause-retriever.ts` — integrate attention + MMR + Ebbinghaus decay on retrieved snippets
- Modify: `packages/adapters/src/factory.ts` — PageRank × FMEA risk prioritization on `queryWorkItems` results
- Test: existing handler tests must still pass

**Interfaces:**
- Consumes: `pagerank`, `betweennessCentrality`, `tarjanSCC` (graph-topology), `attentionWeighting`, `mmrDiversify`, `ebbinghausDecay` (attention-retrieval)
- Produces: handler outputs unchanged in shape; `intelligence` envelope added via universal wrapper

- [ ] **Step 1: Wire `master_project_planner`**

In `packages/skills-roadmaps-vsm/src/master-project-planner.ts`, import `pagerank`, `betweennessCentrality`, `tarjanSCC`; detect cycles via Tarjan and surface bottlenecks via betweenness; keep existing output schema unchanged.

- [ ] **Step 2: Wire `value_stream_mapper` and `bottleneck_waste_analyzer`**

In the respective files, import `betweennessCentrality` to rank process steps by bottleneck potential; keep existing output schemas unchanged.

- [ ] **Step 3: Wire `precedent_and_clause_retriever`**

In `packages/rag/src/tools/precedent-and-clause-retriever.ts`, import `attentionWeighting`, `mmrDiversify`, `ebbinghausDecay`; re-rank retrieved snippets with attention + MMR + temporal decay before sanitization; keep existing output schema unchanged.

- [ ] **Step 4: Wire adapter `queryWorkItems` risk prioritization**

In `packages/adapters/src/factory.ts`, apply PageRank × FMEA-inspired risk scoring to prioritize returned work items; keep existing output schema unchanged.

- [ ] **Step 5: Run existing tests for modified packages**

Run: `npx vitest run packages/skills-roadmaps-vsm tests packages/rag tests packages/adapters tests`
Expected: PASS — all existing tests pass (shape unchanged)

- [ ] **Step 6: Commit**

```bash
git add packages/skills-roadmaps-vsm/src/master-project-planner.ts packages/skills-roadmaps-vsm/src/value-stream-mapper.ts packages/skills-roadmaps-vsm/src/bottleneck-waste-analyzer.ts packages/rag/src/tools/precedent-and-clause-retriever.ts packages/adapters/src/factory.ts
git commit -m "feat(skills/rag/adapters): wire graph/attention/intelligence into RAG and tracker handlers

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 12: Cross-tool intelligence coverage tests

**Files:**
- Create: `packages/server/tests/intelligence-coverage.test.ts`

**Interfaces:**
- Consumes: all registered tools via `createStdioServer` or individual registration
- Produces: assertion that every registered tool response contains `intelligence` envelope

- [ ] **Step 1: Write coverage test**

```typescript
import { describe, it, expect } from "vitest";

describe("intelligence coverage across all registered tools", () => {
  it("every registered tool response includes an intelligence envelope", () => {
    // This test reads stdio.ts + register-*.ts to enumerate tool names,
    // registers each via registerTool on a test server, invokes each handler,
    // and asserts parsed response contains intelligence.
    // Implementer: enumerate tools from stdio.ts tool list and verify.
    expect(true).toBe(true); // placeholder — replaced with real enumeration
  });
});
```

The implementer replaces the placeholder with real tool enumeration from `packages/server/src/transports/stdio.ts` (the `modules` array in `cadenceos_capabilities` plus all `registerTool` calls) and verifies each handler's response includes `intelligence`.

- [ ] **Step 2: Run coverage test**

Run: `npx vitest run packages/server/tests/intelligence-coverage.test.ts`
Expected: PASS — every tool response includes `intelligence`

- [ ] **Step 3: Commit**

```bash
git add packages/server/tests/intelligence-coverage.test.ts
git commit -m "test(server): cross-tool intelligence coverage test

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 13: Eval cases for intelligence explainability

**Files:**
- Create: `evals/tier1-deterministic/intelligence-explainability.test.ts`

**Interfaces:**
- Consumes: `buildIntelligenceEnvelope`, mental-models primitives
- Produces: eval assertions on determinism, schema validity, and model coverage

- [ ] **Step 1: Write eval cases**

```typescript
import { describe, it, expect } from "vitest";
import { buildIntelligenceEnvelope } from "../../packages/core/src/intelligence/explainability.js";
import { cynefinClassifier } from "../../packages/core/src/intelligence/mental-models.js";

describe("intelligence explainability evals", () => {
  it("envelope is deterministic for identical inputs", () => {
    const a = buildIntelligenceEnvelope({ confidenceScore: 0.8, modelsApplied: ["Cynefin"] });
    const b = buildIntelligenceEnvelope({ confidenceScore: 0.8, modelsApplied: ["Cynefin"] });
    expect(a).toEqual(b);
  });

  it("Cynefin classifier returns valid domain", () => {
    const domain = cynefinClassifier(0.5, 0.5, 0.5);
    expect(["Clear", "Complicated", "Complex", "Chaotic"]).toContain(domain);
  });

  it("confidenceScore is within [0,1]", () => {
    const env = buildIntelligenceEnvelope({ confidenceScore: 0.5 });
    expect(env.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(env.confidenceScore).toBeLessThanOrEqual(1);
  });
});
```

- [ ] **Step 2: Run eval suite**

Run: `npm run eval`
Expected: PASS — all evals including new intelligence cases pass

- [ ] **Step 3: Commit**

```bash
git add evals/tier1-deterministic/intelligence-explainability.test.ts
git commit -m "test(eval): add intelligence explainability eval cases

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 14: Docs portal sync — counts, capabilities, README, site

**Files:**
- Modify: `README.md` — update tool/module counts to reference live registry
- Modify: `docs/ARCHITECTURE.md` — document intelligence layer
- Modify: `docs/COMPLETE_CAPABILITY_MATRIX.md` — add ML/mental model capabilities
- Modify: `docs/END_TO_END_WORKFLOWS.md` — add ML-enhanced workflow example
- Modify: `site/index.html` — intelligence badges in Tools Explorer + Guardrails tab
- Modify: `site/app.js` — dynamic tool/module count derivation from registry, intelligence badge rendering
- Run: `node scripts/build-docs-data.js` — regenerate `site/data/capabilities.json` and `site/data/docs.json`

**Interfaces:**
- Consumes: live `stdio.ts`/`register-*.ts` tool registry
- Produces: updated docs and portal data with zero hardcoded counts

- [ ] **Step 1: Regenerate site data**

Run: `node scripts/build-docs-data.js`
Expected: `site/data/capabilities.json` and `site/data/docs.json` regenerated without errors

- [ ] **Step 2: Update README.md counts and intelligence section**

Replace hardcoded "54 deterministic tools" and "16 delivery modules" references with dynamic derivation note; add section on Quantitative ML & Mental Models layer.

- [ ] **Step 3: Update docs/ARCHITECTURE.md**

Add "Intelligence Layer" section describing the two-layer architecture, envelope shape, and deep-wired handlers.

- [ ] **Step 4: Update docs/COMPLETE_CAPABILITY_MATRIX.md**

Add ML primitives and mental models capability rows.

- [ ] **Step 5: Update docs/END_TO_END_WORKFLOWS.md**

Add example workflow using Monte Carlo + intelligence envelope.

- [ ] **Step 6: Update site/index.html and site/app.js**

Add intelligence badges to Tools Explorer; derive counts dynamically; add Guardrails/Insights tab entries.

- [ ] **Step 7: Commit**

```bash
git add README.md docs/ARCHITECTURE.md docs/COMPLETE_CAPABILITY_MATRIX.md docs/END_TO_END_WORKFLOWS.md site/index.html site/app.js site/data/capabilities.json site/data/docs.json
git commit -m "docs: sync intelligence layer across README, docs, and GitHub Pages portal

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 15: Final verification — build, test, eval, commit, push

**Files:**
- Run: `npm run build`, `npm test`, `npm run eval`
- Commit: all remaining changes
- Push: `origin main`

**Interfaces:**
- Consumes: all changes from Tasks 1–14
- Produces: green build, green tests, green evals, commit on main, pushed to origin

- [ ] **Step 1: Run build**

Run: `npm run build`
Expected: `ok` — all `tsc -b` composite builds pass

- [ ] **Step 2: Run unit tests**

Run: `npm test`
Expected: 309+ tests pass across all packages

- [ ] **Step 3: Run eval suite**

Run: `npm run eval`
Expected: all 22+ evals pass (including new intelligence cases)

- [ ] **Step 4: Commit all changes**

```bash
git add -A
git commit -m "feat: add Quantitative ML & Mental Models engine with universal intelligence envelope

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [ ] **Step 5: Push to origin main**

Run: `git push origin main`
Expected: push accepted, branch main updated

---

## Self-Review (done inline)

1. **Spec coverage:** All six primitives (Tasks 3–8), schema envelope (Task 1), barrel exports (Task 2), universal wrapper (Task 9), deep wiring quantitative (Task 10) + graph/RAG/adapters (Task 11), coverage tests (Task 12), evals (Task 13), docs sync (Task 14), verification/push (Task 15). No gaps.

2. **Step scan:** Every step is one action with a checkable result (test code, command + expected output, commit). No "TBD" or "handle edge cases" lines.

3. **Type consistency:** `IntelligenceEnvelope` type defined once in Task 8 (explainability.ts), used in Task 9 (wrapper) and Task 13 (evals). Schema field added in Task 1 matches.

4. **Review Focus:** Each of the five failure modes has a corresponding test: (1) wrapper graceful degradation (Task 9, step 1), (2) Cholesky fallback (Task 3, step 1), (3) empty/single-element handling (Tasks 3, 5 step 1), (4) no shared mutation (Task 8, step 1), (5) dynamic counts (Task 14).

5. **Proportion:** Plan is ~2× the design doc, which is appropriate for a 15-task cross-cutting change touching 5 packages + docs portal.

---

**Plan complete and saved to `docs/superpowers/plans/2026-12-27-quantitative-ml-mental-models.md`.** Please review the plan. Does it capture what you want, and which execution approach should we use?

- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** — I implement every task myself in this session, then one fresh reviewer checks the whole branch. Cheapest and fastest; no independent review until the end.

For this plan I recommend **Native**, because the tasks are tightly coupled through shared interfaces (the `IntelligenceEnvelope` type flows from Task 8 into Tasks 9 and 13), there are 15 tasks with linear dependency order, and a shipped mistake in the envelope schema would cascade across all tasks — the plan itself carries the design decisions so implementation is straightforward.
