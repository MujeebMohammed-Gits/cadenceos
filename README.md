# CadenceOS

<div align="center">

# CadenceOS

**The Open, Agent-Native Delivery Operating System for MCP**

[![npm version](https://img.shields.io/npm/v/@cadence-os/mcp?color=blue)](https://www.npmjs.com/package/@cadence-os/mcp)
[![GitHub Actions CI](https://img.shields.io/github/actions/workflow/status/MujeebMohammed-Gits/cadenceos/.github/workflows/ci.yml?label=CI)](https://github.com/MujeebMohammed-Gits/cadenceos/actions)
[![MIT License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Node.js 22+](https://img.shields.io/badge/node-%3E%3D22-green)](https://nodejs.org)
[![MCP Protocol](https://img.shields.io/badge/MCP-1.0-blue)](https://modelcontextprotocol.io)

</div>

CadenceOS is a Model Context Protocol (MCP) server that exposes **50 tools across 16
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

### 1. Zero-clone install via npx

```bash
npx @cadence-os/mcp init
```

This writes native skill/rule bundles for your host:

- **Claude Code**: `.claude/skills/cadenceos/` (`cadenceos.json` + `SKILL.md`)
- **OpenAI Codex**: `AGENTS.md` + `.codex/cadenceos.json`
- **Antigravity**: `.agent/skills/cadenceos/skill.json`
- **MCP config**: `claude_desktop_config.json`, `.mcp.json`

### 🔌 One-click install via Claude Marketplace

Add CadenceOS directly from Claude's plugin marketplace — no install required:

1. Open Claude → **Customize** → **Add marketplace**.
2. Paste `MujeebMohammed-Gits/cadenceos` into the marketplace field and confirm.
3. Claude discovers `./packages/skills/modules` (all 16 `SKILL.md` files) and registers the `cadenceos` MCP server via `npx -y @cadence-os/mcp`.
4. Start using any of the 50 tools immediately.

### 2. Run the server

**Stdio (CLI mode)** — for Claude Code, Codex, Antigravity:

```bash
npx @cadence-os/mcp
```

**Streamable HTTP (enterprise mode, `:3000`)**:

```bash
TRANSPORT=streamable-http node packages/server/dist/transports/streamable-http.js
```

**Or with Docker Compose**:

```bash
docker compose up -d
```

### 3. Verify

```bash
npm run build    # TypeScript build (tsc -b)
npm test         # Vitest unit tests (266+ tests)
npm run eval     # 4-tier evals suite (22 tests across tier1–tier4)
```

## Architecture

```mermaid
flowchart TD
    subgraph Hosts["Host Agents"]
        CC[Claude Code]
        CX[OpenAI Codex]
        AG[Antigravity]
    end

    subgraph Transports["MCP Transports"]
        STDIO[stdio]
        HTTP[Streamable HTTP]
    end

    subgraph Core["CadenceOS Core"]
        H[Agent Harness]
        DP[DeliveryProfile]
        HITL[HITL dry_run guard]
        AL[SHA-256 AuditLogger]
    end

    subgraph Skills["16 Skill Modules"]
        M1[Commercial & Bidding]
        M2[Governance & Compliance]
        M3[Financials & EVM]
        M4[Roadmaps & CPM]
        M5[VSM & Lean Flow]
        M6[Backlog & Discovery]
        M7[Sprint & PI Planning]
        M8[Agile Execution]
        M9[Quality & Release]
        M10[ITIL 4 & ServiceOps]
        M11[Metrics & Monte Carlo]
        M12[Executive Reporting]
        M13[Retrospectives]
        M14[Exporters & Diagrams]
        M15[RAG & Knowledge Base]
        M16[Evals & Guardrails]
    end

    subgraph Integrations["Integrations"]
        JIRA[Jira]
        ADO[Azure DevOps]
        GH[GitHub]
        ASA[Asana]
        YAML[Custom YAML]
    end

    CC --> STDIO
    CX --> STDIO
    AG --> STDIO
    CC --> HTTP
    CX --> HTTP
    AG --> HTTP

    STDIO --> H
    HTTP --> H

    H --> DP
    H --> HITL
    H --> AL

    DP --> Skills
    HITL --> Skills
    AL --> Skills

    Skills --> Integrations
```

## Real Example Prompts

Copy and paste these into your MCP-connected host:

### UK GDS 14-Point Service Standard Audit

> "Run a GDS 14-point service standard audit on my delivery using `governance_and_compliance_auditor` with sector `public_gds`. Check compliance against `gds_14_point`, `iso_27001`, and `wcag_2_2_aa`, then produce a remediation roadmap with `raid_and_decision_log_manager` for any non-compliant criteria."

### PERT WBS + Earned Value (EVM) + SOW `.docx`/`.xlsx` Export

> "Build a PERT WBS with three-point effort estimates using `wbs_and_effort_estimator`, run full Earned Value Management (CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI) with `budget_and_evm_controller`, generate a sector-tailored SOW with `sow_and_contract_generator`, then export the results to `.docx` and `.xlsx` via `document_exporter`."

### 10,000-Trial Monte Carlo Delivery Forecast + Draw.io Value Stream Map

> "Run a seeded 10,000-trial Monte Carlo delivery forecast with `monte_carlo_delivery_forecaster` for our current backlog, compute flow metrics with `flow_metrics_engine`, generate a Draw.io value stream map with `diagram_and_whiteboard_generator`, and compile a board-ready steering report with `executive_steering_report_generator`."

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

Total: **50 tools** exposed via `stdio` and `Streamable HTTP`
(49 domain tools across 16 modules + 1 core diagnostic tool `cadenceos_capabilities`).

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

[MIT License](LICENSE) — see also [opensource.org/licenses/MIT](https://opensource.org/licenses/MIT).
