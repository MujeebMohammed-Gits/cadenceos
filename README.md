
<div align="center">

<img src="./site/assets/logo-transparent.png" alt="CadenceOS — Agent-Native Operating System • MCP" width="240" />

# CadenceOS

**The Open, Agent-Native Delivery Operating System for MCP** · v0.2.5

[![npm version](https://img.shields.io/npm/v/@cadence-os/mcp?color=blue)](https://www.npmjs.com/package/@cadence-os/mcp)
[![GitHub Actions CI](https://img.shields.io/github/actions/workflow/status/MujeebMohammed-Gits/cadenceos/.github/workflows/ci.yml?label=CI)](https://github.com/MujeebMohammed-Gits/cadenceos/actions)
[![GitHub Security Audit](https://img.shields.io/github/actions/workflow/status/MujeebMohammed-Gits/cadenceos/.github/workflows/security-audit.yml?label=security)](https://github.com/MujeebMohammed-Gits/cadenceos/actions)
[![MIT License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Node.js 22+](https://img.shields.io/badge/node-%3E%3D22-green)](https://nodejs.org)
[![MCP Protocol](https://img.shields.io/badge/MCP-1.0-blue)](https://modelcontextprotocol.io)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.MujeebMohammed--Gits%2Fcadenceos-blue)](https://modelcontextprotocol.io)
[![CadenceOS MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/score.svg)](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos)
[![M8ven Score](https://m8ven.ai/badge/mcp/mujeebmohammed-gits-cadenceos-4cfxnm?v=6b2ca2ed9bc39bfd36e45c6287c50b81)](https://m8ven.ai/mcp/mujeebmohammed-gits-cadenceos-4cfxnm?s=readme)
[![Cadenceos MCP server](https://mcprush.com/badge/cadenceos-mcp/card.svg)](https://mcprush.com/to/cadenceos-mcp?ref=badge)
[![CadenceOS MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/card.svg)](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos)

**🔗 [Live Interactive Portal](https://mujeebmohammed-gits.github.io/cadenceos/) · [▶️ YouTube Walkthrough](https://youtu.be/PrWnQM-cLzc)**

</div>

## 📖 Documentation Portal

**[CadenceOS MCP Documentation Portal](https://mujeebmohammed-gits.github.io/cadenceos/)** — Interactive reference for all modules, deterministic tools, end-to-end workflows, tracker & exporter setup, and enterprise guardrails (HITL, DeliveryProfile, SHA-256 AuditLogger, Quantitative ML & Mental Models intelligence layer). Built from the live tool registry and Zod schemas. Tool/module counts are derived dynamically from the live `stdio.ts`/`register-*.ts` registry via `scripts/build-docs-data.js`.

---

## 🌍 Global Discovery & Installation Channels

CadenceOS is distributed across the world's major MCP and AI agent directories. Pick the channel that matches your host:

| Channel | Entry | Install / Link |
|---------|-------|----------------|
| **npm Registry** | `@cadence-os/mcp` | `npx @cadence-os/mcp init` · [npmjs.com/package/@cadence-os/mcp](https://www.npmjs.com/package/@cadence-os/mcp) |
| **Official MCP Registry** | `io.github.MujeebMohammed-Gits/cadenceos` | [modelcontextprotocol.io](https://modelcontextprotocol.io) |
| **Claude Plugin Marketplace** | `MujeebMohammed-Gits/cadenceos` | Claude → Customize → Add marketplace → paste the entry id |
| **Glama Directory** | `cadenceos` | [glama.ai](https://glama.ai) |
| **GitHub Releases (`v0.2.5`)** | `cadenceos` | [releases/tag/v0.2.5](https://github.com/MujeebMohammed-Gits/cadenceos/releases/tag/v0.2.5) |

CadenceOS is a Model Context Protocol (MCP) server that exposes deterministic tools across delivery modules — commercial/bidding, governance/compliance, financials/EVM, roadmaps/CPM, VSM/lean flow, backlog/discovery, sprint/PI planning, agile execution, quality/release, ITIL 4/ServiceOps, metrics/DORA/Monte Carlo, executive steering/QBR, retrospectives, document exporters/diagrams, knowledge base/RAG, and agent evaluation/guardrails — plus 4 live tracker bridge tools for Jira, Azure DevOps, GitHub, Asana, and custom REST/GraphQL connectors. Counts are derived dynamically from the live registry (`scripts/build-docs-data.js`).

Every tool shares a single contract:

- **HITL by default** — call with `dryRun: true` to get a single-use `confirmationToken` + `idempotencyKey` and a preview; confirm with `dryRun: false` plus both values. Replaying a consumed token/key throws.
- **AuditLogger** on every mutating call — append-only, sha256 hash chain, `verifyChain()` to prove integrity.
- **DeliveryProfile adaptation** — output terminology (timebox, planning, review, retrospective, daily, artifact, cadence) resolves to the active sector (`public_gds`, `private_enterprise`, `global_consulting`, `custom`) and methodology (`scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`).
- **Quantitative ML & Mental Models intelligence layer** — every tool response carries an optional, backwards-compatible `intelligence` explainability envelope (`modelsApplied`, `mentalModels`, `confidenceScore`, `featureAttributions`, `anomalyAlerts`, `calibratedRecommendation`) built from zero-dependency, deterministic, seeded-PRNG primitives in `@cadence-os/mcp-core`: Bayesian/Kalman forecasting, graph topology (PageRank, Tarjan SCC, betweenness), anomaly drift (Isolation Forest, CUSUM, EWMA), attention-weighted retrieval (MMR + Ebbinghaus decay), and mental models (TOPSIS, FMEA RPN, Cynefin, Second-Order). See `docs/ARCHITECTURE.md` for details.

---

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
4. Start using any of the 54 tools immediately.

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
cp .env.example .env   # set a real POSTGRES_PASSWORD in .env before starting
docker compose -f docker/docker-compose.yml up -d
```

### 3. Verify

```bash
npm run build    # TypeScript build (tsc -b)
npm test         # Vitest unit tests (365 tests across 83 files)
npm run eval     # 4-tier evals suite (31 deterministic evals across 5 files)
```

---

## 🖥️ Multi-Client Setup & Configuration Snippets

Copy-paste these into each host to connect the `cadenceos` MCP server.

### Claude Code

```bash
claude mcp add cadenceos -- npx -y @cadence-os/mcp
```

`.mcp.json`:

```json
{
  "mcpServers": {
    "cadenceos": {
      "command": "npx",
      "args": ["-y", "@cadence-os/mcp"]
    }
  }
}
```

Or use the Claude Marketplace one-click install: Customize → Add marketplace → paste `MujeebMohammed-Gits/cadenceos`.

### OpenAI Codex

`~/.codex/config.toml`:

```toml
[mcp_servers.cadenceos]
command = "npx"
args = ["-y", "@cadence-os/mcp"]
```

Then reference CadenceOS skills in `AGENTS.md` and run tools through Codex's MCP tool-calling loop.

### Cursor

`.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "cadenceos": {
      "command": "npx",
      "args": ["-y", "@cadence-os/mcp"]
    }
  }
}
```

### Antigravity & Windsurf

`mcp_config.json`:

```json
{
  "mcpServers": {
    "cadenceos": {
      "command": "npx",
      "args": ["-y", "@cadence-os/mcp"]
    }
  }
}
```

Antigravity also accepts native skill bundles at `.agent/skills/cadenceos/skill.json` (written by `npx @cadence-os/mcp init`).

### Claude Desktop

`claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "cadenceos": {
      "command": "npx",
      "args": ["-y", "@cadence-os/mcp"]
    }
  }
}
```

Restart Claude Desktop, then invoke any CadenceOS tool from a chat.

---

## 🧩 End-to-End Multi-Tool Workflow Snippets

Each workflow chains multiple CadenceOS tools through the shared HITL contract: call with `dryRun: true`, capture the single-use `confirmationToken` + `idempotencyKey`, confirm with `dryRun: false`, then export to `.docx` / `.xlsx` / `.drawio` via `document_exporter`.

### 1. Public Sector (UK GDS) Discovery-to-Alpha Assurance

Tools: `governance_and_compliance_auditor` → `raid_and_decision_log_manager` → `document_exporter` (`.docx`)

> "Run a GDS 14-point service standard audit on my delivery using `governance_and_compliance_auditor` with sector `public_gds`. Check compliance against `gds_14_point`, `iso_27001`, and `wcag_2_2_aa`, then produce a remediation roadmap with `raid_and_decision_log_manager` for any non-compliant criteria, and export the full assurance pack to `.docx` via `document_exporter`."

Flow: audit → log non-compliant criteria as RAID items → export remediation roadmap as `.docx`.

### 2. Commercial Bid, PERT WBS & Earned Value (EVM) Pack

Tools: `rfp_tender_deconstructor` → `wbs_and_effort_estimator` → `budget_and_evm_controller` → `sow_and_contract_generator` → `document_exporter` (`.xlsx`)

> "Deconstruct the tender with `rfp_tender_deconstructor`, build a PERT WBS with three-point effort estimates using `wbs_and_effort_estimator`, run full Earned Value Management (CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI) with `budget_and_evm_controller`, generate a sector-tailored SOW with `sow_and_contract_generator`, then export the results to `.xlsx` via `document_exporter`."

Flow: RFP requirements → WBS + effort ranges → EVM health + forecast → SOW → `.xlsx` bid pack.

### 3. Value Stream Mapping & 10,000-Trial Monte Carlo Forecast

Tools: `value_stream_mapper` → `bottleneck_and_waste_analyzer` → `monte_carlo_delivery_forecaster` → `diagram_and_whiteboard_generator` (`.drawio`)

> "Run a seeded 10,000-trial Monte Carlo delivery forecast with `monte_carlo_delivery_forecaster` for our current backlog, compute flow metrics with `flow_metrics_engine`, generate a Draw.io value stream map with `diagram_and_whiteboard_generator`, and compile a board-ready steering report with `executive_steering_report_generator`."

Flow: VSM map → bottleneck/waste classification → Monte Carlo completion-date forecast → `.drawio` map + steering report.

### 4. Sprint Planning, BDD & Release Readiness Gate

Tools: `team_capacity_and_roster_calculator` → `epic_and_story_decomposer` → `acceptance_criteria_and_bdd_writer` → `dod_and_gate_compliance_verifier`

> "Compute net sprint capacity with `team_capacity_and_roster_calculator`, decompose the PRD into vertical-sliced user stories with `epic_and_story_decomposer`, write strict Gherkin acceptance criteria with `acceptance_criteria_and_bdd_writer`, then verify the Definition of Done gate with `dod_and_gate_compliance_verifier` before release."

Flow: capacity → story decomposition → BDD/AC → DoD release gate.

---

## 🛠️ Complete 54-Tool Reference Catalog

The full catalog below lists every MCP tool exactly as registered in `packages/server/src/transports/stdio.ts`, grouped by Module 1–16 plus the core diagnostic. Each entry shows the exact tool ID, what it does, and a concise invocation example.

<details>
<summary>Core Diagnostic — <code>cadenceos_capabilities</code> (1 tool)</summary>

**`cadenceos_capabilities`** — Returns CadenceOS server capabilities, transport mode, and supported modules.
> Example: `cadenceos_capabilities` — discover server metadata (transport: stdio, version 0.2.5) and the full list of supported modules before calling other tools.

</details>

<details>
<summary>Module 1 — Commercial, Bidding & Pre-Sales (5 tools)</summary>

**`rfp_tender_deconstructor`** — Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text (HITL dry_run).
> Example: deconstruct a UK government tender PDF into structured requirement rows with deadlines.

**`compliance_and_bid_matrix_builder`** — Maps RFP requirements to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation (HITL dry_run).
> Example: build a bid compliance matrix and emit a GO/NO-GO callout.

**`wbs_and_effort_estimator`** — Bottom-up WBS with three-point PERT effort, standard deviation and P50/P85/P95 confidence intervals (HITL dry_run).
> Example: produce a PERT WBS with effort ranges for a cloud migration program.

**`sow_and_contract_generator`** — Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control (HITL dry_run).
> Example: generate a `public_gds`-tailored SOW for a digital service with milestones.

**`change_request_impact_analyzer`** — Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost (HITL dry_run).
> Example: analyze a mid-build scope change's cost and schedule impact against the SOW baseline.

</details>

<details>
<summary>Module 2 — Governance, Public Sector, Compliance (4 tools)</summary>

**`project_and_team_charter_generator`** — Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix (HITL dry_run).
> Example: draft a PRINCE2 PID with a RACI matrix for a new initiative.

**`governance_and_compliance_auditor`** — Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA (HITL dry_run).
> Example: run a GDS 14-point service standard audit with sector `public_gds`.

**`raid_and_decision_log_manager`** — RAID log with probability × impact scoring, mitigation playbooks and ADR list (HITL dry_run).
> Example: maintain a RAID log with scored risks, mitigations, and linked ADRs.

**`stakeholder_and_comms_planner`** — Power/Interest matrix and communication cadence plan with RACI overlap flags (HITL dry_run).
> Example: produce a comms cadence plan for executive and delivery stakeholders with RACI overlap flags.

</details>

<details>
<summary>Module 3 — Financials, Project Costs, Margin & Funding (4 tools)</summary>

**`ratecard_and_resource_cost_modeler`** — Blended rate, role cost model, monthly burn and gross-margin quote (HITL dry_run).
> Example: model monthly burn and gross margin for a 6-squad delivery program.

**`budget_and_evm_controller`** — Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status (HITL dry_run).
> Example: compute EVM health (CPI/SPI) and forecast Estimate at Completion (EAC).

**`funding_and_milestone_billing_planner`** — CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls (HITL dry_run).
> Example: lay out CapEx funding tranches tied to milestone gates with spend controls.

**`cost_of_delay_and_roi_calculator`** — WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator (HITL dry_run).
> Example: rank a portfolio of initiatives by WSJF and cost of delay.

</details>

<details>
<summary>Module 4 — Product Strategy, Roadmaps & Master Project Planner (3 tools)</summary>

**`product_roadmap_builder`** — Outcome-based Now/Next/Later roadmaps aligned to strategic themes & OKRs (HITL dry_run).
> Example: build a Now/Next/Later roadmap for Q3 OKRs.

**`team_and_art_roadmap_planner`** — Multi-squad / SAFe ART Program Board swimlanes with cross-team dependencies and capacity bottleneck detection (HITL dry_run).
> Example: lay out an ART Program Board with dependency swimlanes for a PI.

**`master_project_planner`** — Deterministic CPM forward/backward pass (ES/EF/LS/LF, floats, critical path), cycle detection, baseline variance, and crashing/fast-tracking compression (HITL dry_run).
> Example: run a CPM schedule showing the critical path and total float for each activity.

</details>

<details>
<summary>Module 5 — Value Stream Management & Lean Flow (3 tools)</summary>

**`value_stream_mapper`** — Idea-to-production value stream map: total process/lead time, rolled %C&A, and flow efficiency PT/LT (HITL dry_run).
> Example: map idea-to-production lead time and rolled % complete & accurate.

**`bottleneck_and_waste_analyzer`** — Little's Law constraint analysis with queue/rework waste classification and recommended WIP limits (HITL dry_run).
> Example: classify rework waste and set recommended WIP limits via Little's Law.

**`flow_efficiency_optimizer`** — Simulates queue reduction, rework elimination, and batch-size improvements to forecast lead-time savings (HITL dry_run).
> Example: forecast lead-time savings from halving the average batch size.

</details>

<details>
<summary>Module 6 — Backlog Engineering & Product Discovery (3 tools)</summary>

**`epic_and_story_decomposer`** — Breaks Initiatives/PRDs/SOW deliverables into Epics → Features → Vertical-Sliced User Stories → Subtasks (MoSCoW / XP) (HITL dry_run).
> Example: decompose a PRD into vertical-sliced user stories with MoSCoW prioritization.

**`acceptance_criteria_and_bdd_writer`** — Generates strict Gherkin Given/When/Then scenarios, negative/edge cases, and NFRs for security, performance, and WCAG 2.2 (HITL dry_run).
> Example: write Gherkin scenarios plus negative and edge cases for a checkout user story.

**`backlog_hygiene_and_readiness_auditor`** — Enforces Definition of Ready, flags stale items, missing estimates, orphan tasks, and duplicates (HITL dry_run).
> Example: audit the backlog for DoR compliance and surface stale or orphaned items.

</details>

<details>
<summary>Module 7 — Sprint / PI Planning & Estimation (4 tools)</summary>

**`team_capacity_and_roster_calculator`** — Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor, BAU tax, and onboarding ramp-up (HITL dry_run).
> Example: compute net PI capacity for an 8-person squad with PTO and BAU tax.

**`velocity_and_predictability_analyzer`** — Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion reliability %, and forecast range (HITL dry_run).
> Example: analyze rolling velocity and produce a forecast range for the next sprint.

**`story_point_and_complexity_calibrator`** — Anchors candidate stories against historical reference baselines to flag estimation drift (HITL dry_run).
> Example: calibrate a candidate story's points against historical reference baselines.

**`sprint_and_pi_plan_synthesizer`** — Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to milestone plans and net capacity (HITL dry_run).
> Example: draft PI Objectives for the upcoming PI aligned to milestone plans.

</details>

<details>
<summary>Module 8 — Agile Execution & Daily Flow Operations (4 tools)</summary>

**`daily_standup_and_async_check_in_synthesizer`** — Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into blocker-first standup updates (HITL dry_run).
> Example: synthesize a blocker-first standup update from open PRs and ticket transitions.

**`aging_wip_and_blocker_detector`** — Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers (HITL dry_run).
> Example: flag WIP items past their cycle-time SLA and unacknowledged blockers.

**`scope_creep_and_churn_guard`** — Tracks mid-sprint scope additions, removals, and point re-estimates against sprint commitment baselines (HITL dry_run).
> Example: detect mid-sprint scope creep and point churn versus the sprint commitment baseline.

**`pr_to_workitem_traceability_auditor`** — Verifies commits/PRs link to valid work items and approved Epic/SOW scope (HITL dry_run).
> Example: audit that every merged PR in the sprint traces to an approved work item.

</details>

<details>
<summary>Module 9 — Quality, Security, Compliance & Release Readiness (3 tools)</summary>

**`dod_and_gate_compliance_verifier`** — Verifies Definition of Done: automated tests, peer review approvals, SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation (HITL dry_run).
> Example: verify the DoD gate (tests, reviews, SAST/DAST, evidence) before a release.

**`release_notes_and_changelog_generator`** — Synthesizes merged PRs and completed tickets into technical changelogs, ops notes, and customer/citizen-facing release notes (HITL dry_run).
> Example: generate citizen-facing release notes from the last two weeks of merged PRs.

**`deployment_risk_and_readiness_scorer`** — Scores release risk by diff size, critical module churn, test coverage delta, and rollback readiness (HITL dry_run).
> Example: score release risk ahead of a production deploy and recommend go/no-go.

</details>

<details>
<summary>Module 10 — ITIL 4 & ServiceOps Bridge (2 tools)</summary>

**`change_enablement_and_cab_assessor`** — Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness, blast radius, and backout plans (HITL dry_run).
> Example: classify a proposed change as Standard / Normal / Emergency for CAB review.

**`incident_and_problem_flow_correlator`** — Correlates production incidents/problems back to backlog technical debt items, root-cause trends, and DORA MTTR/CFR impact (HITL dry_run).
> Example: correlate a P1 incident to related tech-debt items and MTTR impact.

</details>

<details>
<summary>Module 11 — Metrics, Monte Carlo Forecasting & DORA (3 tools)</summary>

**`flow_metrics_engine`** — Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP count, Flow Efficiency, and Aging WIP (HITL dry_run).
> Example: compute cycle-time percentiles and aging WIP for the current board.

**`monte_carlo_delivery_forecaster`** — Runs seeded 10,000-trial throughput simulations for completion-date and throughput forecasting with cold-start fallback (HITL dry_run).
> Example: run a seeded 10,000-trial completion-date forecast for the current backlog.

**`dora_and_devops_metrics_aggregator`** — Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR and DORA Elite/High/Medium/Low tier (HITL dry_run).
> Example: compute the team's DORA tier and Change Failure Rate.

</details>

<details>
<summary>Module 12 — Executive Delivery Reporting & Portfolio Governance (2 tools)</summary>

**`executive_steering_report_generator`** — Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status, PRINCE2 Highlight Report, milestone burnup, EVM health, Top RAIDs and Decisions Needed (HITL dry_run).
> Example: compile a board steering report with RAG status and top RAIDs.

**`qbr_and_portfolio_rollup_synthesizer`** — Aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn into QBR / Portfolio rollups (HITL dry_run).
> Example: synthesize a quarterly business review portfolio rollup across squads.

</details>

<details>
<summary>Module 13 — Retrospectives & Continuous Improvement (2 tools)</summary>

**`retro_evidence_and_sentiment_gatherer`** — Synthesizes objective sprint evidence into structured prompts for 4Ls, Sailboat, Starfish and Mad/Sad/Glad retrospectives (HITL dry_run).
> Example: gather objective sprint evidence to seed a 4Ls retrospective.

**`retro_action_accountability_tracker`** — Tracks retrospective improvement commitments across sprints and measures subsequent flow/DORA improvement (HITL dry_run).
> Example: track retro action items and measure resulting DORA improvement across sprints.

</details>

<details>
<summary>Module 14 — Document Exporters & Diagrams (2 tools)</summary>

**`diagram_and_whiteboard_generator`** — Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.
> Example: generate a Draw.io value-stream map from the current backlog flow.

**`document_exporter`** — Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.
> Example: export the EVM pack to `.xlsx` after confirming with `dryRun: false`.

</details>

<details>
<summary>Module 15 — Knowledge Base & RAG (3 tools)</summary>

**`knowledge_base_ingestor`** — Ingests delivery knowledge documents into the RAG index with citation preservation (HITL dry_run).
> Example: ingest a past SOW and its compliance review so later queries can cite it by source.

**`precedent_and_clause_retriever`** — Retrieves precedents and clauses via hybrid BM25+vector search with citations.
> Example: find the "termination for convenience" clause across previous SOWs with source citations.

**`project_memory_manager`** — Stores cross-sprint project memory decisions with recency-weighted retrieval (HITL dry_run).
> Example: record a key architecture decision and retrieve it again next sprint with recency weighting.

</details>

<details>
<summary>Module 16 — Agent Evaluation, Guardrails & Self-Audit (2 tools)</summary>

**`artifact_quality_and_compliance_evaluator`** — Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists (HITL dry_run).
> Example: grade a generated SOW against the `gds_14_point` rubric and completeness checklist.

**`hallucination_and_citation_verifier`** — Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims (HITL dry_run).
> Example: verify financial figures and citations in a steering report against source tool outputs.

</details>

Total: **54 deterministic tools** exposed via `stdio` and `Streamable HTTP` (49 delivery tools across 16 modules + 1 core diagnostic + 4 live tracker bridge tools for Jira, Azure DevOps, GitHub, Asana, and custom REST/GraphQL connectors).

---

## Architecture

```mermaid
flowchart TD
    subgraph Tier1["Tier 1 — AI Hosts & Transports"]
        CC[Claude Code]
        CX[Claude.ai / Desktop]
        CD[Cursor]
        OX[OpenAI Codex]
        VS[VS Code / Windsurf]
        AG[Antigravity]
        STDIO[stdio]
        HTTP[Streamable HTTP :3000]
    end

    subgraph Tier2["Tier 2 — Modular MCP Server (@cadence-os/mcp-server)"]
        RC[register-commercial.ts]
        RG[register-governance.ts]
        RA[register-agile.ts]
        RM[register-metrics.ts]
        RT[register-adapters.ts]
        RE[register-exporters.ts]
        CAP[cadenceos_capabilities]
    end

    subgraph Tier3["Tier 3 — Quantitative ML & Mental-Model Intelligence Layer (@cadence-os/mcp-core/intelligence)"]
        BK[Bayesian / Kalman Forecasting]
        GT[Graph Topology: PageRank, Tarjan SCC, Betweenness]
        AD[Anomaly & Drift: Isolation Forest, CUSUM, EWMA]
        AR[Attention-Weighted RAG: Scaled Dot-Product, Ebbinghaus, MMR]
        MM[Mental Models: TOPSIS, FMEA RPN, Cynefin, Second-Order]
        IE[Universal IntelligenceEnvelope Explainability]
    end

    subgraph Tier4["Tier 4 — Enterprise Security & Governance Guardrails"]
        SG[sanitizeUntrusted Prompt-Injection Defense]
        HE[HitlEnforcer: dryRun + single-use confirmationToken + idempotencyKey]
        AL[AuditLogger: append-only SHA-256 hash chain, verifyChain()]
        RBAC[RBAC role gates]
        DP[DeliveryProfile: 4 sectors × 10 methodologies]
    end

    subgraph Tier5["Tier 5 — External Bridges & Exporters"]
        JIRA[Jira]
        ADO[Azure DevOps]
        GH[GitHub]
        ASA[Asana]
        CUSTOM[Custom REST/GraphQL]
        DOCX[.docx · .xlsx · .pdf · .md · .json · .csv]
        DIAG[Mermaid · Draw.io · Miro · Mural · Lucidchart · PlantUML]
    end

    CC --> STDIO
    CX --> STDIO
    CD --> STDIO
    OX --> STDIO
    VS --> STDIO
    AG --> STDIO
    CC --> HTTP
    CX --> HTTP
    CD --> HTTP
    OX --> HTTP
    VS --> HTTP
    AG --> HTTP

    STDIO --> RC
    STDIO --> RG
    STDIO --> RA
    STDIO --> RM
    STDIO --> RT
    STDIO --> RE
    HTTP --> RC
    HTTP --> RG
    HTTP --> RA
    HTTP --> RM
    HTTP --> RT
    HTTP --> RE

    RC --> BK
    RC --> GT
    RC --> AD
    RC --> AR
    RC --> MM
    RC --> IE

    RG --> BK
    RG --> GT
    RG --> AD
    RG --> AR
    RG --> MM
    RG --> IE

    RA --> BK
    RA --> GT
    RA --> AD
    RA --> AR
    RA --> MM
    RA --> IE

    RM --> BK
    RM --> GT
    RM --> AD
    RM --> AR
    RM --> MM
    RM --> IE

    RT --> BK
    RT --> GT
    RT --> AD
    RT --> AR
    RT --> MM
    RT --> IE

    RE --> BK
    RE --> GT
    RE --> AD
    RE --> AR
    RE --> MM
    RE --> IE

    HE --> SG
    HE --> AL
    HE --> RBAC
    SG --> AL
    DP --> HE
    DP --> RBAC

    RC --> JIRA
    RC --> ADO
    RC --> GH
    RC --> ASA
    RC --> CUSTOM
    RE --> DOCX
    RE --> DIAG
```



## Quantitative ML & Decision-Theoretic Mental Models Reference

Every tool response carries an optional, backwards-compatible `intelligence` explainability envelope built from zero-dependency, deterministic, seeded-PRNG primitives in `@cadence-os/mcp-core`:

| Primitive | Algorithms | Delivery Modules Using It |
|-----------|-----------|---------------------------|
| `bayesian-kalman.ts` | Bayesian Normal-Normal conjugate update, 1D Kalman Filter (predict/update), seeded Cholesky-correlated Latin Hypercube Monte Carlo | `budget_and_evm_controller` (Kalman on CPI/SPI), `monte_carlo_delivery_forecaster` (Monte Carlo), `wbs_and_effort_estimator` (Monte Carlo cross-check on PERT) |
| `graph-topology.ts` | PageRank / eigenvector centrality, Tarjan SCC cycle detection, Betweenness Centrality, Critical Chain buffer sizing | `master_project_planner` (PageRank/betweenness + Tarjan SCC), `value_stream_mapper` / `bottleneck_and_waste_analyzer` (betweenness), `tracker_query_work_items` (PageRank × FMEA risk prioritization) |
| `anomaly-drift.ts` | Seeded Isolation Forest, Modified MAD Z-score, CUSUM drift, EWMA drift | `flow_metrics_engine` (Kalman smoothing + CUSUM/EWMA), `dora_and_devops_metrics_aggregator` (CUSUM/EWMA) |
| `attention-retrieval.ts` | Scaled dot-product attention weighting, Ebbinghaus temporal decay, Maximal Marginal Relevance (MMR) diversification | `precedent_and_clause_retriever` (attention + MMR + Ebbinghaus decay) |
| `mental-models.ts` | TOPSIS multi-criteria decision analysis, FMEA RPN (Severity × Occurrence × Detection), Cynefin domain classifier (Clear/Complicated/Complex/Chaotic), Second-Order Consequence scoring | Universal wrapper (cynefinClassifier + fmeaRpn on every response), `adapter queryWorkItems` (PageRank × FMEA) |
| `explainability.ts` | `IntelligenceEnvelope` type + `buildIntelligenceEnvelope` factory | All 54 tools via universal wrapper in `register-tool.ts` |

The `ToolResponseSchema` gains an optional `intelligence` field (`modelsApplied`, `mentalModels`, `confidenceScore`, `featureAttributions`, `anomalyAlerts`, `calibratedRecommendation`) — all existing responses remain 100% backwards compatible.

## Sector & methodology guide

Set `sector` and `methodologies` in a tool's input (or via DeliveryProfile) to localize terminology:

- **Sectors**: `public_gds` (UK Government Digital Service), `private_enterprise`, `global_consulting`, `custom`
- **Methodologies**: `scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`

Omit both to default to `private_enterprise` + `scrum`.

Compliance frameworks (Modules 2 & 16): `gds_14_point`, `iso_27001`, `iso_9001`, `soc2_type_ii`, `wcag_2_2_aa`.

## Custom connector YAML guide

CadenceOS skills are portable MCP tool bundles. To wire a custom host or agent framework, author a connector YAML referencing the stdio command and the full tool list:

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

See `packages/skills/modules/module-XX-*/SKILL.md` for per-module input/output shapes and worked examples.

## Environment Variables — Tracker Adapters

Copy `.env.example` to `.env` and fill in real values. CadenceOS instantiates an adapter only when its credentials are present; with no credentials set, `MockSandbox` is used so local dry-runs always work.

| Variable | Adapter | Required | Description |
|----------|---------|----------|-------------|
| `JIRA_BASE_URL` | Jira | Yes | Base URL, e.g. `https://{site}.atlassian.net/rest/api/3` |
| `JIRA_EMAIL` | Jira | With `JIRA_API_TOKEN` | Atlassian account email for Basic auth |
| `JIRA_API_TOKEN` | Jira | With `JIRA_EMAIL` | Atlassian API token |
| `JIRA_TOKEN` | Jira | Alternative to email+token | Bearer token |
| `AZDO_ORG_URL` | Azure DevOps | Yes | `https://dev.azure.com/{org}` |
| `AZDO_PROJECT` | Azure DevOps | No | Default project (defaults to `default`) |
| `AZDO_PAT` | Azure DevOps | Yes | Personal access token |
| `GITHUB_TOKEN` | GitHub | Yes | GitHub personal access token |
| `GITHUB_OWNER` | GitHub | No | Default owner/org (defaults to `owner`) |
| `GITHUB_BASE_URL` | GitHub | No | GitHub Enterprise base URL (defaults to `https://api.github.com`) |
| `ASANA_TOKEN` | Asana | Yes | Asana personal access token |
| `ASANA_WORKSPACE_GID` | Asana | No | Default workspace GID |
| `ASANA_BASE_URL` | Asana | No | Base URL (defaults to `https://app.asana.com/api/1.0`) |
| `CADENCEOS_CUSTOM_CONNECTORS` | Custom | No | Comma-separated paths to ConnectorSpec JSON files |

## Docker & cloud deployment

- `docker/Dockerfile` — multi-stage Node 22 slim image, non-root user, healthcheck, Streamable HTTP on `:3000`.
- `docker/docker-compose.yml` — CadenceOS + PostgreSQL/pgvector + Redis.
- `k8s/cadenceos/` — Namespace, ConfigMap, Secret, Deployment (3 replicas), Service (ClusterIP), HorizontalPodAutoscaler (2–10 replicas).

```bash
# Docker
docker build -t cadenceos/mcp-server -f docker/Dockerfile .
docker run -p 3000:3000 cadenceos/mcp-server

# Docker Compose (Postgres/Redis stack)
cp .env.example .env   # set a real POSTGRES_PASSWORD in .env before starting
docker compose -f docker/docker-compose.yml up -d

# Kubernetes
kubectl apply -f k8s/cadenceos/
```

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system architecture, transport modes, HITL guard, AuditLogger hash chain, DeliveryProfile.
- [`docs/CONNECTORS.md`](docs/CONNECTORS.md) — custom connector YAML reference and host integration examples (Claude Code, Codex, Antigravity, claude_desktop).
- [`docs/COMPLETE_CAPABILITY_MATRIX.md`](docs/COMPLETE_CAPABILITY_MATRIX.md) — complete inventory of all 16 modules, every MCP tool with Zod input/output schemas, tracker bridges, exporters, and enterprise guardrails (HITL, DeliveryProfile, SHA-256 AuditLogger).
- [`docs/END_TO_END_WORKFLOWS.md`](docs/END_TO_END_WORKFLOWS.md) — 6 chained end-to-end workflows (RFP-to-contract, GDS assurance, tracker execution, portfolio forecasting, whiteboard blueprinting, ITIL change governance) with exact tool sequences, copy-pasteable prompts, and verification checklists.

## License

[MIT License](LICENSE) — see also [opensource.org/licenses/MIT](https://opensource.org/licenses/MIT).
