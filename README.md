# CadenceOS

AI End-to-End Agile, Product, Program & Service Delivery Management — MCP Server & Skill Suite.

> Version 0.1.0 — Phase 9 (Final Milestone): Multi-Tier Evals Suite, Portable Skill SOPs,
> Multi-Agent CLI Packaging, Cloud Deployment Templates, Production Documentation.

## What it is

CadenceOS is a Model Context Protocol (MCP) server that exposes **100 tools across 16
delivery modules** — commercial/bidding, governance/compliance, financials/EVM,
roadmaps/CPM, VSM/lean flow, backlog/discovery, sprint/PI planning, agile execution,
quality/release, ITIL 4/ServiceOps, metrics/DORA/Monte Carlo, executive steering/QBR,
retrospectives, document exporters/diagrams, knowledge base/RAG, and agent
evaluation/guardrails.

Every tool shares a single contract:

- **HITL by default** — call with `dryRun: true` to get a single-use
  `confirmationToken` + `idempotencyKey` and a preview; confirm with
  `dryRun: false` plus both values. Replaying a consumed token/key throws.
- **AuditLogger** on every mutating call — append-only, sha256 hash chain,
  `verifyChain()` to prove integrity.
- **DeliveryProfile adaptation** — output terminology (timebox, planning, review,
  retrospective, daily, artifact, cadence) resolves to the active sector
  (`public_gds`, `private_enterprise`, `global_consulting`, `custom`) and
  methodology (`scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`,
  `msp`, `agilepm`, `itil4`).

## Quickstart

### 1. Install

```bash
npm install
npm run build
```

### 2. Initialize skill bundles

```bash
npx @cadence-os/mcp init
```

This writes native skill/rule bundles for your host:

- **Claude Code**: `.claude/skills/cadenceos/` (`cadenceos.json` + `SKILL.md`)
- **OpenAI Codex**: `AGENTS.md` + `.codex/cadenceos.json`
- **Antigravity**: `.agent/skills/cadenceos/skill.json`
- **MCP config**: `claude_desktop_config.json`, `.mcp.json`

### 3. Run the server

Stdio (CLI mode):

```bash
npx @cadence-os/mcp
```

Streamable HTTP (enterprise mode, `:3000`):

```bash
TRANSPORT=streamable-http node packages/server/dist/transports/streamable-http.js
```

Or with Docker:

```bash
docker compose up -d
```

### 4. Run verification

```bash
npm run build    # TypeScript build (tsc -b)
npm test         # Vitest unit tests (266+ tests)
npm run eval     # 4-tier evals suite (22 tests across tier1–tier4)
```

## 16-module tool matrix

| # | Module | Tools | Focus |
|---|--------|-------|-------|
| 1 | Commercial, Bidding & Pre-Sales | 5 | RFP analysis, compliance matrix, PERT WBS, SOW/contract, change impact |
| 2 | Governance, Public Sector, Compliance | 4 | Charter/PID, GDS/ISO/SOC2 audit, RAID log, comms plan |
| 3 | Financials, Project Costs, Margin & Funding | 4 | Rate cards, EVM (CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI), funding, WSJF/ROI |
| 4 | Product Strategy, Roadmaps & Master Project Planner | 3 | Roadmaps, ART boards, CPM schedule |
| 5 | Value Stream Management & Lean Flow | 3 | VSM, Little's Law, flow optimization |
| 6 | Backlog Engineering & Product Discovery | 3 | Epics→stories, Gherkin BDD, DoR audit |
| 7 | Sprint / PI Planning & Estimation | 4 | Capacity, velocity, story points, PI objectives |
| 8 | Agile Execution & Daily Flow Operations | 4 | Standups, aging WIP, scope creep, PR traceability |
| 9 | Quality, Security, Compliance & Release Readiness | 3 | DoD gate, release notes, deployment risk |
| 10 | ITIL 4 & ServiceOps Bridge | 2 | CAB change classification, incident→problem correlation |
| 11 | Metrics, Monte Carlo Forecasting & DORA | 3 | Flow/DORA metrics, seeded Monte Carlo, DORA tier |
| 12 | Executive Delivery Reporting & Portfolio Governance | 2 | Steering reports (RAG/EVM/RAID), QBR/portfolio rollups |
| 13 | Retrospectives & Continuous Improvement | 2 | Retro prompts (4Ls/Sailboat/Starfish/MadSadGlad), action tracking |
| 14 | Native Document Exporters & Whiteboard/Diagram Engine | 2 | Diagrams, doc export (docx/xlsx/pdf/md/json/csv) |
| 15 | Knowledge Base & RAG | 3 | Hybrid BM25+vector ingest/retrieval, episodic memory |
| 16 | Agent Evaluation, Guardrails & Self-Audit | 2 | Artifact grading vs rubrics, claim/citation verification |

Total: **100 tools** exposed via `stdio` and `Streamable HTTP`.

## Sector & methodology guide

Set `sector` and `methodologies` in a tool's input (or via DeliveryProfile) to
localize terminology:

- **Sectors**: `public_gds` (UK Government Digital Service), `private_enterprise`,
  `global_consulting`, `custom`
- **Methodologies**: `scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`,
  `msp`, `agilepm`, `itil4`

Omit both to default to `private_enterprise` + `scrum`.

Compliance frameworks (Modules 2 & 16): `gds_14_point`, `iso_27001`, `iso_9001`,
`soc2_type_ii`, `wcag_2_2_aa`.

## Custom connector YAML guide

CadenceOS skills are portable MCP tool bundles. To wire a custom host or agent
framework, author a connector YAML referencing the stdio command and the full
tool list:

```yaml
server:
  name: cadenceos
  command: npx
  args: ["@cadence-os/mcp"]
  transport: stdio
modules:
  - id: commercial
    tools:
      - rfp_tender_deconstructor
      - compliance_and_bid_matrix_builder
      - wbs_and_effort_estimator
      - sow_and_contract_generator
      - change_request_impact_analyzer
hitl:
  default: dry_run=true
  confirmationToken: single-use
  idempotencyKey: single-use
  replayRejected: true
audit:
  enabled: true
  hashChain: sha256
```

See `packages/skills/modules/module-XX-*/SKILL.md` for per-module input/output
shapes and worked examples.

## Docker & cloud deployment

- `docker/Dockerfile` — multi-stage Node 22 slim image, non-root user,
  healthcheck, Streamable HTTP on `:3000`.
- `docker/docker-compose.yml` — CadenceOS + PostgreSQL/pgvector + Redis.
- `k8s/cadenceos/` — Namespace, ConfigMap, Secret, Deployment (3 replicas),
  Service (ClusterIP), HorizontalPodAutoscaler (2–10 replicas).

```bash
# Docker
docker build -t cadenceos/mcp-server -f docker/Dockerfile .
docker run -p 3000:3000 cadenceos/mcp-server

# Kubernetes
kubectl apply -f k8s/cadenceos/
```

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system architecture, transport
  modes, HITL guard, AuditLogger hash chain, DeliveryProfile.
- [`docs/CONNECTORS.md`](docs/CONNECTORS.md) — custom connector YAML reference and
  host integration examples (Claude Code, Codex, Antigravity, claude_desktop).

## License

Private — CadenceOS delivery management platform.
