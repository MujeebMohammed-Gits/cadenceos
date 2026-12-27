# Quantitative ML & Mental Models Engine — Design Doc

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a zero-dependency, deterministic, seeded-PRNG Quantitative ML & Decision-Theoretic Mental Models engine to `@cadence-os/mcp-core`, enrich every registered tool response with a backwards-compatible `intelligence` explainability envelope, wire deep ML algorithms into the quantitative/flow/RAG/adapter handlers, and sync every model/tool/count across README.md, docs/, and the GitHub Pages portal (`site/`) with zero hardcoded counts.

**Architecture:** Two-layer design. Layer 1: six pure primitive modules under `packages/core/src/intelligence/` (Bayesian/Kalman, graph topology, anomaly drift, attention retrieval, mental models, explainability), exported from core and added as an optional `intelligence` field on `ToolResponseSchema` so all existing responses remain 100% backwards compatible. Layer 2: a Universal Intelligence Wrapper in `packages/server/src/lib/register-tool.ts` that auto-enriches every registered tool's response using the mental-models + explainability engines (100% coverage, no per-handler boilerplate), plus selective deep wiring of `bayesian-kalman`, `graph-topology`, `anomaly-drift`, `attention-retrieval` into the quantitative/flow/RAG/adapter handlers where domain math already lives. Counts are derived dynamically from the live `stdio.ts`/`register-*.ts` registry — never hardcoded.

**Tech Stack:** TypeScript (Node 22+), Zod (schemas), vitest (unit tests + evals), `tsc -b` composite builds, no new runtime dependencies.

**Spec:** This design doc; derives tool/module/capability inventory from `packages/server/src/transports/stdio.ts` and `packages/server/src/tools/register-*.ts`.

## Global Constraints

- Zero external API dependencies; zero new npm dependencies.
- Seeded PRNG throughout (deterministic reproducibility — same seed ⇒ same output).
- 100% backwards compatible: `intelligence` is optional on `ToolResponse`; existing Zod input/output schemas unchanged.
- No raw RAG stored chunks are modified; delimiter wrapping / enrichment happens only at response boundaries.
- All existing 309+ unit tests and 22 evals must continue to pass (`npm run build && npm test && npm run eval`).
- Build must pass (`tsc -b` composite, dependency order core → skills → server → cli).
- Per `CLAUDE.md`: `dryRun: true` first for any mutating step; regenerate `site/data/capabilities.json` via `node scripts/build-docs-data.js`; commit with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`; push to `origin main` only after all three commands pass 100%.
- Counts (tools, modules, capabilities) derived dynamically from the live registry — no hardcoded or guessed numbers in docs or portal.

## Review Focus (input classes / failure modes most likely to bite)

1. A handler returns a non-Zod-shaped object that the wrapper can't merge `intelligence` into → wrapper must degrade gracefully (return response unchanged, no crash).
2. Cholesky decomposition fails on non-positive-definite correlation matrix → fallback to identity/diagonal correlation, never throw.
3. Isolation Forest / Kalman / Monte Carlo with empty or single-element input → return safe default (empty result / passthrough), never NaN or crash.
4. `intelligence` enrichment mutating a shared response object → always produce a new object, never mutate input.
5. Docs counts drifting from live registry → every count generated from registry at build/doc-gen time, verified against `stdio.ts` tool list.

## Approaches Considered

**Approach 1 — Per-tool enrichment.** Each tool handler builds its own `intelligence` object inline.
- *Trade-off:* maximum per-tool control, but ~52 handwritten enrichment sites, high regression surface, inconsistent shape, easy to forget a tool. Rejected.

**Approach 2 — Post-execution middleware layer.** A separate layer intercepts tool responses after execution and merges `intelligence`.
- *Trade-off:* keeps handlers clean, but harder to type-safely merge into Zod-validated `ToolResponse` and doesn't give handlers access to domain math for deep wiring. Rejected.

**Approach 3 — Universal wrapper in `register-tool.ts` + selective deep wiring (CHOSEN).**
- *Trade-off:* one envelope-construction site gives 100% coverage across every tool with zero per-handler boilerplate; deep ML algorithms are wired directly into the handlers where domain math already lives (Monte Carlo, Flow Metrics, DORA, EVM, WBS/CPM, Bottleneck, RAG, adapters). Envelope is optional so backwards compatibility is automatic. This is the approach.

## Decided How (parts of the how)

- `intelligence` envelope shape: `{ modelsApplied: string[]; mentalModels: string[]; confidenceScore: number; confidenceInterval?: {p10,p50,p85,p95}; featureAttributions: [{factor, weight, impact}]; anomalyAlerts: string[]; calibratedRecommendation: string }`.
- Universal wrapper: `registerTool` wraps each handler so the returned `{content}` JSON text is parsed, `intelligence` merged into a `data.intelligence` or top-level envelope field, and re-serialized; on parse failure it returns the response untouched.
- Deep-wired handlers: `monte_carlo_delivery_forecaster` (Kalman + Cholesky LHS Monte Carlo), `flow_metrics_engine` (Kalman smoothing + CUSUM/EWMA), `dora_and_devops_metrics_aggregator` (CUSUM/EWMA drift), `budget_and_evm_controller` (Kalman on CPI/SPI), `wbs_and_effort_estimator` (PERT + Monte Carlo), `master_project_planner` (graph PageRank/betweenness + Tarjan cycle), `value_stream_mapper`/`bottleneck_and_waste_analyzer` (betweenness centrality), `precedent_and_clause_retriever` (attention + MMR + Ebbinghaus decay), adapter `queryWorkItems` (PageRank × FMEA risk prioritization).
- Cynefin/TOPSIS/FMEA/Second-Order applied in the universal wrapper so every tool surfaces at least Cynefin domain + FMEA-style RPN + confidence.

## What's Left to the Builder

- Write the six primitive modules + tests.
- Extend `ToolResponseSchema` and core barrel exports.
- Implement the universal wrapper in `register-tool.ts`.
- Deep-wire the listed handlers.
- Add `packages/core/tests/intelligence/*.test.ts` covering invariants, determinism, edge cases.
- Add eval cases for `intelligence` explainability outputs.
- Regenerate `site/data/*` and update README.md, docs/ARCHITECTURE.md, docs/COMPLETE_CAPABILITY_MATRIX.md, docs/END_TO_END_WORKFLOWS.md, site/index.html, site/app.js.
- Run build + test + eval, then commit/push.

---

Please review this design doc. Does it capture what you want, and is it approved so I can proceed to the implementation plan (superpowers:writing-plans)?
