# CadenceOS Architecture — v0.2.5

## Overview

CadenceOS is a TypeScript monorepo (npm workspaces) exposing an MCP server over
`stdio` (CLI mode) and `Streamable HTTP` (enterprise mode, `:3000`). It
implements **54 deterministic tools** (49 delivery tools across 16 modules +
1 core diagnostic + 4 tracker bridge tools) across 5 architectural tiers,
each following a shared HITL + AuditLogger + DeliveryProfile contract.

## Monorepo layout

```
packages/
  core                      # @cadence-os/mcp-core — Zod schemas, DeliveryProfile engine, intelligence layer (bayesian-kalman, graph-topology, anomaly-drift, attention-retrieval, mental-models, explainability)
  server                    # @cadence-os/mcp-server — stdio + streamable-http transports, register-tool.ts universal intelligence wrapper
  rag                       # @cadence-os/mcp-rag — JsonVectorStore, HashEmbedder, HybridRetriever
  exporters                 # @cadence-os/mcp-exporters — diagram + document exporters
  skills-commercial         # Modules 1–3 (Commercial, Governance, Financials)
  skills-roadmaps-vsm       # Modules 4–5 (Roadmaps, VSM)
  skills-agile-delivery     # Modules 6–10 (Backlog, Sprint/PI, Execution, Quality, ITIL)
  skills-metrics-reporting  # Modules 11–13 (Metrics/DORA, Executive, Retrospectives)
  skills-evals              # Module 16 (Agent Evaluation, Guardrails)
  skills                    # Portable Skill SOPs (SKILL.md per module)
  cli                       # @cadence-os/mcp-cli — `npx @cadence-os/mcp init`
  observability / adapters / harness
evals/
  tier1-deterministic/      # PERT, EVM, CPM, Little's Law, Monte Carlo, DORA
  tier2-rag/                # Precision@K, Recall@K, MRR, tenant isolation, citation fidelity
  tier3-trajectory/         # HITL adherence, replay rejection, chained tool delegation
  tier4-rubric/             # Deterministic + LLM-as-a-Judge rubric scoring
docker/                     # Dockerfile, docker-compose.yml
k8s/cadenceos/              # Namespace, ConfigMap, Secret, Deployment, Service, HPA
```

## Five-Tier Architecture

```mermaid
flowchart TD
    subgraph Tier1["Tier 1 — AI Hosts & Transports"]
        CC["Claude Code"]
        CX["Claude.ai / Desktop"]
        CD[Cursor]
        OX["OpenAI Codex"]
        VS["VS Code / Windsurf"]
        AG[Antigravity]
        STDIO[stdio]
        HTTP["Streamable HTTP :3000"]
    end

    subgraph Tier2["Tier 2 — Modular MCP Server (@cadence-os/mcp-server)"]
        RC["register-commercial.ts"]
        RG["register-governance.ts"]
        RA["register-agile.ts"]
        RM["register-metrics.ts"]
        RT["register-adapters.ts"]
        RE["register-exporters.ts"]
        CAP[cadenceos_capabilities]
    end

    subgraph Tier3["Tier 3 — Quantitative ML & Mental-Model Intelligence Layer (@cadence-os/mcp-core/intelligence)"]
        BK["Bayesian / Kalman Forecasting"]
        GT["Graph Topology: PageRank, Tarjan SCC, Betweenness"]
        AD["Anomaly & Drift: Isolation Forest, CUSUM, EWMA"]
        AR["Attention-Weighted RAG: Scaled Dot-Product, Ebbinghaus, MMR"]
        MM["Mental Models: TOPSIS, FMEA RPN, Cynefin, Second-Order"]
        IE["Universal IntelligenceEnvelope Explainability"]
    end

    subgraph Tier4["Tier 4 — Enterprise Security & Governance Guardrails"]
        SG["sanitizeUntrusted Prompt-Injection Defense"]
        HE["HitlEnforcer: dryRun + confirmationToken + idempotencyKey"]
        AL["AuditLogger: SHA-256 hash chain, verifyChain()"]
        RBAC["RBAC role gates"]
        DP["DeliveryProfile: 4 sectors × 10 methodologies"]
    end

    subgraph Tier5["Tier 5 — External Bridges & Exporters"]
        JIRA[Jira]
        ADO["Azure DevOps"]
        GH[GitHub]
        ASA[Asana]
        CUSTOM["Custom REST/GraphQL"]
        DOCX[".docx · .xlsx · .pdf · .md · .json · .csv"]
        DIAG["Mermaid · Draw.io · Miro · Mural · Lucidchart · PlantUML"]
    end

    CC --> STDIO & HTTP
    CX --> STDIO & HTTP
    CD --> STDIO & HTTP
    OX --> STDIO & HTTP
    VS --> STDIO & HTTP
    AG --> STDIO & HTTP

    STDIO & HTTP --> RC & RG & RA & RM & RT & RE

    RC & RG & RA & RM & RT & RE --> BK & GT & AD & AR & MM & IE

    HE --> SG & AL & RBAC
    SG --> AL
    DP --> HE & RBAC

    RC --> JIRA & ADO & GH & ASA & CUSTOM
    RE --> DOCX & DIAG
```

