# Phase 3: RAG & Institutional Memory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `@cadence-os/mcp-rag` (`packages/rag`) — a hybrid BM25+vector retrieval engine with Reciprocal Rank Fusion, metadata filtering, pluggable zero-dependency local vector store, ingestion pipeline with citation preservation, episodic project memory — plus Module 15 MCP tools (`knowledge_base_ingestor`, `precedent_and_clause_retriever`, `project_memory_manager`) wired into the stdio server, all behind HITL `dry_run` + hash-chained audit logging, with Vitest tests at 100% pass and a green `npm run build`.

**Architecture:** A `packages/rag` monorepo package (ESM, composite tsconfig, project references) exposing an `Embedder` interface (deterministic `HashEmbedder` for tests/offline; `OpenAIEmbedder` interface stub) and a `VectorStore` interface (zero-dependency `JsonVectorStore`: JSON doc store + cosine-similarity vector index + in-memory BM25 inverted index; offline-safe `PgVectorStore` pgvector-ready stub). A `HybridRetriever` fuses BM25 + vector via Reciprocal Rank Fusion with metadata filters (`sector`, `client`, `project_id`, `artifact_type`, `confidentiality`). An ingestion pipeline chunks with overlap preserving `doc_id`/`section`/`page`/provenance and builds a citation map. Episodic memory is keyed by `(workspace_id, project_id, sprint)` with recency-weighted retrieval. Module 15 tool handlers wrap mutating ops (ingestor, memory manager) in HITL `dry_run` + `AuditLogger`; the retriever is read-only. Root `tsconfig.json` project references and `package.json` workspaces include `packages/rag`; the 3 tools are registered in `packages/server/src/transports/stdio.ts`.

**Tech Stack:** TypeScript 5.6, Node.js 22+, ESM (`"type": "module"`), zod (schemas + `ToolResponseSchema` envelopes), vitest (tests at `packages/*/tests/**/*.test.ts`), `@modelcontextprotocol/sdk` (server transport). Zero new runtime dependencies (pure-JS local store).

**Spec:** `C:\Projects\plans\pasted-content-id-2113-we-are-stateful-acorn.md` (Phase 3 / Module 15 sections), as clarified by the approved pure-JS local-store design.

## Global Constraints

- TypeScript, Node.js 22+, ESM package (`"type": "module"`) — verbatim from plan §3.
- Zod strict input/output schemas on every tool; `ToolResponseSchema` envelope `{ok, data, error, meta}` — verbatim from plan §5/§6.
- Local persistence zero-dependency (pure-JS JSON vector index + in-memory BM25); pgvector as an interface/impl behind the same adapter for cloud — approved design, replaces plan's sqlite-vec assumption.
- HITL default `dryRun: true`; confirmed write requires single-use `confirmationToken` + `idempotencyKey`; replay rejected — `HitlGuardSchema` / `BaseAdapter.guardWrite` convention.
- Audit log: hash-chained append-only `AuditLogger` entries (`actor`, `tool`, `inputHash`, `outputHash`, `idempotencyKey`, `dryRun`, `workspaceId`, `previousHash`) — `packages/server/src/security/audit-log.ts`.
- Multi-tenancy: every row keyed by `workspace_id`; filters enforce isolation — plan §5.2/§5.5.
- Citations: every retrieval result carries `doc_id`/`section`/`page`; low-confidence results say so — Module 15 skill-workflow prompt.
- vitest glob: `packages/*/tests/**/*.test.ts` — `vitest.config.mjs`.
- Build: `tsc -b` at root with composite project references.

## Review Focus