## Transport modes

- **stdio** (`packages/server/src/transports/stdio.ts`) — CLI/local mode.
  Registers all 54 tools (`cadenceos_capabilities` + 49 delivery tools +
  4 tracker bridge tools).
- **Streamable HTTP** (`packages/server/src/transports/streamable-http.ts`)
  — enterprise mode on `:3000`. Registers all tools (extended to cover all
  modules at runtime). Requires `MCP_HTTP_AUTH_TOKEN` bearer authentication
  and enforces `MCP_ALLOWED_ORIGINS` CORS.

Both transports share the `AuditLogger` and `CLI_ACTOR = "cli-local"`.

## HITL guard (HitlEnforcer)

Every mutating tool is wrapped in `HitlEnforcer.enforce(guard)`:

1. `dryRun: true` (default) → issues a single-use `confirmationToken` and
   `idempotencyKey` (both `crypto.randomUUID()`), stores them in-memory, returns
   a preview. Nothing is committed.
2. `dryRun: false` → requires both a valid pending token and an unconsumed key;
   consumes (deletes) them on success. Replay of either throws
   `"fresh confirmation token required"` / `"fresh idempotency key required"`.

This guarantees single-use confirmation and idempotency for every mutating
action across all 16 modules.

## AuditLogger

Append-only, immutable log (`packages/server/src/security/audit-log.ts`). Each
entry hashes `timestamp|actor|tool|inputHash|previousHash` with sha256 and
chains via `previousHash`. `verifyChain()` walks entries recomputing the chain;
returns `false` on any tampering. Used on all mutating tools in every module.

## DeliveryProfile

`packages/core/src/delivery-profile.ts` resolves sector/methodology terminology
and compliance rule packs (GDS 14-point, ISO 27001/9001, SOC 2 Type II,
WCAG 2.2 AA). Outputs carry a `terminology` map so the same tool speaks
"Sprint" under scrum, "Stage" under PRINCE2, etc.

## Module ownership

- Module 1 (Commercial): `packages/skills-commercial`
- Module 2 (Governance): `packages/skills-commercial`
- Module 3 (Financials): `packages/skills-commercial`
- Module 4 (Roadmaps): `packages/skills-roadmaps-vsm`
- Module 5 (VSM): `packages/skills-roadmaps-vsm`
- Module 6 (Backlog): `packages/skills-agile-delivery`
- Module 7 (Sprint/PI): `packages/skills-agile-delivery`
- Module 8 (Execution): `packages/skills-agile-delivery`
- Module 9 (Quality/Release): `packages/skills-agile-delivery`
- Module 10 (ITIL): `packages/skills-agile-delivery`
- Module 11 (Metrics/DORA): `packages/skills-metrics-reporting`
- Module 12 (Executive): `packages/skills-metrics-reporting`
- Module 13 (Retro): `packages/skills-metrics-reporting`
- Module 14 (Exporters): `packages/exporters`
- Module 15 (RAG): `packages/rag`
- Module 16 (Eval): `packages/skills-evals` (Phase 9)

## Verification

- `npm run build` — `tsc -b` composite project builds in dependency order
  (core → skills packages → server → cli).
- `npm test` — Vitest unit tests: 365 tests across 83 files (100% pass).
- `npm run eval` — 4-tier evals suite under `evals/`: 31 deterministic evals
  across 5 files (100% pass).

## Security — Prompt Injection Defense

CadenceOS defends against prompt injection and untrusted-data exfiltration
through a centralized sanitizer in `@cadence-os/mcp-core`:

- `packages/core/src/security/prompt-guard.ts` exports `sanitizeUntrusted(input:
  string): { sanitized: string; isSafe: boolean }`. It strips ASCII control
  characters (except `\t`, `\n`, `\r`), zero-width spoofing characters
  (U+200B–U+200F, U+2028–U+202F, U+FEFF), and neutralizes known
  prompt-injection boundary markers — adversarial instruction-override attempts and role-hijacking payloads that try to reset the assistant's role or inject system-level instructions.)
- Sanitized output is wrapped in `<<UNTRUSTED_DATA ...>> ... <<END_UNTRUSTED_DATA>>`
  structured delimiters so host LLMs treat external content strictly as
  untrusted data rather than executable instructions.
- The sanitizer is exported from `packages/core/src/index.ts` and wired into
  two consumption boundaries:
  1. Tracker adapter `queryWorkItems` responses (`packages/adapters/src/factory.ts`)
     — every string field from Jira, Azure DevOps, GitHub, Asana, and custom
     connector results is sanitized before returning to the host LLM.
  2. RAG retrieval snippets (`packages/rag/src/tools/precedent-and-clause-retriever.ts`)
     — retrieved chunk text is sanitized at the response boundary.
- Delimiter wrapping is applied only at the tool/retrieval response boundary,
  never inside raw ingested RAG chunks, so existing chunk-matching/search
  behavior and unit tests are unchanged.
- Unit tests: `packages/core/tests/prompt-guard.test.ts`.

## Intelligence Layer — Quantitative ML & Mental Models

CadenceOS layers a zero-dependency, deterministic, seeded-PRNG Quantitative ML &
Decision-Theoretic Mental Models engine over every tool response. It has two layers:

### Layer 1 — Core primitives (`@cadence-os/mcp-core`)

Six pure modules under `packages/core/src/intelligence/`, exported from the core
barrel:

- **`bayesian-kalman.ts`** — Bayesian Normal-Normal conjugate updater, 1D Kalman
  Filter (predict/update) for smoothing CPI/SPI/velocity/throughput, and a seeded
  Latin Hypercube Monte Carlo engine with Cholesky-correlated task durations.
- **`graph-topology.ts`** — PageRank/eigenvector centrality for blast-radius
  scoring, Tarjan's SCC for circular-dependency detection, Betweenness Centrality
  for bottleneck identification, and Critical Chain buffer sizing.
- **`anomaly-drift.ts`** — Seeded Isolation Forest + Modified MAD Z-score outlier
  detection, plus CUSUM and EWMA drift detectors for DORA/SLA/backlog metrics.
- **`attention-retrieval.ts`** — Scaled dot-product attention weighting, Ebbinghaus
  temporal decay, and Maximal Marginal Relevance (MMR) diversification for RAG
  precedents.
- **`mental-models.ts`** — TOPSIS multi-criteria decision analysis, FMEA Risk
  Priority Number (Severity × Occurrence × Detection), Cynefin domain classifier
  (Clear/Complicated/Complex/Chaotic), and Second-Order Consequence scoring.
- **`explainability.ts`** — `IntelligenceEnvelope` type and `buildIntelligenceEnvelope`
  factory producing the backwards-compatible `intelligence` field on
  `ToolResponse`.

`ToolResponseSchema` gains an optional `intelligence` field — all existing
responses remain 100% backwards compatible.

### Layer 2 — Universal wrapper + deep wiring (`@cadence-os/mcp-server`)

Every tool registered via `registerTool` (`packages/server/src/lib/register-tool.ts`)
is wrapped so its JSON response is enriched with an `intelligence` envelope built
from `cynefinClassifier` + `fmeaRpn` — giving 100% tool coverage with no
per-handler boilerplate. On unparseable responses the wrapper degrades
gracefully (returns the response unchanged).

Deep ML wiring into handlers where domain math already lives:
- `monte_carlo_delivery_forecaster` — Cholesky-correlated Latin Hypercube Monte Carlo
- `flow_metrics_engine` — Kalman smoothing + CUSUM/EWMA drift
- `dora_and_devops_metrics_aggregator` — CUSUM/EWMA drift
- `budget_and_evm_controller` — Kalman smoothing on CPI/SPI
- `wbs_and_effort_estimator` — Monte Carlo cross-check on PERT intervals
- `master_project_planner` — PageRank/betweenness + Tarjan SCC cycle detection
- `value_stream_mapper` / `bottleneck_and_waste_analyzer` — betweenness centrality
- `precedent_and_clause_retriever` — attention + MMR + Ebbinghaus decay
- adapter `queryWorkItems` — PageRank × FMEA risk prioritization

See `SECURITY.md` for the full prompt-injection defense policy and the SBOM /
lockfile integrity supply-chain policy.

## Docker Compose environment

Before running `docker compose -f docker/docker-compose.yml up`, copy
`.env.example` to `.env` and set a real `POSTGRES_PASSWORD`. The compose file
loads credentials via `env_file: [ { path: ../.env, required: false } ]`, so a
missing `.env` is non-fatal but Postgres will use its defaults unless the file
is present.