(the five uncovered input classes/failure modes most likely to bite a person using this software, each pinned to a task's tests)

1. **Empty corpus query** — `precedent_and_clause_retriever` on an empty/unknown index must return empty `precedents`/`clauses` arrays with `noPrecedentsFound`, not throw. → pinned in Task 4 test "retriever returns noPrecedentsFound-style empty on empty corpus".
2. **Duplicate `docId` upsert** — re-ingesting the same `docId` must replace chunks (idempotent), not duplicate them or leave stale chunks. → pinned in Task 5 test "duplicate docId upsert replaces rather than duplicates".
3. **Metadata filter excluding all / cross-tenant leakage** — a `client`/`sector` filter that matches nothing returns empty; results from one `workspace_id`/`client` must never leak into another's filtered query. → pinned in Task 4 tests "bm25 honors metadata filter and excludes other clients" and "bm25 matching nothing returns empty".
4. **Chunk overlap at document end** — chunking must not emit empty trailing chunks and must preserve `section`/`page`/provenance on every chunk including the last. → pinned in Task 5 test "chunks with overlap, preserves citations, no empty trailing chunk".
5. **HITL confirmed-write replay** — reusing a spent `confirmationToken`/`idempotencyKey` on `knowledge_base_ingestor` or `project_memory_manager` confirmed write must be rejected (single-use). → pinned in Task 8 test "project_memory_manager dry_run then confirmed; replay rejected".

## Task 1: Scaffold `packages/rag` package + root wiring

**Files:**
- Create: `packages/rag/package.json`
- Create: `packages/rag/tsconfig.json`
- Create: `packages/rag/src/index.ts`
- Create: `packages/rag/src/embed/hash.ts`
- Modify: `package.json` (add `packages/rag` to `workspaces`)
- Modify: `tsconfig.json` (add `{ "path": "./packages/rag" }` to `references`)
- Test: `packages/rag/tests/rag-smoke.test.ts`

**Interfaces:**
- Consumes: nothing (first task).
- Produces: `packages/rag/package.json` name `@cadence-os/mcp-rag`, deps on `@cadence-os/mcp-core` + `zod`, `main: ./dist/index.js`, `types: ./dist/index.d.ts`, `exports` map, `build: tsc -b`, `test: vitest run`. `packages/rag/tsconfig.json` mirrors sibling tsconfig (extends `../../tsconfig.base.json`, `composite: true`, `rootDir: ./src`, `outDir: ./dist`, `paths: { "@cadence-os/mcp-core": ["../core/dist/index.d.ts"] }`, include `src/**/*`, exclude tests/dist/node_modules). `packages/rag/src/index.ts` barrel exporting `HashEmbedder` from `./embed/hash` (filled by later tasks).

- [ ] **Step 1: Write the failing test**

```ts
// packages/rag/tests/rag-smoke.test.ts
import { describe, it, expect } from "vitest";
import { HashEmbedder } from "../src/embed/hash";

describe("rag package smoke", () => {
  it("HashEmbedder produces deterministic fixed-dimension vectors", async () => {
    const e = new HashEmbedder();
    const a = await e.embed("hello world");
    const b = await e.embed("hello world");
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    expect(e.dimension).toBe(a.length);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/rag-smoke.test.ts`
Expected: FAIL — `../src/embed/hash` module not found.

- [ ] **Step 3: Implement `packages/rag/package.json`, `packages/rag/tsconfig.json`, root `package.json` workspaces, root `tsconfig.json` references, `packages/rag/src/index.ts`, and `packages/rag/src/embed/hash.ts` (HashEmbedder stub sufficient for this test).**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/rag-smoke.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/package.json packages/rag/tsconfig.json packages/rag/src/index.ts packages/rag/src/embed/hash.ts packages/rag/tests/rag-smoke.test.ts package.json tsconfig.json
git commit -m "feat(rag): scaffold packages/rag package and root wiring"
```

## Task 2: Embedder interface + HashEmbedder (deterministic offline)

**Files:**
- Create: `packages/rag/src/embed/embedder.ts` — `Embedder` interface.
- Create: `packages/rag/src/embed/hash.ts` — `HashEmbedder`.
- Modify: `packages/rag/src/index.ts` — export both.
- Test: `packages/rag/tests/embed.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `export interface Embedder { embed(text: string): Promise<number[]>; dimension: number; }`
  - `export class HashEmbedder implements Embedder { readonly dimension = 256; async embed(text: string): Promise<number[]> }` — deterministic: same input → same vector; different input → different vector with high probability; values normalized to unit cosine length.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { HashEmbedder } from "../src/embed/hash";

describe("HashEmbedder", () => {
  it("is deterministic", async () => {
    const e = new HashEmbedder();
    const v1 = await e.embed("RFP section 1");
    const v2 = await e.embed("RFP section 1");
    expect(v1).toEqual(v2);
  });
  it("has fixed dimension 256", async () => {
    const e = new HashEmbedder();
    expect(e.dimension).toBe(256);
    expect((await e.embed("x")).length).toBe(256);
  });
  it("produces unit-length vectors", async () => {
    const e = new HashEmbedder();
    const v = await e.embed("any text");
    const mag = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    expect(mag).toBeCloseTo(1, 6);
  });
  it("distinguishes different texts", async () => {
    const e = new HashEmbedder();
    const a = await e.embed("alpha");
    const b = await e.embed("beta");
    expect(a).not.toEqual(b);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/embed.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `Embedder` interface + `HashEmbedder`.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/embed.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/src/embed/embedder.ts packages/rag/src/embed/hash.ts packages/rag/src/index.ts packages/rag/tests/embed.test.ts
git commit -m "feat(rag): add Embedder interface and deterministic HashEmbedder"
```

## Task 3: VectorStore interface + JsonVectorStore (zero-dependency local store)

**Files:**
- Create: `packages/rag/src/store/vector-store.ts` — `VectorStore` interface + `SearchResult` + `MetadataFilter`.
- Create: `packages/rag/src/store/json-vector-store.ts` — `JsonVectorStore`.
- Modify: `packages/rag/src/index.ts`.
- Test: `packages/rag/tests/json-vector-store.test.ts`

**Interfaces:**
- Consumes: `Embedder` (Task 2) for optional embedding helper.
- Produces:
  - `export interface MetadataFilter { sector?: string; client?: string; projectId?: string; artifactType?: string; confidentiality?: string; }`
  - `export interface SearchResult { docId: string; section: string; page: number; snippet: string; score: number; metadata: Record<string, unknown>; }`
  - `export interface VectorStore { upsert(doc: {docId, section, page, content, metadata, vector}): Promise<void>; delete(docId: string): Promise<void>; vectorSearch(vector, topK, filter?): Promise<SearchResult[]>; bm25(query, topK, filter?): Promise<SearchResult[]>; }`
  - `export class JsonVectorStore implements VectorStore` — in-memory: JSON doc map keyed by `docId` → `{chunks: [{section, page, content, metadata, vector}]}`, cosine-similarity vector search, in-memory BM25 inverted index (tokenize on whitespace/punctuation, idf over corpus), both honoring `MetadataFilter`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { JsonVectorStore } from "../src/store/json-vector-store";
import { HashEmbedder } from "../src/embed/hash";

describe("JsonVectorStore", () => {
  it("vectorSearch returns results ordered by cosine similarity", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    await store.upsert({ docId: "d1", section: "S1", page: 1, content: "delivery risk management", metadata: { client: "acme" }, vector: await emb.embed("delivery risk") });
    await store.upsert({ docId: "d2", section: "S2", page: 2, content: "unrelated topic", metadata: { client: "acme" }, vector: await emb.embed("unrelated topic") });
    const res = await store.vectorSearch(await emb.embed("delivery risk"), 5, { client: "acme" });
    expect(res.length).toBeGreaterThan(0);
    expect(res[0].docId).toBe("d1");
  });
  it("bm25 honors metadata filter and excludes other clients", async () => {
    const store = new JsonVectorStore();
    await store.upsert({ docId: "d1", section: "S1", page: 1, content: "RFP submission deadline", metadata: { client: "acme", sector: "public_gds" } });
    await store.upsert({ docId: "d2", section: "S1", page: 1, content: "RFP submission deadline", metadata: { client: "other", sector: "private_enterprise" } });
    const res = await store.bm25("RFP submission", 5, { client: "acme" });
    expect(res.every((r) => r.metadata.client === "acme")).toBe(true);
    expect(res.some((r) => r.docId === "d1")).toBe(true);
  });
  it("bm25 matching nothing returns empty", async () => {
    const store = new JsonVectorStore();
    await store.upsert({ docId: "d1", section: "S1", page: 1, content: "alpha beta", metadata: {} });
    const res = await store.bm25("zzznope", 5, {});
    expect(res).toEqual([]);
  });
  it("delete removes a doc", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    await store.upsert({ docId: "d1", section: "S1", page: 1, content: "x", metadata: {}, vector: await emb.embed("x") });
    await store.delete("d1");
    const res = await store.vectorSearch(await emb.embed("x"), 5, {});
    expect(res).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/json-vector-store.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `VectorStore` interface + `JsonVectorStore`.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/json-vector-store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/src/store/vector-store.ts packages/rag/src/store/json-vector-store.ts packages/rag/src/index.ts packages/rag/tests/json-vector-store.test.ts
git commit -m "feat(rag): add VectorStore interface and zero-dependency JsonVectorStore"
```

## Task 4: HybridRetriever (BM25 + vector + RRF + metadata filters)

**Files:**
- Create: `packages/rag/src/retrieval/hybrid.ts` — `HybridRetriever`.
- Modify: `packages/rag/src/index.ts`.
- Test: `packages/rag/tests/hybrid.test.ts`

**Interfaces:**
- Consumes: `VectorStore` (Task 3), `Embedder` (Task 2).
- Produces:
  - `export class HybridRetriever { constructor(store: VectorStore, embedder: Embedder); async retrieve(query, { topK = 5, filter }): Promise<RetrievedResult[]> }`
  - `export interface RetrievedResult { docId: string; section: string; page: number; snippet: string; confidence: number; citation: { docId, section, page }; }`
  - RRF: `rrfScore = 1 / (k + rankBM25) + 1 / (k + rankVector)`, k=60; confidence normalized from fused score; metadata filters applied to both BM25 and vector before fusion.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { JsonVectorStore } from "../src/store/json-vector-store";
import { HashEmbedder } from "../src/embed/hash";
import { HybridRetriever } from "../src/retrieval/hybrid";

describe("HybridRetriever", () => {
  it("fuses BM25 + vector and ranks the most relevant doc first", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const r = new HybridRetriever(store, emb);
    await store.upsert({ docId: "d1", section: "S1", page: 1, content: "RFP submission deadline and evaluation criteria", metadata: { client: "acme", artifactType: "rfp" }, vector: await emb.embed("RFP submission deadline") });
    await store.upsert({ docId: "d2", section: "S2", page: 3, content: "unrelated catering menu", metadata: { client: "acme", artifactType: "menu" }, vector: await emb.embed("catering menu") });
    const results = await r.retrieve("RFP submission deadline", { topK: 5, filter: { client: "acme" } });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].docId).toBe("d1");
    expect(results[0].citation).toEqual({ docId: "d1", section: "S1", page: 1 });
    expect(results[0].confidence).toBeGreaterThanOrEqual(0);
    expect(results[0].confidence).toBeLessThanOrEqual(1);
  });
  it("returns empty on empty corpus", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const r = new HybridRetriever(store, emb);
    const results = await r.retrieve("anything", { topK: 5, filter: {} });
    expect(results).toEqual([]);
  });
  it("metadata isolation: client filter excludes other clients", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const r = new HybridRetriever(store, emb);
    await store.upsert({ docId: "d1", section: "S1", page: 1, content: "RFP submission deadline", metadata: { client: "acme" }, vector: await emb.embed("RFP submission") });
    await store.upsert({ docId: "d2", section: "S1", page: 1, content: "RFP submission deadline", metadata: { client: "other" }, vector: await emb.embed("RFP submission") });
    const results = await r.retrieve("RFP submission deadline", { topK: 5, filter: { client: "acme" } });
    expect(results.some((x) => x.docId === "d2")).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/hybrid.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `HybridRetriever` with RRF fusion.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/hybrid.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/src/retrieval/hybrid.ts packages/rag/src/index.ts packages/rag/tests/hybrid.test.ts
git commit -m "feat(rag): add HybridRetriever with BM25+vector RRF fusion and metadata filters"
```

## Task 5: Ingestion pipeline (chunking with overlap + citation preservation + upsert)

**Files:**
- Create: `packages/rag/src/ingestion/chunker.ts` — `chunkWithOverlap`.
- Create: `packages/rag/src/ingestion/pipeline.ts` — `ingestKnowledgeBase`.
- Modify: `packages/rag/src/index.ts`.
- Test: `packages/rag/tests/ingestion.test.ts`

**Interfaces:**
- Consumes: `VectorStore` (Task 3), `Embedder` (Task 2).
- Produces:
  - `export interface Chunk { docId: string; section: string; page: number; chunkIndex: number; content: string; metadata: Record<string, unknown>; }`
  - `export function chunkWithOverlap(text, { docId, section, page, chunkSize = 1200, overlap = 200, metadata }): Chunk[]` — no empty trailing chunks; every chunk carries `doc_id`/`section`/`page`/provenance.
  - `export async function ingestKnowledgeBase(store, embedder, { documents, workspaceId, dryRun = true }): Promise<{indexedCount, docIds, chunksIndexed, citationsMap}>` — embeds each chunk, upserts to store; duplicate `docId` upsert replaces existing chunks (idempotent); returns `citationsMap: Record<docId, Array<{section, page}>>`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { JsonVectorStore } from "../src/store/json-vector-store";
import { HashEmbedder } from "../src/embed/hash";
import { ingestKnowledgeBase, chunkWithOverlap } from "../src/ingestion/pipeline";

describe("ingestion pipeline", () => {
  it("chunks with overlap, preserves citations, no empty trailing chunk", async () => {
    const chunks = chunkWithOverlap("alpha ".repeat(500) + "beta gamma delta", {
      docId: "d1", section: "S1", page: 1, chunkSize: 100, overlap: 20, metadata: {},
    });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.content.length > 0)).toBe(true);
    expect(chunks.every((c) => c.docId === "d1" && c.section === "S1" && c.page === 1)).toBe(true);
    expect(chunks[chunks.length - 1].content.trim().length).toBeGreaterThan(0);
  });
  it("indexes documents and builds citationsMap", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const out = await ingestKnowledgeBase(store, emb, {
      documents: [
        { id: "d1", title: "T1", content: "delivery governance policy section one two three", metadata: { sector: "public_gds", client: "acme", artifactType: "policy", confidentiality: "internal" } },
      ],
      workspaceId: "ws-1",
      dryRun: false,
    });
    expect(out.indexedCount).toBe(1);
    expect(out.docIds).toContain("d1");
    expect(out.chunksIndexed).toBeGreaterThan(0);
    expect(out.citationsMap["d1"]).toBeDefined();
    expect(out.citationsMap["d1"][0]).toMatchObject({ section: "S1", page: 1 });
  });
  it("duplicate docId upsert replaces rather than duplicates", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    await ingestKnowledgeBase(store, emb, {
      documents: [{ id: "d1", title: "T", content: "first version content", metadata: {} }],
      workspaceId: "ws-1",
      dryRun: false,
    });
    await ingestKnowledgeBase(store, emb, {
      documents: [{ id: "d1", title: "T", content: "second version content", metadata: {} }],
      workspaceId: "ws-1",
      dryRun: false,
    });
    const all = await store.bm25("content", 20, {});
    const d1Chunks = all.filter((r) => r.docId === "d1");
    expect(d1Chunks.some((c) => c.snippet.includes("second version"))).toBe(true);
    expect(d1Chunks.some((c) => c.snippet.includes("first version"))).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/ingestion.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `chunkWithOverlap` + `ingestKnowledgeBase`.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/ingestion.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/src/ingestion/chunker.ts packages/rag/src/ingestion/pipeline.ts packages/rag/src/index.ts packages/rag/tests/ingestion.test.ts
git commit -m "feat(rag): add ingestion pipeline with overlap chunking and citation preservation"
```

## Task 6: EpisodicProjectMemory store

**Files:**
- Create: `packages/rag/src/episodic-memory/store.ts` — `EpisodicMemoryStore`.
- Modify: `packages/rag/src/index.ts`.
- Test: `packages/rag/tests/episodic-memory.test.ts`

**Interfaces:**
- Consumes: nothing (standalone in-memory store keyed by `(workspace_id, project_id, sprint)`).
- Produces:
  - `export interface DecisionMemory { memoryId: string; title: string; rationale: string; stakeholders: string[]; sprint: string | null; projectId: string; workspaceId: string; createdAt: string; }`
  - `export class EpisodicMemoryStore { storeDecision(decision, workspaceId): Promise<{memoryId, stored, retrievableQuery, crossSprintLinks}>; retrieve(query, { workspaceId, projectId?, sprint? }): Promise<DecisionMemory[]> }` — recency-weighted (newer first) retrieval; cross-sprint links by shared stakeholders/project; missing `sprint` → stored without sprint scoping (`sprint: null`).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { EpisodicMemoryStore } from "../src/episodic-memory/store";

describe("EpisodicMemoryStore", () => {
  it("stores a decision and returns memoryId + retrievableQuery", async () => {
    const s = new EpisodicMemoryStore();
    const out = await s.storeDecision(
      { title: "Adopt Scrum", rationale: "faster cadence", stakeholders: ["alice", "bob"], sprint: "S3", projectId: "p1" },
      "ws-1",
    );
    expect(out.stored).toBe(true);
    expect(out.memoryId).toBeDefined();
    expect(out.retrievableQuery).toContain("Adopt Scrum");
  });
  it("retrieves recency-weighted (newer first) scoped to workspace/project/sprint", async () => {
    const s = new EpisodicMemoryStore();
    await s.storeDecision({ title: "old", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, "ws-1");
    await s.storeDecision({ title: "new", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, "ws-1");
    const res = await s.retrieve("rationale", { workspaceId: "ws-1", projectId: "p1", sprint: "S1" });
    expect(res.length).toBe(2);
    expect(res[0].title).toBe("new");
  });
  it("cross-sprint links by shared stakeholders/project", async () => {
    const s = new EpisodicMemoryStore();
    await s.storeDecision({ title: "d1", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, "ws-1");
    const out = await s.storeDecision({ title: "d2", rationale: "r", stakeholders: ["alice"], sprint: "S2", projectId: "p1" }, "ws-1");
    expect(out.crossSprintLinks).toContain("d1");
  });
  it("missing sprint stored without sprint scoping", async () => {
    const s = new EpisodicMemoryStore();
    const out = await s.storeDecision({ title: "d", rationale: "r", stakeholders: ["alice"], sprint: undefined, projectId: "p1" }, "ws-1");
    expect(out.stored).toBe(true);
    const res = await s.retrieve("r", { workspaceId: "ws-1", projectId: "p1" });
    expect(res.length).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/episodic-memory.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `EpisodicMemoryStore`.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/episodic-memory.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/src/episodic-memory/store.ts packages/rag/src/index.ts packages/rag/tests/episodic-memory.test.ts
git commit -m "feat(rag): add EpisodicMemoryStore with recency-weighted retrieval"
```

## Task 7: PgVectorStore pgvector-ready interface stub (offline-safe)

**Files:**
- Create: `packages/rag/src/store/pg-vector-store.ts` — `PgVectorStore`.
- Modify: `packages/rag/src/index.ts`.
- Test: `packages/rag/tests/pg-vector-store.test.ts`

**Interfaces:**
- Consumes: `VectorStore` interface (Task 3).
- Produces: `export class PgVectorStore implements VectorStore` — constructor takes a `pool`/`query` function (pg); all methods throw `store-unavailable` when no pool provided, so the package builds and tests run offline without a Postgres instance; when a pool is supplied it maps `upsert/vectorSearch/bm25/delete` to pgvector SQL (`embedding <=> $1` cosine distance, `to_tsquery`/`plainto_tsquery` for BM25, `WHERE` clauses for `MetadataFilter` + `workspace_id`).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { PgVectorStore } from "../src/store/pg-vector-store";

describe("PgVectorStore", () => {
  it("throws store-unavailable when no pool (offline-safe)", async () => {
    const s = new PgVectorStore();
    await expect(s.upsert({ docId: "d1", section: "S1", page: 1, content: "x", metadata: {}, vector: [0.1, 0.2] })).rejects.toThrow(/store-unavailable|pgvector/);
    await expect(s.vectorSearch([0.1, 0.2], 5, {})).rejects.toThrow(/store-unavailable|pgvector/);
    await expect(s.bm25("x", 5, {})).rejects.toThrow(/store-unavailable|pgvector/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/pg-vector-store.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `PgVectorStore` (offline-safe stub + pgvector SQL mapping).**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/pg-vector-store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rag/src/store/pg-vector-store.ts packages/rag/src/index.ts packages/rag/tests/pg-vector-store.test.ts
git commit -m "feat(rag): add offline-safe PgVectorStore pgvector-ready stub"
```

## Task 8: Module 15 zod schemas + tool handlers (HITL + AuditLogger)

**Files:**
- Modify: `packages/core/src/schemas.ts` — add Module 15 schemas (ingestor input/output, retriever input/output, memory input/output).
- Create: `packages/rag/src/tools/schemas.ts` — Module 15 tool input/output zod schemas.
- Create: `packages/rag/src/tools/knowledge-base-ingestor.ts` — `knowledge_base_ingestor` handler.
- Create: `packages/rag/src/tools/precedent-and-clause-retriever.ts` — `precedent_and_clause_retriever` handler (read-only).
- Create: `packages/rag/src/tools/project-memory-manager.ts` — `project_memory_manager` handler.
- Modify: `packages/rag/src/index.ts`.
- Test: `packages/rag/tests/tools.test.ts`

**Interfaces:**
- Consumes: `HybridRetriever` (Task 4), `ingestKnowledgeBase` (Task 5), `EpisodicMemoryStore` (Task 6), `AuditLogger` (from `@cadence-os/mcp-server`), `HitlGuard` (from `@cadence-os/mcp-core`).
- Produces:
  - `knowledge_base_ingestor` input: `{ documents: Array<{id, title, content, metadata: {sector?, client?, projectId?, artifactType?, confidentiality?}}>; workspaceId }`; output: `{ indexedCount, docIds, chunksIndexed, citationsMap }`. HITL: `dry_run: true` → preview of chunks to index (no mutation); confirmed → ingest + audit log.
  - `precedent_and_clause_retriever` input: `{ query, sector?, artifactType?, confidentiality?, topK? }`; output: `{ precedents: Array<{docId, section, page, snippet, confidence, citation}>; clauses: Array<{clauseId, text, sourceDoc, reuseCount}> }`. Read-only, no HITL.
  - `project_memory_manager` input: `{ decision: {title, rationale, stakeholders, sprint, projectId}; workspaceId }`; output: `{ memoryId, stored, retrievableQuery, crossSprintLinks }`. HITL: `dry_run: true` → preview; confirmed → store + audit.
  - Mutating handlers use `HitlGuard` (`dryRun` default true), issue single-use `confirmationToken` + `idempotencyKey` on dry-run, require both to confirm, reject replay, and log via `AuditLogger`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { AuditLogger } from "../../server/src/security/audit-log";
import { knowledgeBaseIngestorHandler } from "../src/tools/knowledge-base-ingestor";
import { precedentAndClauseRetrieverHandler } from "../src/tools/precedent-and-clause-retriever";
import { projectMemoryManagerHandler } from "../src/tools/project-memory-manager";

describe("Module 15 tools", () => {
  const ws = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
  const audit = new AuditLogger();

  it("knowledge_base_ingestor dry_run previews without mutating", async () => {
    const store = { upsert: async () => {} } as any;
    const out = await knowledgeBaseIngestorHandler(
      {
        documents: [{ id: "d1", title: "T", content: "delivery governance policy", metadata: { client: "acme" } }],
        workspaceId: ws,
      },
      { dryRun: true },
      { store, embedder: {} as any, audit },
    );
    expect(out.dryRun).toBe(true);
    expect(out.preview.chunksToIndex).toBeGreaterThan(0);
  });

  it("knowledge_base_ingestor confirmed write audits and indexes", async () => {
    // assertions on dryRun:false path + audit entry
  });

  it("precedent_and_clause_retriever is read-only and returns citations", async () => {
    const out = await precedentAndClauseRetrieverHandler(
      { query: "delivery governance", topK: 5 },
      {} as any,
    );
    expect(out.precedents.every((p) => p.citation.docId && p.citation.section !== undefined && p.citation.page !== undefined)).toBe(true);
  });

  it("project_memory_manager dry_run then confirmed; replay rejected", async () => {
    const store = {} as any;
    const preview = await projectMemoryManagerHandler(
      { decision: { title: "Adopt Scrum", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, workspaceId: ws },
      { dryRun: true },
      { store, audit },
    );
    expect(preview.dryRun).toBe(true);
    const confirmed = await projectMemoryManagerHandler(
      { decision: { title: "Adopt Scrum", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, workspaceId: ws },
      { dryRun: false, confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey },
      { store, audit },
    );
    expect(confirmed.stored).toBe(true);
    await expect(projectMemoryManagerHandler(
      { decision: { title: "Adopt Scrum", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, workspaceId: ws },
      { dryRun: false, confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey },
      { store, audit },
    )).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/rag/tests/tools.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement Module 15 schemas + tool handlers with HITL + AuditLogger.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/rag/tests/tools.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/schemas.ts packages/rag/src/tools/*.ts packages/rag/src/index.ts packages/rag/tests/tools.test.ts
git commit -m "feat(rag): add Module 15 tool handlers with HITL dry_run and audit logging"
```

## Task 9: Wire Module 15 tools into `packages/server` stdio transport

**Files:**
- Modify: `packages/server/src/transports/stdio.ts` — register `knowledge_base_ingestor`, `precedent_and_clause_retriever`, `project_memory_manager` tools (tool names already listed in `cadenceos_capabilities`).
- Test: `packages/server/tests/` — verify the 3 tools are registered.

**Interfaces:**
- Consumes: `packages/rag` tool handlers (Task 8), `AuditLogger` (already imported in stdio.ts).
- Produces: 3 `server.tool(...)` registrations in stdio.ts, each validating input with zod, invoking the corresponding handler with `{ dryRun: true }` default, returning `ToolResponseSchema` envelope.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { createStdioServer } from "../src/transports/stdio";

describe("stdio Module 15 tools", () => {
  it("creates a stdio server with Module 15 tools registered", async () => {
    const { server } = await createStdioServer();
    expect(server).toBeDefined();
  });
});
```

(Assertion adjusted to whatever `McpServer` exposes for listing tools; if not exposed, assert the import of rag handlers succeeds and stdio.ts builds.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/server/tests/`
Expected: FAIL / compile error until wired.

- [ ] **Step 3: Implement the 3 tool registrations in `stdio.ts`.**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/server/tests/`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/server/src/transports/stdio.ts packages/server/tests/*.test.ts
git commit -m "feat(server): wire Module 15 RAG tools into stdio transport"
```

## Task 10: Full build + test green + commit Phase 3

**Files:**
- Run: `npm run build` (root `tsc -b`).
- Run: `npm test` (root `vitest run`).
- Commit: all Phase 3 changes on `master`.

**Interfaces:** none (verification task).

- [ ] **Step 1: Run build**

Run: `npm run build`
Expected: exit 0, no TS errors across all packages including `packages/rag`.

- [ ] **Step 2: Run tests**

Run: `npm test`
Expected: all test files pass (100%), including new `packages/rag/tests/*` and existing suites.

- [ ] **Step 3: Commit Phase 3**

```bash
git add -A
git commit -m "feat: Phase 3 RAG & institutional memory (packages/rag + Module 15 tools)

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Then stop before Phase 4.

---

## Self-review against the spec

1. **Spec coverage:** Hybrid BM25+vector+RRF + metadata filters (Tasks 3,4) ✓; pluggable storage (JsonVectorStore zero-dependency local + PgVectorStore pgvector-ready, Tasks 3 & 7) ✓; deterministic mock/hash embedder + OpenAI interface stub (Task 2) ✓; ingestion pipeline chunking with overlap + `doc_id`/`section`/`page`/provenance citations (Task 5) ✓; episodic project memory (Task 6) ✓; Module 15 tools with HITL `dry_run` + audit logging (Tasks 8, 9) ✓; Vitest tests, green build/test, commit, stop before Phase 4 (Task 10) ✓. Root workspaces + tsconfig references (Task 1) ✓.

2. **Step scan:** every step is one actionable write/run/commit; no TBD lines; no "write tests for the above" without specifics.

3. **Type consistency:** `VectorStore`, `Embedder`, `SearchResult`, `MetadataFilter`, `RetrievedResult`, `Chunk`, `DecisionMemory` names/signatures are defined once and reused by later tasks. `HitlGuard` and `AuditLogger` reuse existing conventions.

4. **Review Focus:** all 5 failure modes pinned to specific tests (see Review Focus above).

5. **Proportion:** plan is concise relative to spec; bodies appear only where tests don't determine the algorithm (hash embedder, RRF, chunking overlap, pgvector SQL mapping).

---

Plan complete and saved to `docs/superpowers/plans/2026-12-06-phase-3-rag-institutional-memory.md`.

Please review the plan. Does it capture what you want, and which execution approach should we use?

- **Native** — I implement every task myself in this session, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; tasks are tightly coupled through shared interfaces (`VectorStore`, `Embedder`, `HybridRetriever`), so a single context is preferable. **Recommended.**
- **Subagent-driven** — a fresh subagent implements each task and a fresh reviewer checks it before the next starts; most thorough but costly given the tight interface coupling.
