window.__docsBundle = {
  "generatedAt": "2026-12-27T21:02:09.925Z",
  "docs": [
    {
      "id": "readme",
      "title": "CadenceOS README",
      "source": "C:\\AI Projects\\cadenceos/README.md",
      "content": "\r\n<div align=\"center\">\r\n\r\n<img src=\"./site/assets/logo-transparent.png\" alt=\"CadenceOS — Agent-Native Operating System • MCP\" width=\"240\" />\r\n\r\n# CadenceOS\r\n\r\n**The Open, Agent-Native Delivery Operating System for MCP** · v0.2.5\r\n\r\n[![npm version](https://img.shields.io/npm/v/@cadence-os/mcp?color=blue)](https://www.npmjs.com/package/@cadence-os/mcp)\r\n[![GitHub Actions CI](https://img.shields.io/github/actions/workflow/status/MujeebMohammed-Gits/cadenceos/.github/workflows/ci.yml?label=CI)](https://github.com/MujeebMohammed-Gits/cadenceos/actions)\r\n[![GitHub Security Audit](https://img.shields.io/github/actions/workflow/status/MujeebMohammed-Gits/cadenceos/.github/workflows/security-audit.yml?label=security)](https://github.com/MujeebMohammed-Gits/cadenceos/actions)\r\n[![MIT License](https://img.shields.io/badge/license-MIT-green)](LICENSE)\r\n[![Node.js 22+](https://img.shields.io/badge/node-%3E%3D22-green)](https://nodejs.org)\r\n[![MCP Protocol](https://img.shields.io/badge/MCP-1.0-blue)](https://modelcontextprotocol.io)\r\n[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.MujeebMohammed--Gits%2Fcadenceos-blue)](https://modelcontextprotocol.io)\r\n[![CadenceOS MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/score.svg)](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos)\r\n[![M8ven Score](https://m8ven.ai/badge/mcp/mujeebmohammed-gits-cadenceos-4cfxnm?v=6b2ca2ed9bc39bfd36e45c6287c50b81)](https://m8ven.ai/mcp/mujeebmohammed-gits-cadenceos-4cfxnm?s=readme)\r\n[![Cadenceos MCP server](https://mcprush.com/badge/cadenceos-mcp/card.svg)](https://mcprush.com/to/cadenceos-mcp?ref=badge)\r\n[![CadenceOS MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/card.svg)](https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos)\r\n\r\n**🔗 [Live Interactive Portal](https://mujeebmohammed-gits.github.io/cadenceos/) · [▶️ YouTube Walkthrough](https://youtu.be/PrWnQM-cLzc)**\r\n\r\n</div>\r\n\r\n## 📖 Documentation Portal\r\n\r\n**[CadenceOS MCP Documentation Portal](https://mujeebmohammed-gits.github.io/cadenceos/)** — Interactive reference for all modules, deterministic tools, end-to-end workflows, tracker & exporter setup, and enterprise guardrails (HITL, DeliveryProfile, SHA-256 AuditLogger, Quantitative ML & Mental Models intelligence layer). Built from the live tool registry and Zod schemas. Tool/module counts are derived dynamically from the live `stdio.ts`/`register-*.ts` registry via `scripts/build-docs-data.js`.\r\n\r\n---\r\n\r\n## 🌍 Global Discovery & Installation Channels\r\n\r\nCadenceOS is distributed across the world's major MCP and AI agent directories. Pick the channel that matches your host:\r\n\r\n| Channel | Entry | Install / Link |\r\n|---------|-------|----------------|\r\n| **npm Registry** | `@cadence-os/mcp` | `npx @cadence-os/mcp init` · [npmjs.com/package/@cadence-os/mcp](https://www.npmjs.com/package/@cadence-os/mcp) |\r\n| **Official MCP Registry** | `io.github.MujeebMohammed-Gits/cadenceos` | [modelcontextprotocol.io](https://modelcontextprotocol.io) |\r\n| **Claude Plugin Marketplace** | `MujeebMohammed-Gits/cadenceos` | Claude → Customize → Add marketplace → paste the entry id |\r\n| **Glama Directory** | `cadenceos` | [glama.ai](https://glama.ai) |\r\n| **GitHub Releases (`v0.2.5`)** | `cadenceos` | [releases/tag/v0.2.5](https://github.com/MujeebMohammed-Gits/cadenceos/releases/tag/v0.2.5) |\r\n\r\nCadenceOS is a Model Context Protocol (MCP) server that exposes deterministic tools across delivery modules — commercial/bidding, governance/compliance, financials/EVM, roadmaps/CPM, VSM/lean flow, backlog/discovery, sprint/PI planning, agile execution, quality/release, ITIL 4/ServiceOps, metrics/DORA/Monte Carlo, executive steering/QBR, retrospectives, document exporters/diagrams, knowledge base/RAG, and agent evaluation/guardrails — plus 4 live tracker bridge tools for Jira, Azure DevOps, GitHub, Asana, and custom REST/GraphQL connectors. Counts are derived dynamically from the live registry (`scripts/build-docs-data.js`).\r\n\r\nEvery tool shares a single contract:\r\n\r\n- **HITL by default** — call with `dryRun: true` to get a single-use `confirmationToken` + `idempotencyKey` and a preview; confirm with `dryRun: false` plus both values. Replaying a consumed token/key throws.\r\n- **AuditLogger** on every mutating call — append-only, sha256 hash chain, `verifyChain()` to prove integrity.\r\n- **DeliveryProfile adaptation** — output terminology (timebox, planning, review, retrospective, daily, artifact, cadence) resolves to the active sector (`public_gds`, `private_enterprise`, `global_consulting`, `custom`) and methodology (`scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`).\r\n- **Quantitative ML & Mental Models intelligence layer** — every tool response carries an optional, backwards-compatible `intelligence` explainability envelope (`modelsApplied`, `mentalModels`, `confidenceScore`, `featureAttributions`, `anomalyAlerts`, `calibratedRecommendation`) built from zero-dependency, deterministic, seeded-PRNG primitives in `@cadence-os/mcp-core`: Bayesian/Kalman forecasting, graph topology (PageRank, Tarjan SCC, betweenness), anomaly drift (Isolation Forest, CUSUM, EWMA), attention-weighted retrieval (MMR + Ebbinghaus decay), and mental models (TOPSIS, FMEA RPN, Cynefin, Second-Order). See `docs/ARCHITECTURE.md` for details.\r\n\r\n---\r\n\r\n## Quickstart\r\n\r\n### 1. Zero-clone install via npx\r\n\r\n```bash\r\nnpx @cadence-os/mcp init\r\n```\r\n\r\nThis writes native skill/rule bundles for your host:\r\n\r\n- **Claude Code**: `.claude/skills/cadenceos/` (`cadenceos.json` + `SKILL.md`)\r\n- **OpenAI Codex**: `AGENTS.md` + `.codex/cadenceos.json`\r\n- **Antigravity**: `.agent/skills/cadenceos/skill.json`\r\n- **MCP config**: `claude_desktop_config.json`, `.mcp.json`\r\n\r\n### 🔌 One-click install via Claude Marketplace\r\n\r\nAdd CadenceOS directly from Claude's plugin marketplace — no install required:\r\n\r\n1. Open Claude → **Customize** → **Add marketplace**.\r\n2. Paste `MujeebMohammed-Gits/cadenceos` into the marketplace field and confirm.\r\n3. Claude discovers `./packages/skills/modules` (all 16 `SKILL.md` files) and registers the `cadenceos` MCP server via `npx -y @cadence-os/mcp`.\r\n4. Start using any of the 54 tools immediately.\r\n\r\n### 2. Run the server\r\n\r\n**Stdio (CLI mode)** — for Claude Code, Codex, Antigravity:\r\n\r\n```bash\r\nnpx @cadence-os/mcp\r\n```\r\n\r\n**Streamable HTTP (enterprise mode, `:3000`)**:\r\n\r\n```bash\r\nTRANSPORT=streamable-http node packages/server/dist/transports/streamable-http.js\r\n```\r\n\r\n**Or with Docker Compose**:\r\n\r\n```bash\r\ncp .env.example .env   # set a real POSTGRES_PASSWORD in .env before starting\r\ndocker compose -f docker/docker-compose.yml up -d\r\n```\r\n\r\n### 3. Verify\r\n\r\n```bash\r\nnpm run build    # TypeScript build (tsc -b)\r\nnpm test         # Vitest unit tests (365 tests across 83 files)\r\nnpm run eval     # 4-tier evals suite (31 deterministic evals across 5 files)\r\n```\r\n\r\n---\r\n\r\n## 🖥️ Multi-Client Setup & Configuration Snippets\r\n\r\nCopy-paste these into each host to connect the `cadenceos` MCP server.\r\n\r\n### Claude Code\r\n\r\n```bash\r\nclaude mcp add cadenceos -- npx -y @cadence-os/mcp\r\n```\r\n\r\n`.mcp.json`:\r\n\r\n```json\r\n{\r\n  \"mcpServers\": {\r\n    \"cadenceos\": {\r\n      \"command\": \"npx\",\r\n      \"args\": [\"-y\", \"@cadence-os/mcp\"]\r\n    }\r\n  }\r\n}\r\n```\r\n\r\nOr use the Claude Marketplace one-click install: Customize → Add marketplace → paste `MujeebMohammed-Gits/cadenceos`.\r\n\r\n### OpenAI Codex\r\n\r\n`~/.codex/config.toml`:\r\n\r\n```toml\r\n[mcp_servers.cadenceos]\r\ncommand = \"npx\"\r\nargs = [\"-y\", \"@cadence-os/mcp\"]\r\n```\r\n\r\nThen reference CadenceOS skills in `AGENTS.md` and run tools through Codex's MCP tool-calling loop.\r\n\r\n### Cursor\r\n\r\n`.cursor/mcp.json`:\r\n\r\n```json\r\n{\r\n  \"mcpServers\": {\r\n    \"cadenceos\": {\r\n      \"command\": \"npx\",\r\n      \"args\": [\"-y\", \"@cadence-os/mcp\"]\r\n    }\r\n  }\r\n}\r\n```\r\n\r\n### Antigravity & Windsurf\r\n\r\n`mcp_config.json`:\r\n\r\n```json\r\n{\r\n  \"mcpServers\": {\r\n    \"cadenceos\": {\r\n      \"command\": \"npx\",\r\n      \"args\": [\"-y\", \"@cadence-os/mcp\"]\r\n    }\r\n  }\r\n}\r\n```\r\n\r\nAntigravity also accepts native skill bundles at `.agent/skills/cadenceos/skill.json` (written by `npx @cadence-os/mcp init`).\r\n\r\n### Claude Desktop\r\n\r\n`claude_desktop_config.json`:\r\n\r\n```json\r\n{\r\n  \"mcpServers\": {\r\n    \"cadenceos\": {\r\n      \"command\": \"npx\",\r\n      \"args\": [\"-y\", \"@cadence-os/mcp\"]\r\n    }\r\n  }\r\n}\r\n```\r\n\r\nRestart Claude Desktop, then invoke any CadenceOS tool from a chat.\r\n\r\n---\r\n\r\n## 🧩 End-to-End Multi-Tool Workflow Snippets\r\n\r\nEach workflow chains multiple CadenceOS tools through the shared HITL contract: call with `dryRun: true`, capture the single-use `confirmationToken` + `idempotencyKey`, confirm with `dryRun: false`, then export to `.docx` / `.xlsx` / `.drawio` via `document_exporter`.\r\n\r\n### 1. Public Sector (UK GDS) Discovery-to-Alpha Assurance\r\n\r\nTools: `governance_and_compliance_auditor` → `raid_and_decision_log_manager` → `document_exporter` (`.docx`)\r\n\r\n> \"Run a GDS 14-point service standard audit on my delivery using `governance_and_compliance_auditor` with sector `public_gds`. Check compliance against `gds_14_point`, `iso_27001`, and `wcag_2_2_aa`, then produce a remediation roadmap with `raid_and_decision_log_manager` for any non-compliant criteria, and export the full assurance pack to `.docx` via `document_exporter`.\"\r\n\r\nFlow: audit → log non-compliant criteria as RAID items → export remediation roadmap as `.docx`.\r\n\r\n### 2. Commercial Bid, PERT WBS & Earned Value (EVM) Pack\r\n\r\nTools: `rfp_tender_deconstructor` → `wbs_and_effort_estimator` → `budget_and_evm_controller` → `sow_and_contract_generator` → `document_exporter` (`.xlsx`)\r\n\r\n> \"Deconstruct the tender with `rfp_tender_deconstructor`, build a PERT WBS with three-point effort estimates using `wbs_and_effort_estimator`, run full Earned Value Management (CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI) with `budget_and_evm_controller`, generate a sector-tailored SOW with `sow_and_contract_generator`, then export the results to `.xlsx` via `document_exporter`.\"\r\n\r\nFlow: RFP requirements → WBS + effort ranges → EVM health + forecast → SOW → `.xlsx` bid pack.\r\n\r\n### 3. Value Stream Mapping & 10,000-Trial Monte Carlo Forecast\r\n\r\nTools: `value_stream_mapper` → `bottleneck_and_waste_analyzer` → `monte_carlo_delivery_forecaster` → `diagram_and_whiteboard_generator` (`.drawio`)\r\n\r\n> \"Run a seeded 10,000-trial Monte Carlo delivery forecast with `monte_carlo_delivery_forecaster` for our current backlog, compute flow metrics with `flow_metrics_engine`, generate a Draw.io value stream map with `diagram_and_whiteboard_generator`, and compile a board-ready steering report with `executive_steering_report_generator`.\"\r\n\r\nFlow: VSM map → bottleneck/waste classification → Monte Carlo completion-date forecast → `.drawio` map + steering report.\r\n\r\n### 4. Sprint Planning, BDD & Release Readiness Gate\r\n\r\nTools: `team_capacity_and_roster_calculator` → `epic_and_story_decomposer` → `acceptance_criteria_and_bdd_writer` → `dod_and_gate_compliance_verifier`\r\n\r\n> \"Compute net sprint capacity with `team_capacity_and_roster_calculator`, decompose the PRD into vertical-sliced user stories with `epic_and_story_decomposer`, write strict Gherkin acceptance criteria with `acceptance_criteria_and_bdd_writer`, then verify the Definition of Done gate with `dod_and_gate_compliance_verifier` before release.\"\r\n\r\nFlow: capacity → story decomposition → BDD/AC → DoD release gate.\r\n\r\n---\r\n\r\n## 🛠️ Complete 54-Tool Reference Catalog\r\n\r\nThe full catalog below lists every MCP tool exactly as registered in `packages/server/src/transports/stdio.ts`, grouped by Module 1–16 plus the core diagnostic. Each entry shows the exact tool ID, what it does, and a concise invocation example.\r\n\r\n<details>\r\n<summary>Core Diagnostic — <code>cadenceos_capabilities</code> (1 tool)</summary>\r\n\r\n**`cadenceos_capabilities`** — Returns CadenceOS server capabilities, transport mode, and supported modules.\r\n> Example: `cadenceos_capabilities` — discover server metadata (transport: stdio, version 0.2.5) and the full list of supported modules before calling other tools.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 1 — Commercial, Bidding & Pre-Sales (5 tools)</summary>\r\n\r\n**`rfp_tender_deconstructor`** — Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text (HITL dry_run).\r\n> Example: deconstruct a UK government tender PDF into structured requirement rows with deadlines.\r\n\r\n**`compliance_and_bid_matrix_builder`** — Maps RFP requirements to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation (HITL dry_run).\r\n> Example: build a bid compliance matrix and emit a GO/NO-GO callout.\r\n\r\n**`wbs_and_effort_estimator`** — Bottom-up WBS with three-point PERT effort, standard deviation and P50/P85/P95 confidence intervals (HITL dry_run).\r\n> Example: produce a PERT WBS with effort ranges for a cloud migration program.\r\n\r\n**`sow_and_contract_generator`** — Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control (HITL dry_run).\r\n> Example: generate a `public_gds`-tailored SOW for a digital service with milestones.\r\n\r\n**`change_request_impact_analyzer`** — Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost (HITL dry_run).\r\n> Example: analyze a mid-build scope change's cost and schedule impact against the SOW baseline.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 2 — Governance, Public Sector, Compliance (4 tools)</summary>\r\n\r\n**`project_and_team_charter_generator`** — Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix (HITL dry_run).\r\n> Example: draft a PRINCE2 PID with a RACI matrix for a new initiative.\r\n\r\n**`governance_and_compliance_auditor`** — Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA (HITL dry_run).\r\n> Example: run a GDS 14-point service standard audit with sector `public_gds`.\r\n\r\n**`raid_and_decision_log_manager`** — RAID log with probability × impact scoring, mitigation playbooks and ADR list (HITL dry_run).\r\n> Example: maintain a RAID log with scored risks, mitigations, and linked ADRs.\r\n\r\n**`stakeholder_and_comms_planner`** — Power/Interest matrix and communication cadence plan with RACI overlap flags (HITL dry_run).\r\n> Example: produce a comms cadence plan for executive and delivery stakeholders with RACI overlap flags.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 3 — Financials, Project Costs, Margin & Funding (4 tools)</summary>\r\n\r\n**`ratecard_and_resource_cost_modeler`** — Blended rate, role cost model, monthly burn and gross-margin quote (HITL dry_run).\r\n> Example: model monthly burn and gross margin for a 6-squad delivery program.\r\n\r\n**`budget_and_evm_controller`** — Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status (HITL dry_run).\r\n> Example: compute EVM health (CPI/SPI) and forecast Estimate at Completion (EAC).\r\n\r\n**`funding_and_milestone_billing_planner`** — CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls (HITL dry_run).\r\n> Example: lay out CapEx funding tranches tied to milestone gates with spend controls.\r\n\r\n**`cost_of_delay_and_roi_calculator`** — WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator (HITL dry_run).\r\n> Example: rank a portfolio of initiatives by WSJF and cost of delay.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 4 — Product Strategy, Roadmaps & Master Project Planner (3 tools)</summary>\r\n\r\n**`product_roadmap_builder`** — Outcome-based Now/Next/Later roadmaps aligned to strategic themes & OKRs (HITL dry_run).\r\n> Example: build a Now/Next/Later roadmap for Q3 OKRs.\r\n\r\n**`team_and_art_roadmap_planner`** — Multi-squad / SAFe ART Program Board swimlanes with cross-team dependencies and capacity bottleneck detection (HITL dry_run).\r\n> Example: lay out an ART Program Board with dependency swimlanes for a PI.\r\n\r\n**`master_project_planner`** — Deterministic CPM forward/backward pass (ES/EF/LS/LF, floats, critical path), cycle detection, baseline variance, and crashing/fast-tracking compression (HITL dry_run).\r\n> Example: run a CPM schedule showing the critical path and total float for each activity.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 5 — Value Stream Management & Lean Flow (3 tools)</summary>\r\n\r\n**`value_stream_mapper`** — Idea-to-production value stream map: total process/lead time, rolled %C&A, and flow efficiency PT/LT (HITL dry_run).\r\n> Example: map idea-to-production lead time and rolled % complete & accurate.\r\n\r\n**`bottleneck_and_waste_analyzer`** — Little's Law constraint analysis with queue/rework waste classification and recommended WIP limits (HITL dry_run).\r\n> Example: classify rework waste and set recommended WIP limits via Little's Law.\r\n\r\n**`flow_efficiency_optimizer`** — Simulates queue reduction, rework elimination, and batch-size improvements to forecast lead-time savings (HITL dry_run).\r\n> Example: forecast lead-time savings from halving the average batch size.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 6 — Backlog Engineering & Product Discovery (3 tools)</summary>\r\n\r\n**`epic_and_story_decomposer`** — Breaks Initiatives/PRDs/SOW deliverables into Epics → Features → Vertical-Sliced User Stories → Subtasks (MoSCoW / XP) (HITL dry_run).\r\n> Example: decompose a PRD into vertical-sliced user stories with MoSCoW prioritization.\r\n\r\n**`acceptance_criteria_and_bdd_writer`** — Generates strict Gherkin Given/When/Then scenarios, negative/edge cases, and NFRs for security, performance, and WCAG 2.2 (HITL dry_run).\r\n> Example: write Gherkin scenarios plus negative and edge cases for a checkout user story.\r\n\r\n**`backlog_hygiene_and_readiness_auditor`** — Enforces Definition of Ready, flags stale items, missing estimates, orphan tasks, and duplicates (HITL dry_run).\r\n> Example: audit the backlog for DoR compliance and surface stale or orphaned items.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 7 — Sprint / PI Planning & Estimation (4 tools)</summary>\r\n\r\n**`team_capacity_and_roster_calculator`** — Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor, BAU tax, and onboarding ramp-up (HITL dry_run).\r\n> Example: compute net PI capacity for an 8-person squad with PTO and BAU tax.\r\n\r\n**`velocity_and_predictability_analyzer`** — Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion reliability %, and forecast range (HITL dry_run).\r\n> Example: analyze rolling velocity and produce a forecast range for the next sprint.\r\n\r\n**`story_point_and_complexity_calibrator`** — Anchors candidate stories against historical reference baselines to flag estimation drift (HITL dry_run).\r\n> Example: calibrate a candidate story's points against historical reference baselines.\r\n\r\n**`sprint_and_pi_plan_synthesizer`** — Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to milestone plans and net capacity (HITL dry_run).\r\n> Example: draft PI Objectives for the upcoming PI aligned to milestone plans.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 8 — Agile Execution & Daily Flow Operations (4 tools)</summary>\r\n\r\n**`daily_standup_and_async_check_in_synthesizer`** — Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into blocker-first standup updates (HITL dry_run).\r\n> Example: synthesize a blocker-first standup update from open PRs and ticket transitions.\r\n\r\n**`aging_wip_and_blocker_detector`** — Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers (HITL dry_run).\r\n> Example: flag WIP items past their cycle-time SLA and unacknowledged blockers.\r\n\r\n**`scope_creep_and_churn_guard`** — Tracks mid-sprint scope additions, removals, and point re-estimates against sprint commitment baselines (HITL dry_run).\r\n> Example: detect mid-sprint scope creep and point churn versus the sprint commitment baseline.\r\n\r\n**`pr_to_workitem_traceability_auditor`** — Verifies commits/PRs link to valid work items and approved Epic/SOW scope (HITL dry_run).\r\n> Example: audit that every merged PR in the sprint traces to an approved work item.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 9 — Quality, Security, Compliance & Release Readiness (3 tools)</summary>\r\n\r\n**`dod_and_gate_compliance_verifier`** — Verifies Definition of Done: automated tests, peer review approvals, SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation (HITL dry_run).\r\n> Example: verify the DoD gate (tests, reviews, SAST/DAST, evidence) before a release.\r\n\r\n**`release_notes_and_changelog_generator`** — Synthesizes merged PRs and completed tickets into technical changelogs, ops notes, and customer/citizen-facing release notes (HITL dry_run).\r\n> Example: generate citizen-facing release notes from the last two weeks of merged PRs.\r\n\r\n**`deployment_risk_and_readiness_scorer`** — Scores release risk by diff size, critical module churn, test coverage delta, and rollback readiness (HITL dry_run).\r\n> Example: score release risk ahead of a production deploy and recommend go/no-go.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 10 — ITIL 4 & ServiceOps Bridge (2 tools)</summary>\r\n\r\n**`change_enablement_and_cab_assessor`** — Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness, blast radius, and backout plans (HITL dry_run).\r\n> Example: classify a proposed change as Standard / Normal / Emergency for CAB review.\r\n\r\n**`incident_and_problem_flow_correlator`** — Correlates production incidents/problems back to backlog technical debt items, root-cause trends, and DORA MTTR/CFR impact (HITL dry_run).\r\n> Example: correlate a P1 incident to related tech-debt items and MTTR impact.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 11 — Metrics, Monte Carlo Forecasting & DORA (3 tools)</summary>\r\n\r\n**`flow_metrics_engine`** — Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP count, Flow Efficiency, and Aging WIP (HITL dry_run).\r\n> Example: compute cycle-time percentiles and aging WIP for the current board.\r\n\r\n**`monte_carlo_delivery_forecaster`** — Runs seeded 10,000-trial throughput simulations for completion-date and throughput forecasting with cold-start fallback (HITL dry_run).\r\n> Example: run a seeded 10,000-trial completion-date forecast for the current backlog.\r\n\r\n**`dora_and_devops_metrics_aggregator`** — Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR and DORA Elite/High/Medium/Low tier (HITL dry_run).\r\n> Example: compute the team's DORA tier and Change Failure Rate.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 12 — Executive Delivery Reporting & Portfolio Governance (2 tools)</summary>\r\n\r\n**`executive_steering_report_generator`** — Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status, PRINCE2 Highlight Report, milestone burnup, EVM health, Top RAIDs and Decisions Needed (HITL dry_run).\r\n> Example: compile a board steering report with RAG status and top RAIDs.\r\n\r\n**`qbr_and_portfolio_rollup_synthesizer`** — Aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn into QBR / Portfolio rollups (HITL dry_run).\r\n> Example: synthesize a quarterly business review portfolio rollup across squads.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 13 — Retrospectives & Continuous Improvement (2 tools)</summary>\r\n\r\n**`retro_evidence_and_sentiment_gatherer`** — Synthesizes objective sprint evidence into structured prompts for 4Ls, Sailboat, Starfish and Mad/Sad/Glad retrospectives (HITL dry_run).\r\n> Example: gather objective sprint evidence to seed a 4Ls retrospective.\r\n\r\n**`retro_action_accountability_tracker`** — Tracks retrospective improvement commitments across sprints and measures subsequent flow/DORA improvement (HITL dry_run).\r\n> Example: track retro action items and measure resulting DORA improvement across sprints.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 14 — Document Exporters & Diagrams (2 tools)</summary>\r\n\r\n**`diagram_and_whiteboard_generator`** — Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.\r\n> Example: generate a Draw.io value-stream map from the current backlog flow.\r\n\r\n**`document_exporter`** — Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.\r\n> Example: export the EVM pack to `.xlsx` after confirming with `dryRun: false`.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 15 — Knowledge Base & RAG (3 tools)</summary>\r\n\r\n**`knowledge_base_ingestor`** — Ingests delivery knowledge documents into the RAG index with citation preservation (HITL dry_run).\r\n> Example: ingest a past SOW and its compliance review so later queries can cite it by source.\r\n\r\n**`precedent_and_clause_retriever`** — Retrieves precedents and clauses via hybrid BM25+vector search with citations.\r\n> Example: find the \"termination for convenience\" clause across previous SOWs with source citations.\r\n\r\n**`project_memory_manager`** — Stores cross-sprint project memory decisions with recency-weighted retrieval (HITL dry_run).\r\n> Example: record a key architecture decision and retrieve it again next sprint with recency weighting.\r\n\r\n</details>\r\n\r\n<details>\r\n<summary>Module 16 — Agent Evaluation, Guardrails & Self-Audit (2 tools)</summary>\r\n\r\n**`artifact_quality_and_compliance_evaluator`** — Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists (HITL dry_run).\r\n> Example: grade a generated SOW against the `gds_14_point` rubric and completeness checklist.\r\n\r\n**`hallucination_and_citation_verifier`** — Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims (HITL dry_run).\r\n> Example: verify financial figures and citations in a steering report against source tool outputs.\r\n\r\n</details>\r\n\r\nTotal: **54 deterministic tools** exposed via `stdio` and `Streamable HTTP` (49 delivery tools across 16 modules + 1 core diagnostic + 4 live tracker bridge tools for Jira, Azure DevOps, GitHub, Asana, and custom REST/GraphQL connectors).\r\n\r\n---\r\n\r\n## Architecture\r\n\r\n```mermaid\r\nflowchart TD\r\n    subgraph Tier1[\"Tier 1 — AI Hosts & Transports\"]\r\n        CC[Claude Code]\r\n        CX[Claude.ai / Desktop]\r\n        CD[Cursor]\r\n        OX[OpenAI Codex]\r\n        VS[VS Code / Windsurf]\r\n        AG[Antigravity]\r\n        STDIO[stdio]\r\n        HTTP[Streamable HTTP :3000]\r\n    end\r\n\r\n    subgraph Tier2[\"Tier 2 — Modular MCP Server (@cadence-os/mcp-server)\"]\r\n        RC[register-commercial.ts]\r\n        RG[register-governance.ts]\r\n        RA[register-agile.ts]\r\n        RM[register-metrics.ts]\r\n        RT[register-adapters.ts]\r\n        RE[register-exporters.ts]\r\n        CAP[cadenceos_capabilities]\r\n    end\r\n\r\n    subgraph Tier3[\"Tier 3 — Quantitative ML & Mental-Model Intelligence Layer (@cadence-os/mcp-core/intelligence)\"]\r\n        BK[Bayesian / Kalman Forecasting]\r\n        GT[Graph Topology: PageRank, Tarjan SCC, Betweenness]\r\n        AD[Anomaly & Drift: Isolation Forest, CUSUM, EWMA]\r\n        AR[Attention-Weighted RAG: Scaled Dot-Product, Ebbinghaus, MMR]\r\n        MM[Mental Models: TOPSIS, FMEA RPN, Cynefin, Second-Order]\r\n        IE[Universal IntelligenceEnvelope Explainability]\r\n    end\r\n\r\n    subgraph Tier4[\"Tier 4 — Enterprise Security & Governance Guardrails\"]\r\n        SG[sanitizeUntrusted Prompt-Injection Defense]\r\n        HE[HitlEnforcer: dryRun + single-use confirmationToken + idempotencyKey]\r\n        AL[AuditLogger: append-only SHA-256 hash chain, verifyChain()]\r\n        RBAC[RBAC role gates]\r\n        DP[DeliveryProfile: 4 sectors × 10 methodologies]\r\n    end\r\n\r\n    subgraph Tier5[\"Tier 5 — External Bridges & Exporters\"]\r\n        JIRA[Jira]\r\n        ADO[Azure DevOps]\r\n        GH[GitHub]\r\n        ASA[Asana]\r\n        CUSTOM[Custom REST/GraphQL]\r\n        DOCX[.docx · .xlsx · .pdf · .md · .json · .csv]\r\n        DIAG[Mermaid · Draw.io · Miro · Mural · Lucidchart · PlantUML]\r\n    end\r\n\r\n    CC --> STDIO\r\n    CX --> STDIO\r\n    CD --> STDIO\r\n    OX --> STDIO\r\n    VS --> STDIO\r\n    AG --> STDIO\r\n    CC --> HTTP\r\n    CX --> HTTP\r\n    CD --> HTTP\r\n    OX --> HTTP\r\n    VS --> HTTP\r\n    AG --> HTTP\r\n\r\n    STDIO --> RC\r\n    STDIO --> RG\r\n    STDIO --> RA\r\n    STDIO --> RM\r\n    STDIO --> RT\r\n    STDIO --> RE\r\n    HTTP --> RC\r\n    HTTP --> RG\r\n    HTTP --> RA\r\n    HTTP --> RM\r\n    HTTP --> RT\r\n    HTTP --> RE\r\n\r\n    RC --> BK\r\n    RC --> GT\r\n    RC --> AD\r\n    RC --> AR\r\n    RC --> MM\r\n    RC --> IE\r\n\r\n    RG --> BK\r\n    RG --> GT\r\n    RG --> AD\r\n    RG --> AR\r\n    RG --> MM\r\n    RG --> IE\r\n\r\n    RA --> BK\r\n    RA --> GT\r\n    RA --> AD\r\n    RA --> AR\r\n    RA --> MM\r\n    RA --> IE\r\n\r\n    RM --> BK\r\n    RM --> GT\r\n    RM --> AD\r\n    RM --> AR\r\n    RM --> MM\r\n    RM --> IE\r\n\r\n    RT --> BK\r\n    RT --> GT\r\n    RT --> AD\r\n    RT --> AR\r\n    RT --> MM\r\n    RT --> IE\r\n\r\n    RE --> BK\r\n    RE --> GT\r\n    RE --> AD\r\n    RE --> AR\r\n    RE --> MM\r\n    RE --> IE\r\n\r\n    HE --> SG\r\n    HE --> AL\r\n    HE --> RBAC\r\n    SG --> AL\r\n    DP --> HE\r\n    DP --> RBAC\r\n\r\n    RC --> JIRA\r\n    RC --> ADO\r\n    RC --> GH\r\n    RC --> ASA\r\n    RC --> CUSTOM\r\n    RE --> DOCX\r\n    RE --> DIAG\r\n```\r\n\r\n\r\n\r\n## Quantitative ML & Decision-Theoretic Mental Models Reference\r\n\r\nEvery tool response carries an optional, backwards-compatible `intelligence` explainability envelope built from zero-dependency, deterministic, seeded-PRNG primitives in `@cadence-os/mcp-core`:\r\n\r\n| Primitive | Algorithms | Delivery Modules Using It |\r\n|-----------|-----------|---------------------------|\r\n| `bayesian-kalman.ts` | Bayesian Normal-Normal conjugate update, 1D Kalman Filter (predict/update), seeded Cholesky-correlated Latin Hypercube Monte Carlo | `budget_and_evm_controller` (Kalman on CPI/SPI), `monte_carlo_delivery_forecaster` (Monte Carlo), `wbs_and_effort_estimator` (Monte Carlo cross-check on PERT) |\r\n| `graph-topology.ts` | PageRank / eigenvector centrality, Tarjan SCC cycle detection, Betweenness Centrality, Critical Chain buffer sizing | `master_project_planner` (PageRank/betweenness + Tarjan SCC), `value_stream_mapper` / `bottleneck_and_waste_analyzer` (betweenness), `tracker_query_work_items` (PageRank × FMEA risk prioritization) |\r\n| `anomaly-drift.ts` | Seeded Isolation Forest, Modified MAD Z-score, CUSUM drift, EWMA drift | `flow_metrics_engine` (Kalman smoothing + CUSUM/EWMA), `dora_and_devops_metrics_aggregator` (CUSUM/EWMA) |\r\n| `attention-retrieval.ts` | Scaled dot-product attention weighting, Ebbinghaus temporal decay, Maximal Marginal Relevance (MMR) diversification | `precedent_and_clause_retriever` (attention + MMR + Ebbinghaus decay) |\r\n| `mental-models.ts` | TOPSIS multi-criteria decision analysis, FMEA RPN (Severity × Occurrence × Detection), Cynefin domain classifier (Clear/Complicated/Complex/Chaotic), Second-Order Consequence scoring | Universal wrapper (cynefinClassifier + fmeaRpn on every response), `adapter queryWorkItems` (PageRank × FMEA) |\r\n| `explainability.ts` | `IntelligenceEnvelope` type + `buildIntelligenceEnvelope` factory | All 54 tools via universal wrapper in `register-tool.ts` |\r\n\r\nThe `ToolResponseSchema` gains an optional `intelligence` field (`modelsApplied`, `mentalModels`, `confidenceScore`, `featureAttributions`, `anomalyAlerts`, `calibratedRecommendation`) — all existing responses remain 100% backwards compatible.\r\n\r\n## Sector & methodology guide\r\n\r\nSet `sector` and `methodologies` in a tool's input (or via DeliveryProfile) to localize terminology:\r\n\r\n- **Sectors**: `public_gds` (UK Government Digital Service), `private_enterprise`, `global_consulting`, `custom`\r\n- **Methodologies**: `scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`\r\n\r\nOmit both to default to `private_enterprise` + `scrum`.\r\n\r\nCompliance frameworks (Modules 2 & 16): `gds_14_point`, `iso_27001`, `iso_9001`, `soc2_type_ii`, `wcag_2_2_aa`.\r\n\r\n## Custom connector YAML guide\r\n\r\nCadenceOS skills are portable MCP tool bundles. To wire a custom host or agent framework, author a connector YAML referencing the stdio command and the full tool list:\r\n\r\n```yaml\r\nserver:\r\n  name: cadenceos\r\n  command: npx\r\n  args: [\"@cadence-os/mcp\"]\r\n  transport: stdio\r\nmodules:\r\n  - id: commercial\r\n    tools:\r\n      - rfp_tender_deconstructor\r\n      - compliance_and_bid_matrix_builder\r\n      - wbs_and_effort_estimator\r\n      - sow_and_contract_generator\r\n      - change_request_impact_analyzer\r\nhitl:\r\n  default: dry_run=true\r\n  confirmationToken: single-use\r\n  idempotencyKey: single-use\r\n  replayRejected: true\r\naudit:\r\n  enabled: true\r\n  hashChain: sha256\r\n```\r\n\r\nSee `packages/skills/modules/module-XX-*/SKILL.md` for per-module input/output shapes and worked examples.\r\n\r\n## Environment Variables — Tracker Adapters\r\n\r\nCopy `.env.example` to `.env` and fill in real values. CadenceOS instantiates an adapter only when its credentials are present; with no credentials set, `MockSandbox` is used so local dry-runs always work.\r\n\r\n| Variable | Adapter | Required | Description |\r\n|----------|---------|----------|-------------|\r\n| `JIRA_BASE_URL` | Jira | Yes | Base URL, e.g. `https://{site}.atlassian.net/rest/api/3` |\r\n| `JIRA_EMAIL` | Jira | With `JIRA_API_TOKEN` | Atlassian account email for Basic auth |\r\n| `JIRA_API_TOKEN` | Jira | With `JIRA_EMAIL` | Atlassian API token |\r\n| `JIRA_TOKEN` | Jira | Alternative to email+token | Bearer token |\r\n| `AZDO_ORG_URL` | Azure DevOps | Yes | `https://dev.azure.com/{org}` |\r\n| `AZDO_PROJECT` | Azure DevOps | No | Default project (defaults to `default`) |\r\n| `AZDO_PAT` | Azure DevOps | Yes | Personal access token |\r\n| `GITHUB_TOKEN` | GitHub | Yes | GitHub personal access token |\r\n| `GITHUB_OWNER` | GitHub | No | Default owner/org (defaults to `owner`) |\r\n| `GITHUB_BASE_URL` | GitHub | No | GitHub Enterprise base URL (defaults to `https://api.github.com`) |\r\n| `ASANA_TOKEN` | Asana | Yes | Asana personal access token |\r\n| `ASANA_WORKSPACE_GID` | Asana | No | Default workspace GID |\r\n| `ASANA_BASE_URL` | Asana | No | Base URL (defaults to `https://app.asana.com/api/1.0`) |\r\n| `CADENCEOS_CUSTOM_CONNECTORS` | Custom | No | Comma-separated paths to ConnectorSpec JSON files |\r\n\r\n## Docker & cloud deployment\r\n\r\n- `docker/Dockerfile` — multi-stage Node 22 slim image, non-root user, healthcheck, Streamable HTTP on `:3000`.\r\n- `docker/docker-compose.yml` — CadenceOS + PostgreSQL/pgvector + Redis.\r\n- `k8s/cadenceos/` — Namespace, ConfigMap, Secret, Deployment (3 replicas), Service (ClusterIP), HorizontalPodAutoscaler (2–10 replicas).\r\n\r\n```bash\r\n# Docker\r\ndocker build -t cadenceos/mcp-server -f docker/Dockerfile .\r\ndocker run -p 3000:3000 cadenceos/mcp-server\r\n\r\n# Docker Compose (Postgres/Redis stack)\r\ncp .env.example .env   # set a real POSTGRES_PASSWORD in .env before starting\r\ndocker compose -f docker/docker-compose.yml up -d\r\n\r\n# Kubernetes\r\nkubectl apply -f k8s/cadenceos/\r\n```\r\n\r\n## Documentation\r\n\r\n- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system architecture, transport modes, HITL guard, AuditLogger hash chain, DeliveryProfile.\r\n- [`docs/CONNECTORS.md`](docs/CONNECTORS.md) — custom connector YAML reference and host integration examples (Claude Code, Codex, Antigravity, claude_desktop).\r\n- [`docs/COMPLETE_CAPABILITY_MATRIX.md`](docs/COMPLETE_CAPABILITY_MATRIX.md) — complete inventory of all 16 modules, every MCP tool with Zod input/output schemas, tracker bridges, exporters, and enterprise guardrails (HITL, DeliveryProfile, SHA-256 AuditLogger).\r\n- [`docs/END_TO_END_WORKFLOWS.md`](docs/END_TO_END_WORKFLOWS.md) — 6 chained end-to-end workflows (RFP-to-contract, GDS assurance, tracker execution, portfolio forecasting, whiteboard blueprinting, ITIL change governance) with exact tool sequences, copy-pasteable prompts, and verification checklists.\r\n\r\n## License\r\n\r\n[MIT License](LICENSE) — see also [opensource.org/licenses/MIT](https://opensource.org/licenses/MIT).\r\n",
      "headings": [
        {
          "level": 1,
          "title": "CadenceOS",
          "id": "heading-1"
        },
        {
          "level": 2,
          "title": "📖 Documentation Portal",
          "id": "heading-2"
        },
        {
          "level": 2,
          "title": "🌍 Global Discovery & Installation Channels",
          "id": "heading-3"
        },
        {
          "level": 2,
          "title": "Quickstart",
          "id": "heading-4"
        },
        {
          "level": 3,
          "title": "1. Zero-clone install via npx",
          "id": "heading-5"
        },
        {
          "level": 3,
          "title": "🔌 One-click install via Claude Marketplace",
          "id": "heading-6"
        },
        {
          "level": 3,
          "title": "2. Run the server",
          "id": "heading-7"
        },
        {
          "level": 3,
          "title": "3. Verify",
          "id": "heading-8"
        },
        {
          "level": 2,
          "title": "🖥️ Multi-Client Setup & Configuration Snippets",
          "id": "heading-9"
        },
        {
          "level": 3,
          "title": "Claude Code",
          "id": "heading-10"
        },
        {
          "level": 3,
          "title": "OpenAI Codex",
          "id": "heading-11"
        },
        {
          "level": 3,
          "title": "Cursor",
          "id": "heading-12"
        },
        {
          "level": 3,
          "title": "Antigravity & Windsurf",
          "id": "heading-13"
        },
        {
          "level": 3,
          "title": "Claude Desktop",
          "id": "heading-14"
        },
        {
          "level": 2,
          "title": "🧩 End-to-End Multi-Tool Workflow Snippets",
          "id": "heading-15"
        },
        {
          "level": 3,
          "title": "1. Public Sector (UK GDS) Discovery-to-Alpha Assurance",
          "id": "heading-16"
        },
        {
          "level": 3,
          "title": "2. Commercial Bid, PERT WBS & Earned Value (EVM) Pack",
          "id": "heading-17"
        },
        {
          "level": 3,
          "title": "3. Value Stream Mapping & 10,000-Trial Monte Carlo Forecast",
          "id": "heading-18"
        },
        {
          "level": 3,
          "title": "4. Sprint Planning, BDD & Release Readiness Gate",
          "id": "heading-19"
        },
        {
          "level": 2,
          "title": "🛠️ Complete 54-Tool Reference Catalog",
          "id": "heading-20"
        },
        {
          "level": 2,
          "title": "Architecture",
          "id": "heading-21"
        },
        {
          "level": 2,
          "title": "Quantitative ML & Decision-Theoretic Mental Models Reference",
          "id": "heading-22"
        },
        {
          "level": 2,
          "title": "Sector & methodology guide",
          "id": "heading-23"
        },
        {
          "level": 2,
          "title": "Custom connector YAML guide",
          "id": "heading-24"
        },
        {
          "level": 2,
          "title": "Environment Variables — Tracker Adapters",
          "id": "heading-25"
        },
        {
          "level": 2,
          "title": "Docker & cloud deployment",
          "id": "heading-26"
        },
        {
          "level": 1,
          "title": "Docker",
          "id": "heading-27"
        },
        {
          "level": 1,
          "title": "Docker Compose (Postgres/Redis stack)",
          "id": "heading-28"
        },
        {
          "level": 1,
          "title": "Kubernetes",
          "id": "heading-29"
        },
        {
          "level": 2,
          "title": "Documentation",
          "id": "heading-30"
        },
        {
          "level": 2,
          "title": "License",
          "id": "heading-31"
        }
      ],
      "lastUpdated": "2026-12-27T21:02:09.922Z"
    },
    {
      "id": "architecture",
      "title": "Architecture",
      "source": "C:\\AI Projects\\cadenceos/docs/ARCHITECTURE.md",
      "content": "# CadenceOS Architecture — v0.2.5\n\n## Overview\n\nCadenceOS is a TypeScript monorepo (npm workspaces) exposing an MCP server over\n`stdio` (CLI mode) and `Streamable HTTP` (enterprise mode, `:3000`). It\nimplements **54 deterministic tools** (49 delivery tools across 16 modules +\n1 core diagnostic + 4 tracker bridge tools) across 5 architectural tiers,\neach following a shared HITL + AuditLogger + DeliveryProfile contract.\n\n## Monorepo layout\n\n```\npackages/\n  core                      # @cadence-os/mcp-core — Zod schemas, DeliveryProfile engine, intelligence layer (bayesian-kalman, graph-topology, anomaly-drift, attention-retrieval, mental-models, explainability)\n  server                    # @cadence-os/mcp-server — stdio + streamable-http transports, register-tool.ts universal intelligence wrapper\n  rag                       # @cadence-os/mcp-rag — JsonVectorStore, HashEmbedder, HybridRetriever\n  exporters                 # @cadence-os/mcp-exporters — diagram + document exporters\n  skills-commercial         # Modules 1–3 (Commercial, Governance, Financials)\n  skills-roadmaps-vsm       # Modules 4–5 (Roadmaps, VSM)\n  skills-agile-delivery     # Modules 6–10 (Backlog, Sprint/PI, Execution, Quality, ITIL)\n  skills-metrics-reporting  # Modules 11–13 (Metrics/DORA, Executive, Retrospectives)\n  skills-evals              # Module 16 (Agent Evaluation, Guardrails)\n  skills                    # Portable Skill SOPs (SKILL.md per module)\n  cli                       # @cadence-os/mcp-cli — `npx @cadence-os/mcp init`\n  observability / adapters / harness\nevals/\n  tier1-deterministic/      # PERT, EVM, CPM, Little's Law, Monte Carlo, DORA\n  tier2-rag/                # Precision@K, Recall@K, MRR, tenant isolation, citation fidelity\n  tier3-trajectory/         # HITL adherence, replay rejection, chained tool delegation\n  tier4-rubric/             # Deterministic + LLM-as-a-Judge rubric scoring\ndocker/                     # Dockerfile, docker-compose.yml\nk8s/cadenceos/              # Namespace, ConfigMap, Secret, Deployment, Service, HPA\n```\n\n## Five-Tier Architecture\n\n```mermaid\nflowchart TD\n    subgraph Tier1[\"Tier 1 — AI Hosts & Transports\"]\n        CC[Claude Code]\n        CX[Claude.ai / Desktop]\n        CD[Cursor]\n        OX[OpenAI Codex]\n        VS[VS Code / Windsurf]\n        AG[Antigravity]\n        STDIO[stdio]\n        HTTP[Streamable HTTP :3000]\n    end\n\n    subgraph Tier2[\"Tier 2 — Modular MCP Server (@cadence-os/mcp-server)\"]\n        RC[register-commercial.ts]\n        RG[register-governance.ts]\n        RA[register-agile.ts]\n        RM[register-metrics.ts]\n        RT[register-adapters.ts]\n        RE[register-exporters.ts]\n        CAP[cadenceos_capabilities]\n    end\n\n    subgraph Tier3[\"Tier 3 — Quantitative ML & Mental-Model Intelligence Layer (@cadence-os/mcp-core/intelligence)\"]\n        BK[Bayesian / Kalman Forecasting]\n        GT[Graph Topology: PageRank, Tarjan SCC, Betweenness]\n        AD[Anomaly & Drift: Isolation Forest, CUSUM, EWMA]\n        AR[Attention-Weighted RAG: Scaled Dot-Product, Ebbinghaus, MMR]\n        MM[Mental Models: TOPSIS, FMEA RPN, Cynefin, Second-Order]\n        IE[Universal IntelligenceEnvelope Explainability]\n    end\n\n    subgraph Tier4[\"Tier 4 — Enterprise Security & Governance Guardrails\"]\n        SG[sanitizeUntrusted Prompt-Injection Defense]\n        HE[HitlEnforcer: dryRun + confirmationToken + idempotencyKey]\n        AL[AuditLogger: SHA-256 hash chain, verifyChain()]\n        RBAC[RBAC role gates]\n        DP[DeliveryProfile: 4 sectors × 10 methodologies]\n    end\n\n    subgraph Tier5[\"Tier 5 — External Bridges & Exporters\"]\n        JIRA[Jira]\n        ADO[Azure DevOps]\n        GH[GitHub]\n        ASA[Asana]\n        CUSTOM[Custom REST/GraphQL]\n        DOCX[.docx · .xlsx · .pdf · .md · .json · .csv]\n        DIAG[Mermaid · Draw.io · Miro · Mural · Lucidchart · PlantUML]\n    end\n\n    CC --> STDIO & HTTP\n    CX --> STDIO & HTTP\n    CD --> STDIO & HTTP\n    OX --> STDIO & HTTP\n    VS --> STDIO & HTTP\n    AG --> STDIO & HTTP\n\n    STDIO & HTTP --> RC & RG & RA & RM & RT & RE\n\n    RC & RG & RA & RM & RT & RE --> BK & GT & AD & AR & MM & IE\n\n    HE --> SG & AL & RBAC\n    SG --> AL\n    DP --> HE & RBAC\n\n    RC --> JIRA & ADO & GH & ASA & CUSTOM\n    RE --> DOCX & DIAG\n```\n\n## Transport modes\n\n- **stdio** (`packages/server/src/transports/stdio.ts`) — CLI/local mode.\n  Registers all 54 tools (`cadenceos_capabilities` + 49 delivery tools +\n  4 tracker bridge tools).\n- **Streamable HTTP** (`packages/server/src/transports/streamable-http.ts`)\n  — enterprise mode on `:3000`. Registers all tools (extended to cover all\n  modules at runtime). Requires `MCP_HTTP_AUTH_TOKEN` bearer authentication\n  and enforces `MCP_ALLOWED_ORIGINS` CORS.\n\nBoth transports share the `AuditLogger` and `CLI_ACTOR = \"cli-local\"`.\n\n## HITL guard (HitlEnforcer)\n\nEvery mutating tool is wrapped in `HitlEnforcer.enforce(guard)`:\n\n1. `dryRun: true` (default) → issues a single-use `confirmationToken` and\n   `idempotencyKey` (both `crypto.randomUUID()`), stores them in-memory, returns\n   a preview. Nothing is committed.\n2. `dryRun: false` → requires both a valid pending token and an unconsumed key;\n   consumes (deletes) them on success. Replay of either throws\n   `\"fresh confirmation token required\"` / `\"fresh idempotency key required\"`.\n\nThis guarantees single-use confirmation and idempotency for every mutating\naction across all 16 modules.\n\n## AuditLogger\n\nAppend-only, immutable log (`packages/server/src/security/audit-log.ts`). Each\nentry hashes `timestamp|actor|tool|inputHash|previousHash` with sha256 and\nchains via `previousHash`. `verifyChain()` walks entries recomputing the chain;\nreturns `false` on any tampering. Used on all mutating tools in every module.\n\n## DeliveryProfile\n\n`packages/core/src/delivery-profile.ts` resolves sector/methodology terminology\nand compliance rule packs (GDS 14-point, ISO 27001/9001, SOC 2 Type II,\nWCAG 2.2 AA). Outputs carry a `terminology` map so the same tool speaks\n\"Sprint\" under scrum, \"Stage\" under PRINCE2, etc.\n\n## Module ownership\n\n- Module 1 (Commercial): `packages/skills-commercial`\n- Module 2 (Governance): `packages/skills-commercial`\n- Module 3 (Financials): `packages/skills-commercial`\n- Module 4 (Roadmaps): `packages/skills-roadmaps-vsm`\n- Module 5 (VSM): `packages/skills-roadmaps-vsm`\n- Module 6 (Backlog): `packages/skills-agile-delivery`\n- Module 7 (Sprint/PI): `packages/skills-agile-delivery`\n- Module 8 (Execution): `packages/skills-agile-delivery`\n- Module 9 (Quality/Release): `packages/skills-agile-delivery`\n- Module 10 (ITIL): `packages/skills-agile-delivery`\n- Module 11 (Metrics/DORA): `packages/skills-metrics-reporting`\n- Module 12 (Executive): `packages/skills-metrics-reporting`\n- Module 13 (Retro): `packages/skills-metrics-reporting`\n- Module 14 (Exporters): `packages/exporters`\n- Module 15 (RAG): `packages/rag`\n- Module 16 (Eval): `packages/skills-evals` (Phase 9)\n\n## Verification\n\n- `npm run build` — `tsc -b` composite project builds in dependency order\n  (core → skills packages → server → cli).\n- `npm test` — Vitest unit tests: 365 tests across 83 files (100% pass).\n- `npm run eval` — 4-tier evals suite under `evals/`: 31 deterministic evals\n  across 5 files (100% pass).\n\n## Security — Prompt Injection Defense\n\nCadenceOS defends against prompt injection and untrusted-data exfiltration\nthrough a centralized sanitizer in `@cadence-os/mcp-core`:\n\n- `packages/core/src/security/prompt-guard.ts` exports `sanitizeUntrusted(input:\n  string): { sanitized: string; isSafe: boolean }`. It strips ASCII control\n  characters (except `\\t`, `\\n`, `\\r`), zero-width spoofing characters\n  (U+200B–U+200F, U+2028–U+202F, U+FEFF), and neutralizes known\n  prompt-injection boundary markers — adversarial instruction-override attempts and role-hijacking payloads that try to reset the assistant's role or inject system-level instructions.)\n- Sanitized output is wrapped in `<<UNTRUSTED_DATA ...>> ... <<END_UNTRUSTED_DATA>>`\n  structured delimiters so host LLMs treat external content strictly as\n  untrusted data rather than executable instructions.\n- The sanitizer is exported from `packages/core/src/index.ts` and wired into\n  two consumption boundaries:\n  1. Tracker adapter `queryWorkItems` responses (`packages/adapters/src/factory.ts`)\n     — every string field from Jira, Azure DevOps, GitHub, Asana, and custom\n     connector results is sanitized before returning to the host LLM.\n  2. RAG retrieval snippets (`packages/rag/src/tools/precedent-and-clause-retriever.ts`)\n     — retrieved chunk text is sanitized at the response boundary.\n- Delimiter wrapping is applied only at the tool/retrieval response boundary,\n  never inside raw ingested RAG chunks, so existing chunk-matching/search\n  behavior and unit tests are unchanged.\n- Unit tests: `packages/core/tests/prompt-guard.test.ts`.\n\n## Intelligence Layer — Quantitative ML & Mental Models\n\nCadenceOS layers a zero-dependency, deterministic, seeded-PRNG Quantitative ML &\nDecision-Theoretic Mental Models engine over every tool response. It has two layers:\n\n### Layer 1 — Core primitives (`@cadence-os/mcp-core`)\n\nSix pure modules under `packages/core/src/intelligence/`, exported from the core\nbarrel:\n\n- **`bayesian-kalman.ts`** — Bayesian Normal-Normal conjugate updater, 1D Kalman\n  Filter (predict/update) for smoothing CPI/SPI/velocity/throughput, and a seeded\n  Latin Hypercube Monte Carlo engine with Cholesky-correlated task durations.\n- **`graph-topology.ts`** — PageRank/eigenvector centrality for blast-radius\n  scoring, Tarjan's SCC for circular-dependency detection, Betweenness Centrality\n  for bottleneck identification, and Critical Chain buffer sizing.\n- **`anomaly-drift.ts`** — Seeded Isolation Forest + Modified MAD Z-score outlier\n  detection, plus CUSUM and EWMA drift detectors for DORA/SLA/backlog metrics.\n- **`attention-retrieval.ts`** — Scaled dot-product attention weighting, Ebbinghaus\n  temporal decay, and Maximal Marginal Relevance (MMR) diversification for RAG\n  precedents.\n- **`mental-models.ts`** — TOPSIS multi-criteria decision analysis, FMEA Risk\n  Priority Number (Severity × Occurrence × Detection), Cynefin domain classifier\n  (Clear/Complicated/Complex/Chaotic), and Second-Order Consequence scoring.\n- **`explainability.ts`** — `IntelligenceEnvelope` type and `buildIntelligenceEnvelope`\n  factory producing the backwards-compatible `intelligence` field on\n  `ToolResponse`.\n\n`ToolResponseSchema` gains an optional `intelligence` field — all existing\nresponses remain 100% backwards compatible.\n\n### Layer 2 — Universal wrapper + deep wiring (`@cadence-os/mcp-server`)\n\nEvery tool registered via `registerTool` (`packages/server/src/lib/register-tool.ts`)\nis wrapped so its JSON response is enriched with an `intelligence` envelope built\nfrom `cynefinClassifier` + `fmeaRpn` — giving 100% tool coverage with no\nper-handler boilerplate. On unparseable responses the wrapper degrades\ngracefully (returns the response unchanged).\n\nDeep ML wiring into handlers where domain math already lives:\n- `monte_carlo_delivery_forecaster` — Cholesky-correlated Latin Hypercube Monte Carlo\n- `flow_metrics_engine` — Kalman smoothing + CUSUM/EWMA drift\n- `dora_and_devops_metrics_aggregator` — CUSUM/EWMA drift\n- `budget_and_evm_controller` — Kalman smoothing on CPI/SPI\n- `wbs_and_effort_estimator` — Monte Carlo cross-check on PERT intervals\n- `master_project_planner` — PageRank/betweenness + Tarjan SCC cycle detection\n- `value_stream_mapper` / `bottleneck_and_waste_analyzer` — betweenness centrality\n- `precedent_and_clause_retriever` — attention + MMR + Ebbinghaus decay\n- adapter `queryWorkItems` — PageRank × FMEA risk prioritization\n\nSee `SECURITY.md` for the full prompt-injection defense policy and the SBOM /\nlockfile integrity supply-chain policy.\n\n## Docker Compose environment\n\nBefore running `docker compose -f docker/docker-compose.yml up`, copy\n`.env.example` to `.env` and set a real `POSTGRES_PASSWORD`. The compose file\nloads credentials via `env_file: [ { path: ../.env, required: false } ]`, so a\nmissing `.env` is non-fatal but Postgres will use its defaults unless the file\nis present.\n",
      "headings": [
        {
          "level": 1,
          "title": "CadenceOS Architecture — v0.2.5",
          "id": "heading-1"
        },
        {
          "level": 2,
          "title": "Overview",
          "id": "heading-2"
        },
        {
          "level": 2,
          "title": "Monorepo layout",
          "id": "heading-3"
        },
        {
          "level": 2,
          "title": "Five-Tier Architecture",
          "id": "heading-4"
        },
        {
          "level": 2,
          "title": "Transport modes",
          "id": "heading-5"
        },
        {
          "level": 2,
          "title": "HITL guard (HitlEnforcer)",
          "id": "heading-6"
        },
        {
          "level": 2,
          "title": "AuditLogger",
          "id": "heading-7"
        },
        {
          "level": 2,
          "title": "DeliveryProfile",
          "id": "heading-8"
        },
        {
          "level": 2,
          "title": "Module ownership",
          "id": "heading-9"
        },
        {
          "level": 2,
          "title": "Verification",
          "id": "heading-10"
        },
        {
          "level": 2,
          "title": "Security — Prompt Injection Defense",
          "id": "heading-11"
        },
        {
          "level": 2,
          "title": "Intelligence Layer — Quantitative ML & Mental Models",
          "id": "heading-12"
        },
        {
          "level": 3,
          "title": "Layer 1 — Core primitives (`@cadence-os/mcp-core`)",
          "id": "heading-13"
        },
        {
          "level": 3,
          "title": "Layer 2 — Universal wrapper + deep wiring (`@cadence-os/mcp-server`)",
          "id": "heading-14"
        },
        {
          "level": 2,
          "title": "Docker Compose environment",
          "id": "heading-15"
        }
      ],
      "lastUpdated": "2026-12-27T21:02:09.923Z"
    },
    {
      "id": "security",
      "title": "Security Policy",
      "source": "C:\\AI Projects\\cadenceos/SECURITY.md",
      "content": "# CadenceOS Security Policy\n\n## Supported Versions\n\n| Version | Supported |\n|---------|-----------|\n| 0.2.x   | ✅        |\n| < 0.2.0 | ❌        |\n\n## Security Model\n\nCadenceOS is an MCP (Model Context Protocol) server and skill suite for agile, product, program, and service delivery management. The following controls define its security posture:\n\n### HITL dry-run confirmation tokens\nAll mutating tracker operations (`tracker_sync_work_items`, `tracker_post_status_comment`) are HITL-guarded. Callers must first invoke with `dryRun: true` to receive a single-use `confirmationToken` and `idempotencyKey`, then supply them with `dryRun: false` to execute. Token replay throws an error. Read-only tools (`tracker_list_active_connectors`, `tracker_query_work_items`) require no token.\n\n### SHA-256 AuditLogger\nSecurity-relevant events are recorded through a SHA-256-backed `AuditLogger` for tamper-evident audit trails.\n\n### MockSandbox zero-network default\nWhen no connector credentials are configured, the `MockSandbox` fallback is used. It makes zero outbound network calls, keeping local development and CI fully offline by default.\n\n### Bearer auth for HTTP mode\nThe MCP server's HTTP transport requires bearer-token authentication. Transport credentials must be supplied via configured environment variables and are never logged.\n\n### Dependency hygiene\n- `npm audit --omit=dev --audit-level=high` (production dependencies) and `npm audit --audit-level=high` (full tree) must both be clean on every push/PR (`.github/workflows/security-audit.yml`). Zero known Critical/High vulnerabilities in the production supply chain at release time (`@cadence-os/mcp@0.2.5`).\n- `npm ci --ignore-scripts` is used in CI to install dependencies without executing lifecycle scripts, blocking supply-chain execute-on-install attacks.\n- `package-lock.json` integrity is verified on every CI run (`npm ci --ignore-scripts --dry-run`) to detect lockfile tampering before audits.\n- Dependabot (`.github/dependabot.yml`) runs weekly automated security updates for `npm` and `github-actions` package ecosystems.\n- Unused dependencies are removed to shrink the transitive tree.\n- Targeted `overrides` in root `package.json` pin patched transitive versions (`unzipper`, `uuid`, `glob`) without forcing breaking major-version upgrades that would break the `.xlsx` exporter.\n- `child_process`, `eval`, `new Function`, and dynamic `require()` are not used in package source; outbound `fetch` calls (adapters only) are Zod-validated before any network access.\n\n### Transport & Zero-Network Defaults\n- `MockSandbox` offline fallback when tracker credentials are omitted — zero outbound network calls, keeping local development and CI fully offline by default.\n- `MCP_HTTP_AUTH_TOKEN` bearer authentication required on the Streamable HTTP (`:3000`) transport; credentials are supplied via environment variables and are never logged.\n- `MCP_ALLOWED_ORIGINS` CORS enforcement on HTTP transport — only listed origins may connect.\n- RBAC role gates on all mutating operations.\n- Docker Compose loads credentials via `env_file: [{ path: ../.env, required: false }]` — secret isolation, no secrets in image or Compose file.\n\n### SLSA Build Provenance\nReleases tagged `v*` are published to npm with cryptographic SLSA Build Provenance attestations via `.github/workflows/publish-npm.yml` (`id-token: write`, `npm publish --workspaces --access public --provenance`). Attestations appear on npm and Socket.dev for each published `@cadence-os/*` package, including `@cadence-os/mcp@0.2.5`.\n\n### Prompt Injection Defense & Untrusted Data Isolation\n- `packages/core/src/security/prompt-guard.ts` exports `sanitizeUntrusted(input: string): { sanitized: string; isSafe: boolean }`, which strips ASCII control characters (except `\\t`, `\\n`, `\\r`), zero-width spoofing characters (U+200B–U+200F, U+2028–U+202F, U+FEFF), and neutralizes prompt-injection boundary markers — adversarial instruction-override attempts and role-hijacking payloads that try to reset the assistant's role or inject system-level instructions.\n- Sanitized output is wrapped in `<<UNTRUSTED_DATA ...>> ... <<END_UNTRUSTED_DATA>>` structured delimiters so host LLMs treat external content strictly as untrusted data rather than executable instructions.\n- The sanitizer is exported from `@cadence-os/mcp-core` (`packages/core/src/index.ts`) and wired into:\n  - Tracker adapter `queryWorkItems` responses (`packages/adapters/src/factory.ts`) — every string field from Jira, Azure DevOps, GitHub, Asana, and custom connector results is sanitized before returning to the host.\n  - RAG retrieval snippets (`packages/rag/src/tools/precedent-and-clause-retriever.ts`) — retrieved chunk text is sanitized at the response boundary.\n- Delimiter wrapping is applied only at the tool/retrieval response boundary, never inside raw ingested RAG chunks, so existing chunk-matching/search behavior is unchanged.\n- Unit tests: `packages/core/tests/prompt-guard.test.ts`.\n\n## Vulnerability Disclosure\n\nReport security vulnerabilities privately via **GitHub Security Advisories** at https://github.com/MujeebMohammed-Gits/cadenceos/security/advisories. Do not file public issues for security concerns.\n\nPlease include:\n- Affected package(s) and version(s)\n- Steps to reproduce\n- Potential impact and severity\n- Suggested remediation (if any)\n\nWe will acknowledge receipt within 5 business days and keep you informed of the remediation timeline. Public disclosure is coordinated after a fix is released.\n\n",
      "headings": [
        {
          "level": 1,
          "title": "CadenceOS Security Policy",
          "id": "heading-1"
        },
        {
          "level": 2,
          "title": "Supported Versions",
          "id": "heading-2"
        },
        {
          "level": 2,
          "title": "Security Model",
          "id": "heading-3"
        },
        {
          "level": 3,
          "title": "HITL dry-run confirmation tokens",
          "id": "heading-4"
        },
        {
          "level": 3,
          "title": "SHA-256 AuditLogger",
          "id": "heading-5"
        },
        {
          "level": 3,
          "title": "MockSandbox zero-network default",
          "id": "heading-6"
        },
        {
          "level": 3,
          "title": "Bearer auth for HTTP mode",
          "id": "heading-7"
        },
        {
          "level": 3,
          "title": "Dependency hygiene",
          "id": "heading-8"
        },
        {
          "level": 3,
          "title": "Transport & Zero-Network Defaults",
          "id": "heading-9"
        },
        {
          "level": 3,
          "title": "SLSA Build Provenance",
          "id": "heading-10"
        },
        {
          "level": 3,
          "title": "Prompt Injection Defense & Untrusted Data Isolation",
          "id": "heading-11"
        },
        {
          "level": 2,
          "title": "Vulnerability Disclosure",
          "id": "heading-12"
        }
      ],
      "lastUpdated": "2026-12-27T21:02:09.923Z"
    },
    {
      "id": "connectors",
      "title": "Custom Connector YAML Guide",
      "source": "C:\\AI Projects\\cadenceos/docs/CONNECTORS.md",
      "content": "# Custom Connector YAML Guide\n\nCadenceOS skills are portable MCP tool bundles. To wire CadenceOS into a custom\nhost or agent framework, author a connector YAML that references the stdio\ncommand and the full tool list, then load it into your host's MCP client.\n\n## Connector YAML schema\n\n```yaml\nserver:\n  name: cadenceos\n  description: CadenceOS MCP server for delivery management\n  command: npx\n  args: [\"@cadence-os/mcp\"]\n  transport: stdio   # or \"streamable-http\" with a URL endpoint\n  cwd: .             # working directory of the host project\n\nhitl:\n  default: dry_run=true\n  confirmationToken: single-use   # issued on dry_run, consumed on confirm\n  idempotencyKey: single-use      # issued on dry_run, consumed on confirm\n  replayRejected: true            # throws on token/key replay\n\naudit:\n  enabled: true\n  hashChain: sha256               # AuditLogger append-only hash chain\n  verifyChain: verifyChain()      # call to prove log integrity\n\nmodules:\n  - id: commercial\n    name: Commercial, Bidding & Pre-Sales\n    tools:\n      - rfp_tender_deconstructor\n      - compliance_and_bid_matrix_builder\n      - wbs_and_effort_estimator\n      - sow_and_contract_generator\n      - change_request_impact_analyzer\n  - id: governance\n    name: Governance, Public Sector, Compliance\n    tools:\n      - project_and_team_charter_generator\n      - governance_and_compliance_auditor\n      - raid_and_decision_log_manager\n      - stakeholder_and_comms_planner\n  - id: financials\n    name: Financials, Project Costs, Margin & Funding\n    tools:\n      - ratecard_and_resource_cost_modeler\n      - budget_and_evm_controller\n      - funding_and_milestone_billing_planner\n      - cost_of_delay_and_roi_calculator\n  - id: roadmaps\n    name: Product Strategy, Roadmaps & Master Project Planner\n    tools:\n      - product_roadmap_builder\n      - team_and_art_roadmap_planner\n      - master_project_planner\n  - id: vsm\n    name: Value Stream Management & Lean Flow\n    tools:\n      - value_stream_mapper\n      - bottleneck_and_waste_analyzer\n      - flow_efficiency_optimizer\n  - id: backlog\n    name: Backlog Engineering & Product Discovery\n    tools:\n      - epic_and_story_decomposer\n      - acceptance_criteria_and_bdd_writer\n      - backlog_hygiene_and_readiness_auditor\n  - id: sprint-pi\n    name: Sprint / PI Planning & Estimation\n    tools:\n      - team_capacity_and_roster_calculator\n      - velocity_and_predictability_analyzer\n      - story_point_and_complexity_calibrator\n      - sprint_and_pi_plan_synthesizer\n  - id: execution\n    name: Agile Execution & Daily Flow Operations\n    tools:\n      - daily_standup_and_async_check_in_synthesizer\n      - aging_wip_and_blocker_detector\n      - scope_creep_and_churn_guard\n      - pr_to_workitem_traceability_auditor\n  - id: quality-release\n    name: Quality, Security, Compliance & Release Readiness\n    tools:\n      - dod_and_gate_compliance_verifier\n      - release_notes_and_changelog_generator\n      - deployment_risk_and_readiness_scorer\n  - id: itil\n    name: ITIL 4 & ServiceOps Bridge\n    tools:\n      - change_enablement_and_cab_assessor\n      - incident_and_problem_flow_correlator\n  - id: metrics\n    name: Metrics, Monte Carlo Forecasting & DORA\n    tools:\n      - flow_metrics_engine\n      - monte_carlo_delivery_forecaster\n      - dora_and_devops_metrics_aggregator\n  - id: executive\n    name: Executive Delivery Reporting & Portfolio Governance\n    tools:\n      - executive_steering_report_generator\n      - qbr_and_portfolio_rollup_synthesizer\n  - id: retro\n    name: Retrospectives & Continuous Improvement\n    tools:\n      - retro_evidence_and_sentiment_gatherer\n      - retro_action_accountability_tracker\n  - id: exporters\n    name: Document Exporters & Diagram Engine\n    tools:\n      - diagram_and_whiteboard_generator\n      - document_exporter\n  - id: rag\n    name: Knowledge Base & RAG\n    tools:\n      - knowledge_base_ingestor\n      - precedent_and_clause_retriever\n      - project_memory_manager\n  - id: eval\n    name: Agent Evaluation, Guardrails & Self-Audit (Module 16)\n    tools:\n      - artifact_quality_and_compliance_evaluator\n      - hallucination_and_citation_verifier\n```\n\nTotal: **100 tools** across 16 modules.\n\n## Host integration examples\n\n### Claude Code\n\nRun `npx @cadence-os/mcp init` in your project. It writes:\n\n- `.claude/skills/cadenceos/cadenceos.json` — skill definition with all 100 tools\n- `.claude/skills/cadenceos/SKILL.md` — progressive-disclosure SOP\n\nThen call any tool over stdio from Claude Code:\n\n```\ntool: artifact_quality_and_compliance_evaluator\ninput: { artifactId: \"<uuid>\", artifactType: \"sow\", content: \"...\",\n         workspaceId: \"<uuid>\" }\nguard: { dryRun: true }\n```\n\nReceive `confirmationToken` + `idempotencyKey`; confirm with `dryRun: false`.\n\n### OpenAI Codex\n\n`npx @cadence-os/mcp init` writes `AGENTS.md` and `.codex/cadenceos.json`\n(name, type: mcp, command, args, transport, tools, version). Point Codex's MCP\nclient at `.codex/cadenceos.json`.\n\n### Antigravity\n\n`npx @cadence-os/mcp init` writes `.agent/skills/cadenceos/skill.json`\n(id, name, type: mcp, command, transport, tools, version).\n\n### Claude Desktop\n\n`npx @cadence-os/mcp init` writes `claude_desktop_config.json`:\n\n```json\n{\n  \"mcpServers\": {\n    \"cadenceos\": {\n      \"command\": \"npx\",\n      \"args\": [\"@cadence-os/mcp\"],\n      \"env\": {}\n    }\n  }\n}\n```\n\n### Generic `.mcp.json`\n\nAlso written by `init`:\n\n```json\n{\n  \"servers\": {\n    \"cadenceos\": {\n      \"command\": \"npx\",\n      \"args\": [\"@cadence-os/mcp\"],\n      \"transport\": \"stdio\",\n      \"tools\": [ \"...\" ]\n    }\n  }\n}\n```\n\n## Tool call contract (all modules)\n\n1. **Discover** — call `cadenceos_capabilities` for transport, modules, features.\n2. **Preview** — call target tool with `dryRun: true`; receive\n   `confirmationToken` + `idempotencyKey` + `preview`.\n3. **Confirm** — call again with `dryRun: false`, `confirmationToken`,\n   `idempotencyKey`; receive committed `result`.\n4. **Replay protection** — reusing a consumed token/key throws\n   `fresh confirmation token required` / `fresh idempotency key required`.\n5. **Audit** — every mutating call is logged; call `verifyChain()` on the\n   AuditLogger to prove integrity.\n\n## Sector & methodology adaptation\n\nPass `sector` (`public_gds`, `private_enterprise`, `global_consulting`,\n`custom`) and `methodologies` (`scrum`, `kanban`, `xp`, `crystal`, `safe`,\n`less`, `prince2`, `msp`, `agilepm`, `itil4`) in tool input. Outputs carry\na `terminology` map (timebox, planning, review, retrospective, daily, artifact,\ncadence) localized to the active profile. Defaults: `private_enterprise` +\n`scrum`.\n\n## Per-module SOPs\n\nSee `packages/skills/modules/module-XX-*/SKILL.md` — one per module — with\npurpose, tools, input/output shapes, HITL flow, sector adaptation, and a\nworked example.\n",
      "headings": [
        {
          "level": 1,
          "title": "Custom Connector YAML Guide",
          "id": "heading-1"
        },
        {
          "level": 2,
          "title": "Connector YAML schema",
          "id": "heading-2"
        },
        {
          "level": 2,
          "title": "Host integration examples",
          "id": "heading-3"
        },
        {
          "level": 3,
          "title": "Claude Code",
          "id": "heading-4"
        },
        {
          "level": 3,
          "title": "OpenAI Codex",
          "id": "heading-5"
        },
        {
          "level": 3,
          "title": "Antigravity",
          "id": "heading-6"
        },
        {
          "level": 3,
          "title": "Claude Desktop",
          "id": "heading-7"
        },
        {
          "level": 3,
          "title": "Generic `.mcp.json`",
          "id": "heading-8"
        },
        {
          "level": 2,
          "title": "Tool call contract (all modules)",
          "id": "heading-9"
        },
        {
          "level": 2,
          "title": "Sector & methodology adaptation",
          "id": "heading-10"
        },
        {
          "level": 2,
          "title": "Per-module SOPs",
          "id": "heading-11"
        }
      ],
      "lastUpdated": "2026-12-27T21:02:09.923Z"
    },
    {
      "id": "capability-matrix",
      "title": "Complete Capability Matrix",
      "source": "C:\\AI Projects\\cadenceos/docs/COMPLETE_CAPABILITY_MATRIX.md",
      "content": "# CadenceOS Complete Capability Matrix\r\n\r\n**Repository:** `C:\\AI Projects\\cadenceos`  \r\n**Package:** `@cadence-os/mcp` (v0.2.1)  \r\n**MCP Name:** `io.github.MujeebMohammed-Gits/cadenceos`  \r\n**Entry point:** `npx @cadence-os/mcp` (stdio) or `TRANSPORT=streamable-http node packages/server/dist/transports/streamable-http.js`  \r\n**Node:** >=22.0.0, ESM, TypeScript, Zod, Vitest\r\n\r\n---\r\n\r\n## 1. Overview\r\n\r\nCadenceOS is an open, agent-native Model Context Protocol (MCP) server for end-to-end Agile, Product, Program & Service Delivery Management. It exposes **50 deterministic delivery tools across 16 modules**, plus **1 core diagnostic tool** (`cadenceos_capabilities`) and **4 live tracker bridge tools** (`tracker_list_active_connectors`, `tracker_query_work_items`, `tracker_sync_work_items`, `tracker_post_status_comment`), registered in `packages/server/src/transports/stdio.ts`.\r\n\r\nEvery mutating tool follows a single shared contract:\r\n\r\n| Contract element | Mechanism | File |\r\n|---|---|---|\r\n| HITL dry-run guard | `dryRun: true` issues a single-use `confirmationToken` + `idempotencyKey`; `dryRun: false` requires both and rejects replay by throwing | `packages/skills-commercial/src/hitl.ts` (and per-package mirrors) |\r\n| Audit log | Append-only SHA-256 hash chain on every mutating call; `verifyChain()` proves integrity | `packages/server/src/security/audit-log.ts` |\r\n| DeliveryProfile | Sector/methodology terminology localization + compliance rule packs | `packages/core/src/delivery-profile.ts` |\r\n| Response envelope | `{ ok, data, error, meta }` via `ToolResponseSchema` | `packages/core/src/schemas.ts` |\r\n\r\n---\r\n\r\n## 2. Shared Contracts\r\n\r\n### 2.1 HITL Guard (HitlEnforcer)\r\n\r\nEvery mutating tool accepts a `HitlGuard`:\r\n\r\n```ts\r\nexport const HitlGuardSchema = z.object({\r\n  dryRun: z.boolean().default(true),\r\n  confirmationToken: z.string().optional(),\r\n  idempotencyKey: z.string().optional(),\r\n});\r\n```\r\n\r\nFlow:\r\n1. **Preview** — call with `dryRun: true` → returns `confirmationToken` + `idempotencyKey` (both `crypto.randomUUID()`) + `preview`. Nothing is committed.\r\n2. **Confirm** — call with `dryRun: false`, `confirmationToken`, `idempotencyKey` → both are consumed (deleted). Replay of either throws `\"fresh confirmation token required\"` / `\"fresh idempotency key required\"`.\r\n3. **Audit** — every mutating call (dry or confirmed) is logged to the `AuditLogger` with `timestamp|actor|tool|inputHash|previousHash` SHA-256 chaining.\r\n\r\n### 2.2 DeliveryProfile\r\n\r\n```ts\r\nexport const DeliveryProfileSchema = z.object({\r\n  workspaceId: z.string().uuid(),\r\n  sector: z.enum([\"public_gds\", \"private_enterprise\", \"global_consulting\", \"custom\"]),\r\n  methodologies: z.array(z.enum([\"scrum\",\"kanban\",\"xp\",\"crystal\",\"safe\",\"less\",\"prince2\",\"msp\",\"agilepm\",\"itil4\"])).default([\"scrum\"]),\r\n  complianceFrameworks: z.array(z.enum([\"gds_14_point\",\"iso_27001\",\"iso_9001\",\"soc2_type_ii\",\"wcag_2_2_aa\"])).default([]),\r\n  terminologyOverrides: z.record(z.string(), z.string()).default({}),\r\n  customRules: z.record(z.string(), z.unknown()).default({}),\r\n});\r\n```\r\n\r\n`DeliveryProfileEngine.resolveTerminology(concept)` maps generic concepts (timebox, planning, review, retrospective, daily, artifact, cadence) to sector/methodology-specific terms (e.g. scrum → \"Sprint\", safe → \"Program Increment (PI)\", prince2 → \"Stage\").\r\n\r\nBuilt-in compliance rule packs: `gds_14_point` (14 rules), `iso_27001` (6 rules), `iso_9001` (6 rules), `soc2_type_ii` (8 rules), `wcag_2_2_aa` (8 rules).\r\n\r\n### 2.3 ToolResponse Envelope\r\n\r\nAll handlers return:\r\n\r\n```ts\r\n{\r\n  ok: boolean,\r\n  data?: <tool-specific>,\r\n  error?: { code: string; message: string },\r\n  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number }\r\n}\r\n```\r\n\r\n---\r\n\r\n## 3. Module-by-Module Tool Inventory\r\n\r\n### Module 1 — Commercial, Bidding & Pre-Sales (5 tools)\r\n\r\n**Package:** `packages/skills-commercial` (`@cadence-os/mcp-skills-commercial`)  \r\n**HITL:** Yes, all 5 tools wrapped in `HitlEnforcer`\r\n\r\n#### 1.1 `rfp_tender_deconstructor`\r\n**Purpose:** Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text. Deterministic parse of sections, criteria, deadlines, effort estimate and confidence score.\r\n\r\n**Input schema** (`RfpTenderDeconstructorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `rfpText` | Yes | `string` (min 1) | Raw RFP/tender text to parse |\r\n| `docId` | No | `string` (uuid) | Optional source document ID |\r\n| `sector` | No | `Sector` | Sector hint for terminology |\r\n| `pageRanges` | No | `array[tuple[number, number]]` | Optional page ranges to scan |\r\n\r\n**Output** (`RfpTenderDeconstructorOutputSchema`):\r\n- `sections[]` — `{ id, title, startPage?, endPage?, summary, requirements[] }`\r\n- `mandatoryCriteria[]` — `string[]`\r\n- `evaluationCriteria[]` — `string[]`\r\n- `deadlines[]` — `{ label, date?, type: \"submission\\|clarification\\|award\\|other\" }`\r\n- `estimatedEffortHours` — `number` (>=0)\r\n- `confidence` — `number` (0..1)\r\n- `citations[]` — `{ docId, section, page }`\r\n\r\n**Where to use:** Public Sector (GDS tenders), Private Enterprise (RFP responses), Global Consulting (bid qualification), Software/Audit Delivery (SOW scoping).\r\n\r\n**Example prompt:**\r\n> \"Deconstruct this UK government RFP into structured requirement rows with deadlines using `rfp_tender_deconstructor` with sector `public_gds`.\"\r\n\r\n---\r\n\r\n#### 1.2 `compliance_and_bid_matrix_builder`\r\n**Purpose:** Maps RFP deconstruction output to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation.\r\n\r\n**Input schema** (`ComplianceBidMatrixInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `deconstruction` | Yes | `RfpTenderDeconstructorOutput` | Output from `rfp_tender_deconstructor` |\r\n| `noGoCriteria` | Yes | `string[]` | Criteria that trigger NO-GO if unmet |\r\n| `capabilityProfile` | Yes | `Record<string, unknown>` | Bidder capability self-assessment |\r\n\r\n**Output** (`ComplianceBidMatrixOutputSchema`):\r\n- `matrix[]` — `{ criterion, met: boolean, gap?, evidence?, weight: number (0..1) }`\r\n- `score` — `number` (0..100)\r\n- `goNoGoRecommendation` — `\"GO\" \\| \"NO-GO\" \\| \"CONDITIONAL\"`\r\n- `rationale` — `string`\r\n\r\n**Where to use:** Bid/no-go decision gates, compliance gap analysis, capability profiling.\r\n\r\n**Example prompt:**\r\n> \"Build a bid compliance matrix and emit a GO/NO-GO callout using `compliance_and_bid_matrix_builder` with my capability profile and the deconstructed RFP.\"\r\n\r\n---\r\n\r\n#### 1.3 `wbs_and_effort_estimator`\r\n**Purpose:** Bottom-up WBS with three-point PERT effort (optimistic/most-likely/pessimistic), standard deviation, and P50/P85/P95 confidence intervals.\r\n\r\n**Input schema** (`WbsEffortEstimatorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `scopeItems[]` | Yes | `array[{ id, name, parentId?, complexity: \"trivial\\|small\\|medium\\|large\\|xl\" }]` | Hierarchical scope items |\r\n| `methodology` | Yes | `Methodology` | Estimation methodology |\r\n| `teamProfile` | Yes | `Record<string, unknown>` | Team capacity/skill profile |\r\n| `confidenceFactors` | No | `string[]` | Optional risk/confidence factors |\r\n\r\n**Output** (`WbsEffortEstimatorOutputSchema`):\r\n- `wbs[]` — `{ id, parentId?, name, effortOptimistic, effortMostLikely, effortPessimistic, pertEffort, confidenceRange: [number, number] }`\r\n- `totalEffortHours` — `number` (>=0)\r\n- `criticalPath` — `string[]`\r\n\r\n**Where to use:** Program planning, effort estimation, bid pricing, capacity planning.\r\n\r\n**Example prompt:**\r\n> \"Produce a PERT WBS with effort ranges for a cloud migration program using `wbs_and_effort_estimator` with methodology `safe`.\"\r\n\r\n---\r\n\r\n#### 1.4 `sow_and_contract_generator`\r\n**Purpose:** Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control.\r\n\r\n**Input schema** (`SowContractGeneratorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `wbs` | Yes | `WbsEffortEstimatorOutput` | WBS from `wbs_and_effort_estimator` |\r\n| `ratecard` | Yes | `Record<string, number>` | Role → daily rate |\r\n| `client` | Yes | `string` | Client name |\r\n| `parties` | Yes | `string[]` | Contracting parties |\r\n| `terms` | Yes | `string` | Contract terms |\r\n| `governingLaw` | Yes | `string` | Governing law jurisdiction |\r\n| `sector` | No | `Sector` | Sector for terminology tailoring |\r\n\r\n**Output** (`SowContractGeneratorOutputSchema`):\r\n- `sowMarkdown` — `string` (full SOW markdown)\r\n- `docxPath?` — `string` (optional exported path)\r\n- `clauses[]` — `string[]`\r\n- `changeControlProcedure` — `string`\r\n- `acceptanceCriteria[]` — `string[]`\r\n\r\n**Where to use:** Contract generation, SOW drafting, statement of work for client engagements.\r\n\r\n**Example prompt:**\r\n> \"Generate a `public_gds`-tailored SOW for a digital service with milestones using `sow_and_contract_generator`.\"\r\n\r\n---\r\n\r\n#### 1.5 `change_request_impact_analyzer`\r\n**Purpose:** Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost.\r\n\r\n**Input schema** (`ChangeRequestImpactAnalyzerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `changeDescription` | Yes | `string` (min 1) | Description of the proposed change |\r\n| `currentPlan` | Yes | `Record<string, unknown>` | Current plan baseline |\r\n| `baseline` | No | `Record<string, unknown>` | Optional original baseline |\r\n\r\n**Output** (`ChangeRequestImpactAnalyzerOutputSchema`):\r\n- `impactOnEffortHours` — `number`\r\n- `impactOnScheduleDays` — `number`\r\n- `impactOnCost` — `number`\r\n- `riskLevel` — `\"LOW\" \\| \"MEDIUM\" \\| \"HIGH\"`\r\n- `recommendation` — `\"ACCEPT\" \\| \"REJECT\" \\| \"ESCALATE\"`\r\n\r\n**Where to use:** Change control boards, scope change assessment, commercial variation analysis.\r\n\r\n**Example prompt:**\r\n> \"Analyze a mid-build scope change's cost and schedule impact against the SOW baseline using `change_request_impact_analyzer`.\"\r\n\r\n---\r\n\r\n### Module 2 — Governance, Public Sector, Compliance (4 tools)\r\n\r\n**Package:** `packages/skills-commercial`\r\n\r\n#### 2.1 `project_and_team_charter_generator`\r\n**Purpose:** Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix.\r\n\r\n**Input schema** (`ProjectTeamCharterGeneratorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `project` | Yes | `{ id: uuid, name, description, sponsor }` | Project identification |\r\n| `stakeholders[]` | Yes | `array[{ id: uuid, name, role, influence: 1-5, interest: 1-5 }]` | Stakeholder roster |\r\n| `methodology` | Yes | `Methodology` | Delivery methodology |\r\n| `sector` | Yes | `Sector` | Sector for terminology |\r\n| `teamTopologyPreference` | No | `string` | Preferred team topology |\r\n\r\n**Output** (`ProjectTeamCharterGeneratorOutputSchema`):\r\n- `charter` — `string` (charter markdown)\r\n- `pid?` — `string` (PRINCE2 PID)\r\n- `raci[]` — `{ activity, roles: Record<string, \"R\"\\|\"A\"\\|\"C\"\\|\"I\"> }`\r\n- `teamTopology` — `string`\r\n- `workingAgreements[]` — `string[]`\r\n\r\n**Where to use:** Project initiation, PRINCE2 PID, team onboarding, governance setup.\r\n\r\n**Example prompt:**\r\n> \"Draft a PRINCE2 PID with a RACI matrix for a new initiative using `project_and_team_charter_generator` with sector `public_gds`.\"\r\n\r\n---\r\n\r\n#### 2.2 `governance_and_compliance_auditor`\r\n**Purpose:** Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA.\r\n\r\n**Input schema** (`GovernanceComplianceAuditorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `artifacts[]` | Yes | `array[{ id: uuid, type, content, url? }]` | Artifacts to audit |\r\n| `framework` | Yes | `ComplianceFramework` | `gds_14_point\\|iso_27001\\|iso_9001\\|soc2_type_ii\\|wcag_2_2_aa` |\r\n| `gate` | No | `\"alpha\"\\|\"beta\"\\|\"live\"\\|\"stage_boundary\"\\|\"tranche\"` | Gate filter for applicable rules |\r\n\r\n**Output** (`GovernanceComplianceAuditorOutputSchema`):\r\n- `results[]` — `{ controlId, control, status: \"PASS\"\\|\"FAIL\"\\|\"PARTIAL\"\\|\"NOT_APPLICABLE\", evidence, gap?, remediation? }`\r\n- `overallScore` — `number` (0..100)\r\n- `gateRecommendation` — `\"PASS\"\\|\"FAIL\"\\|\"CONDITIONAL_PASS\"`\r\n\r\n**Where to use:** GDS service standard audits, ISO 27001 compliance, SOC 2 readiness, WCAG accessibility audits, gate reviews.\r\n\r\n**Example prompt:**\r\n> \"Run a GDS 14-point service standard audit with sector `public_gds` using `governance_and_compliance_auditor` against `gds_14_point`, `iso_27001`, and `wcag_2_2_aa`.\"\r\n\r\n---\r\n\r\n#### 2.3 `raid_and_decision_log_manager`\r\n**Purpose:** RAID log with probability × impact scoring, mitigation playbooks and ADR list.\r\n\r\n**Input schema** (`RaidDecisionLogManagerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `raidEntries[]` | No | `array[{ type: \"risk\\|assumption\\|issue\\|dependency\", title, description, owner, impact: 1-5, probability: 1-5, status: \"open\\|mitigating\\|closed\" }]` | RAID entries |\r\n| `adrIds[]` | No | `string[]` | Linked Architecture Decision Record IDs |\r\n\r\n**Output** (`RaidDecisionLogManagerOutputSchema`):\r\n- `raidLog` — `string` (formatted RAID log)\r\n- `decisions[]` — `{ id: uuid, decision, rationale, alternatives[], stakeholders[], date }`\r\n- `openRisks[]` — `{ id: uuid, risk, score, mitigation }`\r\n- `overdueActions[]` — `string[]`\r\n\r\n**Where to use:** Risk registers, issue tracking, assumption logging, dependency management, decision records.\r\n\r\n**Example prompt:**\r\n> \"Maintain a RAID log with scored risks, mitigations, and linked ADRs using `raid_and_decision_log_manager`.\"\r\n\r\n---\r\n\r\n#### 2.4 `stakeholder_and_comms_planner`\r\n**Purpose:** Power/Interest matrix and communication cadence plan with RACI overlap flags.\r\n\r\n**Input schema** (`StakeholderCommsPlannerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `stakeholders[]` | Yes | `array[{ id: uuid, name, role?, influence: 1-5, interest: 1-5 }]` | Stakeholder roster |\r\n| `projectPhases[]` | Yes | `string[]` | Project phase names |\r\n| `commsCadence` | Yes | `Record<string, string>` | Phase → cadence mapping |\r\n\r\n**Output** (`StakeholderCommsPlannerOutputSchema`):\r\n- `commsPlan[]` — `{ stakeholderId: uuid, channel, frequency, owner, template, nextDue? }`\r\n- `raciOverlap[]` — `string[]`\r\n\r\n**Where to use:** Stakeholder communication planning, executive comms, RACI overlap detection.\r\n\r\n**Example prompt:**\r\n> \"Produce a comms cadence plan for executive and delivery stakeholders with RACI overlap flags using `stakeholder_and_comms_planner`.\"\r\n\r\n---\r\n\r\n### Module 3 — Financials, Project Costs, Margin & Funding (4 tools)\r\n\r\n**Package:** `packages/skills-commercial`\r\n\r\n#### 3.1 `ratecard_and_resource_cost_modeler`\r\n**Purpose:** Blended rate, role cost model, monthly burn and gross-margin quote.\r\n\r\n**Input schema** (`RatecardResourceCostModelerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `roles[]` | Yes | `array[{ role, rate: number >=0, allocationPct: number (0-100) }]` | Role rate cards |\r\n| `onshoreOffshoreMix` | Yes | `number` (0-1) | Onshore/offshore blend ratio |\r\n| `marginTargetPct` | Yes | `number` (0-100) | Target gross margin % |\r\n| `overheadPct` | Yes | `number` (0-100) | Overhead % |\r\n\r\n**Output** (`RatecardResourceCostModelerOutputSchema`):\r\n- `blendedRate` — `number` (>=0)\r\n- `costModel[]` — `{ role, monthlyCost: number >=0 }`\r\n- `monthlyBurn` — `number` (>=0)\r\n- `quote` — `{ revenue, cost, grossMarginPct }`\r\n\r\n**Where to use:** Rate card modeling, burn rate calculation, commercial quotes, margin analysis.\r\n\r\n**Example prompt:**\r\n> \"Model monthly burn and gross margin for a 6-squad delivery program using `ratecard_and_resource_cost_modeler`.\"\r\n\r\n---\r\n\r\n#### 3.2 `budget_and_evm_controller`\r\n**Purpose:** Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status.\r\n\r\n**Input schema** (`BudgetEvmControllerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `pv` | Yes | `number` | Planned Value |\r\n| `ev` | Yes | `number` | Earned Value |\r\n| `ac` | Yes | `number` | Actual Cost |\r\n| `bac` | Yes | `number` | Budget at Completion |\r\n| `periodLabel` | Yes | `string` | Reporting period label |\r\n\r\n**Output** (`BudgetEvmControllerOutputSchema`):\r\n- `cv` — `number\\|null` (Cost Variance)\r\n- `sv` — `number` (Schedule Variance)\r\n- `cpi` — `number\\|null` (Cost Performance Index)\r\n- `spi` — `number` (Schedule Performance Index)\r\n- `eac` — `number\\|null` (Estimate at Completion)\r\n- `etc` — `number\\|null` (Estimate to Complete)\r\n- `vac` — `number\\|null` (Variance at Completion)\r\n- `tcpi` — `number\\|null` (To Complete Performance Index)\r\n- `status` — `\"ON_TRACK\" \\| \"AT_RISK\" \\| \"OFF_TRACK\"`\r\n\r\n**Where to use:** EVM health checks, cost/schedule variance analysis, forecast-at-completion, project financial controls.\r\n\r\n**Example prompt:**\r\n> \"Compute EVM health (CPI/SPI) and forecast Estimate at Completion (EAC) using `budget_and_evm_controller`.\"\r\n\r\n---\r\n\r\n#### 3.3 `funding_and_milestone_billing_planner`\r\n**Purpose:** CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls.\r\n\r\n**Input schema** (`FundingMilestoneBillingPlannerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `totalBudget` | Yes | `number` (>=0) | Total program budget |\r\n| `tranches[]` | Yes | `array[{ name, pct: number (0-100), gateCriteria[] }]` | Funding tranches |\r\n| `milestones[]` | Yes | `array[{ name, date: datetime, deliverable }]` | Milestone schedule |\r\n| `capexOpexSplit` | Yes | `tuple[number, number]` | CapEx/OpEx percentage split |\r\n\r\n**Output** (`FundingMilestoneBillingPlannerOutputSchema`):\r\n- `fundingPlan[]` — `{ tranche, amount: number >=0, gateCriteria[], status: \"planned\"\\|\"released\"\\|\"withheld\" }`\r\n- `invoiceSchedule[]` — `{ milestone, amount: number >=0, dueDate: datetime, type: \"CapEx\"\\|\"OpEx\" }`\r\n\r\n**Where to use:** Funding tranche planning, milestone billing, CapEx/OpEx budgeting, spend controls.\r\n\r\n**Example prompt:**\r\n> \"Lay out CapEx funding tranches tied to milestone gates with spend controls using `funding_and_milestone_billing_planner`.\"\r\n\r\n---\r\n\r\n#### 3.4 `cost_of_delay_and_roi_calculator`\r\n**Purpose:** WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator.\r\n\r\n**Input schema** (`CostOfDelayRoiCalculatorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `valuePerPeriod` | Yes | `number` | Value delivered per time period |\r\n| `delayPeriods` | Yes | `number` (int, >=0) | Number of delay periods |\r\n| `investment` | Yes | `number` (>=0) | Initial investment |\r\n| `cashflows[]` | Yes | `array[{ period: int >=0, amount }]` | Cash flow series |\r\n| `discountRate` | Yes | `number` | Discount rate for NPV |\r\n\r\n**Output** (`CostOfDelayRoiCalculatorOutputSchema`):\r\n- `wsjf` — `number` (Weighted Shortest Job First)\r\n- `cd3` — `number` (Cost of Delay divided by Duration cubed)\r\n- `npv` — `number` (Net Present Value)\r\n- `paybackPeriod` — `number\\|null`\r\n- `roiPct` — `number`\r\n\r\n**Where to use:** Initiative prioritization, ROI analysis, cost of delay, portfolio ranking.\r\n\r\n**Example prompt:**\r\n> \"Rank a portfolio of initiatives by WSJF and cost of delay using `cost_of_delay_and_roi_calculator`.\"\r\n\r\n---\r\n\r\n### Module 4 — Product Strategy, Roadmaps & Master Project Planner (3 tools)\r\n\r\n**Package:** `packages/skills-roadmaps-vsm` (`@cadence-os/mcp-skills-roadmaps-vsm`)\r\n\r\n#### 4.1 `product_roadmap_builder`\r\n**Purpose:** Outcome-based Now/Next/Later roadmaps aligned to strategic themes & OKRs.\r\n\r\n**Input schema** (`ProductRoadmapBuilderInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `objectives[]` | Yes | `array[{ id: uuid, outcome, successMetric }]` | Strategic objectives |\r\n| `initiatives[]` | Yes | `array[{ id, objectiveId?, effort, value }]` | Initiatives |\r\n| `timeframe` | Yes | `\"quarterly\"\\|\"half\"\\|\"year\"` | Planning horizon |\r\n\r\n**Output** (`ProductRoadmapBuilderOutputSchema`):\r\n- `roadmap[]` — `{ horizon: \"Now\"\\|\"Next\"\\|\"Later\", items[]: { id, initiativeId, outcome, targetDate? }, metrics[] }`\r\n\r\n**Where to use:** Product roadmap creation, OKR alignment, horizon planning.\r\n\r\n**Example prompt:**\r\n> \"Build a Now/Next/Later roadmap for Q3 OKRs using `product_roadmap_builder`.\"\r\n\r\n---\r\n\r\n#### 4.2 `team_and_art_roadmap_planner`\r\n**Purpose:** Multi-squad / SAFe ART Program Board swimlanes with cross-team dependencies and capacity bottleneck detection.\r\n\r\n**Input schema** (`TeamArtRoadmapPlannerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `squads[]` | Yes | `array[{ id: uuid, name, capacity: number >=0 }]` | Squad roster |\r\n| `dependencies[]` | Yes | `array[{ from: uuid, to: uuid, type }]` | Cross-squad dependencies |\r\n| `piCadenceWeeks` | Yes | `number` (int, positive) | PI length in weeks |\r\n\r\n**Output** (`TeamArtRoadmapPlannerOutputSchema`):\r\n- `programBoard[]` — `{ squadId, piObjectives[], dependenciesOnOtherSquads[] }`\r\n- `crossTeamDependencies[]` — `string[]`\r\n- `syncCadence` — `string`\r\n\r\n**Where to use:** SAFe PI planning, program board creation, dependency management, multi-squad coordination.\r\n\r\n**Example prompt:**\r\n> \"Lay out an ART Program Board with dependency swimlanes for a PI using `team_and_art_roadmap_planner`.\"\r\n\r\n---\r\n\r\n#### 4.3 `master_project_planner`\r\n**Purpose:** Deterministic CPM forward/backward pass (ES/EF/LS/LF, floats, critical path), cycle detection, baseline variance, and crashing/fast-tracking compression.\r\n\r\n**Input schema** (`MasterProjectPlannerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `tasks[]` | Yes | `array[{ id, name, durationDays: int positive, dependencies[], resources[] }]` | Task network |\r\n| `baseline` | No | `Record<string, number>` | Baseline duration by task |\r\n| `resourceConstraints` | Yes | `Record<string, number>` | Resource limits |\r\n\r\n**Output** (`MasterProjectPlannerOutputSchema`):\r\n- `criticalPath` — `string[]`\r\n- `totalFloat` — `Record<string, number>`\r\n- `taskSchedule[]` — `{ taskId, es, ef, ls, lf, totalFloat, freeFloat, isCritical }`\r\n- `resourceLeveledSchedule[]` — `{ task, start, end, resource }`\r\n- `baselineVariance[]` — `{ task, baselineDays, actualDays, variance }`\r\n- `compressionOptions[]` — `{ option, daysSaved, costIncrease }`\r\n\r\n**Where to use:** CPM scheduling, critical path analysis, schedule compression, resource leveling.\r\n\r\n**Example prompt:**\r\n> \"Run a CPM schedule showing the critical path and total float for each activity using `master_project_planner`.\"\r\n\r\n---\r\n\r\n### Module 5 — Value Stream Management & Lean Flow (3 tools)\r\n\r\n**Package:** `packages/skills-roadmaps-vsm`\r\n\r\n#### 5.1 `value_stream_mapper`\r\n**Purpose:** Idea-to-production value stream map: total process/lead time, rolled %C&A, and flow efficiency PT/LT.\r\n\r\n**Input schema** (`ValueStreamMapperInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `processSteps[]` | Yes | `array[{ id, name, processTimeHours, waitTimeHours, cAndAPercent: 0-100 }]` | Value stream steps |\r\n\r\n**Output** (`ValueStreamMapperOutputSchema`):\r\n- `totalLeadTimeHours` — `number` (>=0)\r\n- `totalProcessTimeHours` — `number` (>=0)\r\n- `pctCAndA` — `number` (0-100)\r\n- `flowEfficiencyPct` — `number` (0-100)\r\n- `valueAddedRatio` — `number` (0-100)\r\n- `steps[]` — `{ id, leadTimeSharePct: 0-100 }`\r\n\r\n**Where to use:** VSM mapping, lead time analysis, flow efficiency measurement, % complete & accurate.\r\n\r\n**Example prompt:**\r\n> \"Map idea-to-production lead time and rolled % complete & accurate using `value_stream_mapper`.\"\r\n\r\n---\r\n\r\n#### 5.2 `bottleneck_and_waste_analyzer`\r\n**Purpose:** Little's Law constraint analysis with queue/rework waste classification and recommended WIP limits.\r\n\r\n**Input schema** (`BottleneckWasteAnalyzerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `queueLengths` | Yes | `Record<string, number >=0>` | Queue lengths by step |\r\n| `cycleTimes` | Yes | `Record<string, number >=0>` | Cycle times by step |\r\n| `wip` | Yes | `number` (>=0) | Current WIP |\r\n\r\n**Output** (`BottleneckWasteAnalyzerOutputSchema`):\r\n- `bottleneckStepId` — `string\\|null`\r\n- `wasteTypes[]` — `(\"WAITING\"\\|\"REWORK\"\\|\"OVERPRODUCTION\"\\|\"HANDOFF\")[]`\r\n- `littleLawValidation` — `{ L, lambda, W, consistent: boolean }`\r\n- `recommendedWipLimits` — `Record<string, int >=0>`\r\n\r\n**Where to use:** Bottleneck identification, waste classification, WIP limit setting, Little's Law validation.\r\n\r\n**Example prompt:**\r\n> \"Classify rework waste and set recommended WIP limits via Little's Law using `bottleneck_and_waste_analyzer`.\"\r\n\r\n---\r\n\r\n#### 5.3 `flow_efficiency_optimizer`\r\n**Purpose:** Simulates queue reduction, rework elimination, and batch-size improvements to forecast lead-time savings.\r\n\r\n**Input schema** (`FlowEfficiencyOptimizerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `currentVsm` | Yes | `ValueStreamMapperOutput` | Output from `value_stream_mapper` |\r\n| `wipLimits` | No | `Record<string, number >=0>` | Proposed WIP limits |\r\n\r\n**Output** (`FlowEfficiencyOptimizerOutputSchema`):\r\n- `optimizedWipLimits` — `Record<string, number >=0>`\r\n- `expectedFlowEfficiencyPct` — `number` (0-100)\r\n- `experiments[]` — `{ hypothesis, change, successMetric }`\r\n\r\n**Where to use:** Flow improvement experiments, batch size optimization, lead-time reduction forecasting.\r\n\r\n**Example prompt:**\r\n> \"Forecast lead-time savings from halving the average batch size using `flow_efficiency_optimizer`.\"\r\n\r\n---\r\n\r\n### Module 6 — Backlog Engineering & Product Discovery (3 tools)\r\n\r\n**Package:** `packages/skills-agile-delivery` (`@cadence-os/mcp-skills-agile-delivery`)\r\n\r\n#### 6.1 `epic_and_story_decomposer`\r\n**Purpose:** Breaks Initiatives/PRDs/SOW deliverables into Epics → Features → Vertical-Sliced User Stories → Subtasks (MoSCoW / XP).\r\n\r\n**Input schema** (`EpicStoryDecomposerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `initiative` | Yes | `string` (min 1) | Initiative/PRD description |\r\n| `methodology` | Yes | `Methodology` | Delivery methodology |\r\n| `userPersonas[]` | Yes | `array[{ name, goal, pain }]` | User personas |\r\n| `sizeCap` | No | `number` (int, positive) | Max story size cap |\r\n\r\n**Output** (`EpicStoryDecomposerOutputSchema`):\r\n- `epics[]` — `{ id: uuid, name, objective }`\r\n- `features[]` — `{ id: uuid, epicId, name }`\r\n- `stories[]` — `{ id: uuid, featureId, title, description, sizePoints: int positive, moscoW: \"M\"\\|\"S\"\\|\"C\"\\|\"W\", persona }`\r\n- `subtasks[]` — `{ id: uuid, storyId, name }`\r\n\r\n**Where to use:** PRD decomposition, user story writing, MoSCoW prioritization, backlog creation.\r\n\r\n**Example prompt:**\r\n> \"Decompose a PRD into vertical-sliced user stories with MoSCoW prioritization using `epic_and_story_decomposer`.\"\r\n\r\n---\r\n\r\n#### 6.2 `acceptance_criteria_and_bdd_writer`\r\n**Purpose:** Generates strict Gherkin Given/When/Then scenarios, negative/edge cases, and NFRs for security, performance, and WCAG 2.2.\r\n\r\n**Input schema** (`AcceptanceCriteriaBddWriterInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `story` | Yes | `{ id: uuid, title, description }` | User story |\r\n| `nfrs[]` | Yes | `array[{ type: \"performance\"\\|\"security\"\\|\"accessibility\"\\|\"scalability\", requirement }]` | Non-functional requirements |\r\n\r\n**Output** (`AcceptanceCriteriaBddWriterOutputSchema`):\r\n- `gherkin[]` — `{ scenario, given, when, then }`\r\n- `nfrTestabilityScore` — `number` (0-100)\r\n- `automatable` — `boolean`\r\n\r\n**Where to use:** BDD scenario writing, acceptance criteria, test automation planning, NFR documentation.\r\n\r\n**Example prompt:**\r\n> \"Write Gherkin scenarios plus negative and edge cases for a checkout user story using `acceptance_criteria_and_bdd_writer`.\"\r\n\r\n---\r\n\r\n#### 6.3 `backlog_hygiene_and_readiness_auditor`\r\n**Purpose:** Enforces Definition of Ready, flags stale items, missing estimates, orphan tasks, and duplicates.\r\n\r\n**Input schema** (`BacklogHygieneReadinessAuditorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `backlogItems[]` | Yes | `array[{ id: uuid, title, description, size: int positive, ac: boolean, priority: int positive, estimate: number >=0, owner }]` | Backlog items |\r\n| `dorChecklist[]` | Yes | `string[]` | Definition of Ready checklist |\r\n\r\n**Output** (`BacklogHygieneReadinessAuditorOutputSchema`):\r\n- `dorResults[]` — `{ itemId: uuid, ready: boolean, missing[] }`\r\n- `readinessPct` — `number` (0-100)\r\n- `recommendations[]` — `string[]`\r\n\r\n**Where to use:** Backlog grooming, DoR enforcement, stale item detection, orphan task cleanup.\r\n\r\n**Example prompt:**\r\n> \"Audit the backlog for DoR compliance and surface stale or orphaned items using `backlog_hygiene_and_readiness_auditor`.\"\r\n\r\n---\r\n\r\n### Module 7 — Sprint / PI Planning & Estimation (4 tools)\r\n\r\n**Package:** `packages/skills-agile-delivery`\r\n\r\n#### 7.1 `team_capacity_and_roster_calculator`\r\n**Purpose:** Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor, BAU tax, and onboarding ramp-up.\r\n\r\n**Input schema** (`TeamCapacityRosterCalculatorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `teamMembers[]` | Yes | `array[{ id: uuid, name, role, focusFactorPct: 0-100 }]` | Team roster |\r\n| `pto[]` | Yes | `array[{ memberId: uuid, days: int >=0 }]` | Planned time off |\r\n| `holidays[]` | Yes | `datetime[]` | Bank holidays |\r\n| `baUTaxPct` | Yes | `number` (0-100) | Business-as-usual tax % |\r\n| `rampUpPct` | Yes | `number` (0-100) | Onboarding ramp-up % |\r\n| `sprintLengthDays` | Yes | `number` (int, positive) | Sprint/PI length in days |\r\n\r\n**Output** (`TeamCapacityRosterCalculatorOutputSchema`):\r\n- `grossCapacityHours` — `number` (>=0)\r\n- `effectiveCapacityHours` — `number` (>=0)\r\n- `roster[]` — `{ memberId, availableDays, capacityHours }`\r\n\r\n**Where to use:** Sprint capacity planning, PI capacity, roster planning, availability forecasting.\r\n\r\n**Example prompt:**\r\n> \"Compute net PI capacity for an 8-person squad with PTO and BAU tax using `team_capacity_and_roster_calculator`.\"\r\n\r\n---\r\n\r\n#### 7.2 `velocity_and_predictability_analyzer`\r\n**Purpose:** Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion reliability %, and forecast range.\r\n\r\n**Input schema** (`VelocityPredictabilityAnalyzerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `historicalVelocities[]` | Yes | `array[number >=0]` | Historical sprint velocities |\r\n\r\n**Output** (`VelocityPredictabilityAnalyzerOutputSchema`):\r\n- `averageVelocity` — `number` (>=0)\r\n- `stdDev` — `number` (>=0)\r\n- `predictabilityPct` — `number` (0-100)\r\n- `forecastRange` — `tuple[number >=0, number >=0]`\r\n\r\n**Where to use:** Velocity tracking, predictability measurement, sprint forecasting.\r\n\r\n**Example prompt:**\r\n> \"Analyze rolling velocity and produce a forecast range for the next sprint using `velocity_and_predictability_analyzer`.\"\r\n\r\n---\r\n\r\n#### 7.3 `story_point_and_complexity_calibrator`\r\n**Purpose:** Anchors candidate stories against historical reference baselines to flag estimation drift.\r\n\r\n**Input schema** (`StoryPointComplexityCalibratorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `stories[]` | Yes | `array[{ id: uuid, title, description }]` | Candidate stories |\r\n| `referenceStoryId` | Yes | `string` (uuid) | Reference story ID |\r\n| `referencePoints` | Yes | `number` (int, positive) | Reference story points |\r\n\r\n**Output** (`StoryPointComplexityCalibratorOutputSchema`):\r\n- `calibrated[]` — `{ id: uuid, points: \"1\"\\|\"2\"\\|\"3\"\\|\"5\"\\|\"8\"\\|\"13\"\\|\"21\", rationale }`\r\n- `outliers[]` — `string[]`\r\n\r\n**Where to use:** Story point calibration, estimation consistency, planning poker anchoring.\r\n\r\n**Example prompt:**\r\n> \"Calibrate a candidate story's points against historical reference baselines using `story_point_and_complexity_calibrator`.\"\r\n\r\n---\r\n\r\n#### 7.4 `sprint_and_pi_plan_synthesizer`\r\n**Purpose:** Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to milestone plans and net capacity.\r\n\r\n**Input schema** (`SprintPiPlanSynthesizerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `backlog[]` | Yes | `array[{ id: uuid, sizePoints: int positive, priority: int positive, ready: boolean }]` | Backlog items |\r\n| `capacityHours` | Yes | `number` (>=0) | Net capacity hours |\r\n| `sprintGoal` | No | `string` | Draft sprint goal |\r\n| `piObjectives[]` | No | `string[]` | PI objectives |\r\n\r\n**Output** (`SprintPiPlanSynthesizerOutputSchema`):\r\n- `sprintGoal` — `string`\r\n- `committedStories[]` — `{ id: uuid, sizePoints: int positive }`\r\n- `committedPoints` — `number` (>=0)\r\n- `capacityUtilizationPct` — `number` (0-100)\r\n- `carryOver[]` — `string[]`\r\n- `piObjectivesMapping` — `Record<string, string[]>`\r\n\r\n**Where to use:** Sprint planning, PI objective setting, capacity-based commitment, carry-over management.\r\n\r\n**Example prompt:**\r\n> \"Draft PI Objectives for the upcoming PI aligned to milestone plans using `sprint_and_pi_plan_synthesizer`.\"\r\n\r\n---\r\n\r\n### Module 8 — Agile Execution & Daily Flow Operations (4 tools)\r\n\r\n**Package:** `packages/skills-agile-delivery`\r\n\r\n#### 8.1 `daily_standup_and_async_check_in_synthesizer`\r\n**Purpose:** Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into blocker-first standup updates.\r\n\r\n**Input schema** (`DailyStandupAndAsyncCheckInSynthesizerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `prs[]` | Yes | `array[{ id: uuid, number: int positive, title, author: uuid, status: \"open\\|merged\\|draft\", linkedWorkItemId?, ciStatus: \"passing\\|failing\\|pending\" }]` | Pull requests |\r\n| `ciRuns[]` | Yes | `array[{ id: uuid, pipeline, status: \"passing\\|failing\\|running\", durationMinutes }]` | CI/CD runs |\r\n| `ticketTransitions[]` | Yes | `array[{ ticketId: uuid, fromStatus, toStatus, transitionedAt, transitionedBy }]` | Ticket state changes |\r\n| `teamMembers[]` | Yes | `array[{ id: uuid, name, role, focusFactorPct }]` | Team roster |\r\n\r\n**Output** (`DailyStandupAndAsyncCheckInSynthesizerOutputSchema`):\r\n- `standupUpdates[]` — `{ memberId, memberName, yesterday, today, blockers[] }`\r\n- `blockers[]` — `{ id: uuid, description, ownerId, severity: \"low\\|medium\\|high\", acknowledged }`\r\n- `ciFailures[]` — `{ pipeline, durationMinutes, relatedWorkItemId? }`\r\n- `prStatus[]` — `{ prNumber, title, author, status, ciStatus, linkedWorkItemId? }`\r\n\r\n**Where to use:** Daily standup synthesis, blocker identification, CI failure correlation, PR status aggregation.\r\n\r\n**Example prompt:**\r\n> \"Synthesize a blocker-first standup update from open PRs and ticket transitions using `daily_standup_and_async_check_in_synthesizer`.\"\r\n\r\n---\r\n\r\n#### 8.2 `aging_wip_and_blocker_detector`\r\n**Purpose:** Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers.\r\n\r\n**Input schema** (`AgingWipAndBlockerDetectorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `workItems[]` | Yes | `array[{ id: uuid, title, status, cycleTimeHours, enteredStatusAt, assigneeId? }]` | Work items |\r\n| `cycleTimeSlaHours` | Yes | `number` (positive) | SLA threshold in hours |\r\n| `blockers[]` | Yes | `array[{ id, workItemId, description, acknowledged, acknowledgedAt? }]` | Blocker records |\r\n\r\n**Output** (`AgingWipAndBlockerDetectorOutputSchema`):\r\n- `agingItems[]` — `{ itemId, title, cycleTimeHours, slaHours, overByHours, assigneeId? }`\r\n- `unacknowledgedBlockers[]` — `{ blockerId, workItemId, description, ageHours }`\r\n- `escalations[]` — `string[]`\r\n\r\n**Where to use:** Aging WIP identification, blocker escalation, SLA breach detection, flow governance.\r\n\r\n**Example prompt:**\r\n> \"Flag WIP items past their cycle-time SLA and unacknowledged blockers using `aging_wip_and_blocker_detector`.\"\r\n\r\n---\r\n\r\n#### 8.3 `scope_creep_and_churn_guard`\r\n**Purpose:** Tracks mid-sprint scope additions, removals, and point re-estimates against sprint commitment baselines.\r\n\r\n**Input schema** (`ScopeCreepAndChurnGuardInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `initialCommitmentPoints` | Yes | `number` (int, >=0) | Sprint commitment baseline |\r\n| `additions[]` | Yes | `array[{ id, title, sizePoints, addedAt }]` | Mid-sprint additions |\r\n| `removals[]` | Yes | `array[{ id, title, sizePoints, removedAt }]` | Mid-sprint removals |\r\n| `reEstimates[]` | Yes | `array[{ id, title, oldPoints, newPoints, reEstimatedAt }]` | Point re-estimates |\r\n\r\n**Output** (`ScopeCreepAndChurnGuardOutputSchema`):\r\n- `scopeCreepPct` — `number` (0-100)\r\n- `churnPct` — `number` (0-100)\r\n- `netPointChange` — `number` (int)\r\n- `withinBaseline` — `boolean`\r\n- `additionsPoints` — `number` (int, >=0)\r\n- `removalsPoints` — `number` (int, >=0)\r\n- `reEstimateDelta` — `number` (int)\r\n\r\n**Where to use:** Scope creep detection, sprint churn monitoring, commitment protection.\r\n\r\n**Example prompt:**\r\n> \"Detect mid-sprint scope creep and point churn versus the sprint commitment baseline using `scope_creep_and_churn_guard`.\"\r\n\r\n---\r\n\r\n#### 8.4 `pr_to_workitem_traceability_auditor`\r\n**Purpose:** Verifies commits/PRs link to valid work items and approved Epic/SOW scope.\r\n\r\n**Input schema** (`PrToWorkitemTraceabilityAuditorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `prs[]` | Yes | `array[{ id: uuid, number: int positive, title, author: uuid, linkedWorkItemId?, linkedEpicId?, linkedSowId? }]` | PRs |\r\n| `workItems[]` | Yes | `array[{ id: uuid, title, status }]` | Work items |\r\n| `epics[]` | Yes | `array[{ id: uuid, name, approved: boolean }]` | Epics |\r\n| `sows[]` | Yes | `array[{ id: uuid, title, approved: boolean }]` | SOWs |\r\n\r\n**Output** (`PrToWorkitemTraceabilityAuditorOutputSchema`):\r\n- `traceabilityResults[]` — `{ prNumber, linkedWorkItem, linkedEpic, linkedSow, traceable }`\r\n- `unlinkedPRs[]` — `{ prNumber, title }`\r\n- `untrackedWorkItems[]` — `{ itemId, title }`\r\n- `traceabilityPct` — `number` (0-100)\r\n\r\n**Where to use:** PR traceability audits, commit-to-work-item linking, scope compliance verification.\r\n\r\n**Example prompt:**\r\n> \"Audit that every merged PR in the sprint traces to an approved work item using `pr_to_workitem_traceability_auditor`.\"\r\n\r\n---\r\n\r\n### Module 9 — Quality, Security, Compliance & Release Readiness (3 tools)\r\n\r\n**Package:** `packages/skills-agile-delivery`\r\n\r\n#### 9.1 `dod_and_gate_compliance_verifier`\r\n**Purpose:** Verifies Definition of Done: automated tests, peer review approvals, SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation.\r\n\r\n**Input schema** (`DodAndGateComplianceVerifierInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `workItem` | Yes | `{ id: uuid, title, type }` | Work item to verify |\r\n| `automatedTestsPassed` | Yes | `boolean` | Test suite result |\r\n| `testCoveragePct` | Yes | `number` (0-100) | Code coverage % |\r\n| `peerReviewApproved` | Yes | `boolean` | Peer review status |\r\n| `sastScanPassed` | Yes | `boolean` | SAST scan result |\r\n| `dastScanPassed` | Yes | `boolean` | DAST scan result |\r\n| `complianceEvidence[]` | Yes | `array[{ framework, evidenceId, valid }]` | Compliance evidence items |\r\n| `documentationComplete` | Yes | `boolean` | Documentation status |\r\n\r\n**Output** (`DodAndGateComplianceVerifierOutputSchema`):\r\n- `dodPassed` — `boolean`\r\n- `gateResults[]` — `{ gate, passed: boolean, evidence }`\r\n- `missingEvidence[]` — `string[]`\r\n- `complianceScore` — `number` (0-100)\r\n\r\n**Where to use:** DoD gate checks, release readiness verification, compliance evidence validation.\r\n\r\n**Example prompt:**\r\n> \"Verify the DoD gate (tests, reviews, SAST/DAST, evidence) before a release using `dod_and_gate_compliance_verifier`.\"\r\n\r\n---\r\n\r\n#### 9.2 `release_notes_and_changelog_generator`\r\n**Purpose:** Synthesizes merged PRs and completed tickets into technical changelogs, ops notes, and customer/citizen-facing release notes.\r\n\r\n**Input schema** (`ReleaseNotesAndChangelogGeneratorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `mergedPRs[]` | Yes | `array[{ id, number: int positive, title, author, mergedAt, labels[] }]` | Merged PRs |\r\n| `completedTickets[]` | Yes | `array[{ id, title, type: \"feature\"\\|\"bug\"\\|\"chore\", sizePoints }]` | Completed tickets |\r\n| `version` | Yes | `string` (min 1) | Release version |\r\n| `releaseDate` | Yes | `datetime` | Release date |\r\n\r\n**Output** (`ReleaseNotesAndChangelogGeneratorOutputSchema`):\r\n- `changelog` — `string` (technical changelog)\r\n- `opsNotes` — `string` (operations notes)\r\n- `customerReleaseNotes` — `string` (customer-facing notes)\r\n- `breakingChanges[]` — `string[]`\r\n- `featureCount` — `number` (int, >=0)\r\n- `bugFixCount` — `number` (int, >=0)\r\n\r\n**Where to use:** Release notes generation, changelog creation, customer communications, ops handoff.\r\n\r\n**Example prompt:**\r\n> \"Generate citizen-facing release notes from the last two weeks of merged PRs using `release_notes_and_changelog_generator`.\"\r\n\r\n---\r\n\r\n#### 9.3 `deployment_risk_and_readiness_scorer`\r\n**Purpose:** Scores release risk by diff size, critical module churn, test coverage delta, and rollback readiness.\r\n\r\n**Input schema** (`DeploymentRiskAndReadinessScorerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `diffSizeLines` | Yes | `number` (int, >=0) | Lines changed |\r\n| `criticalModuleCount` | Yes | `number` (int, >=0) | Critical modules touched |\r\n| `testCoverageDeltaPct` | Yes | `number` (-100 to 100) | Coverage change |\r\n| `rollbackPlanExists` | Yes | `boolean` | Rollback plan status |\r\n| `featureFlagsCount` | Yes | `number` (int, >=0) | Feature flag count |\r\n\r\n**Output** (`DeploymentRiskAndReadinessScorerOutputSchema`):\r\n- `riskScore` — `number` (0-100)\r\n- `riskLevel` — `\"LOW\"\\|\"MEDIUM\"\\|\"HIGH\"\\|\"CRITICAL\"`\r\n- `riskFactors[]` — `string[]`\r\n- `readinessChecklist[]` — `{ item, passed: boolean }`\r\n\r\n**Where to use:** Release risk scoring, go/no-go decisions, deployment readiness, rollback planning.\r\n\r\n**Example prompt:**\r\n> \"Score release risk ahead of a production deploy and recommend go/no-go using `deployment_risk_and_readiness_scorer`.\"\r\n\r\n---\r\n\r\n### Module 10 — ITIL 4 & ServiceOps Bridge (2 tools)\r\n\r\n**Package:** `packages/skills-agile-delivery`\r\n\r\n#### 10.1 `change_enablement_and_cab_assessor`\r\n**Purpose:** Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness, blast radius, and backout plans.\r\n\r\n**Input schema** (`ChangeEnablementAndCabAssessorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `changeType` | Yes | `\"standard\"\\|\"normal\"\\|\"emergency\"` | ITIL change category |\r\n| `affectedServices[]` | Yes | `string[]` (min 1) | Services impacted |\r\n| `blastRadius` | Yes | `\"localized\"\\|\"regional\"\\|\"global\"` | Blast radius |\r\n| `backoutPlanExists` | Yes | `boolean` | Backout plan status |\r\n| `cabApproval[]` | Yes | `array[{ approverId: uuid, name, role, approved }]` | CAB approvers |\r\n| `changeWindow` | Yes | `string` (min 1) | Scheduled change window |\r\n\r\n**Output** (`ChangeEnablementAndCabAssessorOutputSchema`):\r\n- `changeCategory` — `string`\r\n- `cabReady` — `boolean`\r\n- `blastRadiusAssessment` — `string`\r\n- `backoutPlanValid` — `boolean`\r\n- `recommendedApprovers[]` — `string[]`\r\n- `riskLevel` — `\"LOW\"\\|\"MEDIUM\"\\|\"HIGH\"`\r\n\r\n**Where to use:** ITIL change management, CAB readiness assessment, change classification, backout planning.\r\n\r\n**Example prompt:**\r\n> \"Classify a proposed change as Standard / Normal / Emergency for CAB review using `change_enablement_and_cab_assessor`.\"\r\n\r\n---\r\n\r\n#### 10.2 `incident_and_problem_flow_correlator`\r\n**Purpose:** Correlates production incidents/problems back to backlog technical debt items, root-cause trends, and DORA MTTR/CFR impact.\r\n\r\n**Input schema** (`IncidentAndProblemFlowCorrelatorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `incidents[]` | Yes | `array[{ id: uuid, title, severity: \"P1\"\\|\"P2\"\\|\"P3\"\\|\"P4\", resolvedAt, createdAt }]` | Incidents |\r\n| `problems[]` | Yes | `array[{ id: uuid, title, rootCause, status }]` | Problems |\r\n| `techDebtItems[]` | Yes | `array[{ id, title, severity, linkedProblemId? }]` | Technical debt items |\r\n| `mttrMinutes` | Yes | `number` (>=0) | Mean time to resolve |\r\n| `cfrPct` | Yes | `number` (0-100) | Change failure rate % |\r\n\r\n**Output** (`IncidentAndProblemFlowCorrelatorOutputSchema`):\r\n- `correlations[]` — `{ incidentId, linkedProblemId?, linkedTechDebtId?, correlationType }`\r\n- `rootCauseTrends[]` — `string[]`\r\n- `doraImpact` — `{ mttrMinutes, cfrPct }`\r\n- `recommendedActions[]` — `string[]`\r\n\r\n**Where to use:** Incident-to-tech-debt correlation, problem management, root cause analysis, DORA impact tracking.\r\n\r\n**Example prompt:**\r\n> \"Correlate a P1 incident to related tech-debt items and MTTR impact using `incident_and_problem_flow_correlator`.\"\r\n\r\n---\r\n\r\n### Module 11 — Metrics, Monte Carlo Forecasting & DORA (3 tools)\r\n\r\n**Package:** `packages/skills-metrics-reporting` (`@cadence-os/mcp-skills-metrics-reporting`)\r\n\r\n#### 11.1 `flow_metrics_engine`\r\n**Purpose:** Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP count, Flow Efficiency, and Aging WIP.\r\n\r\n**Input schema** (`FlowMetricsEngineInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `workItems[]` | Yes | `array[{ id, title, status, createdAt, startedAt?, completedAt?, enteredStatusAt, cycleTimeHours?, leadTimeHours? }]` | Work items |\r\n| `timeWindowStart` | Yes | `datetime` | Window start |\r\n| `timeWindowEnd` | Yes | `datetime` | Window end |\r\n| `workflowStates[]` | No | `string[]` | Workflow state names |\r\n| `wipLimit` | No | `number` (int, >=0) | WIP limit |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n\r\n**Output** (`FlowMetricsEngineOutputSchema`):\r\n- `cycleTime` — `{ p50, p85, p95, mean }`\r\n- `leadTime` — `{ p50, p85, p95, mean }`\r\n- `throughput` — `number` (int, >=0)\r\n- `wipCount` — `number` (int, >=0)\r\n- `flowEfficiencyPct` — `number` (0-100)\r\n- `agingWip[]` — `{ itemId, title, cycleTimeHours, overByHours }`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Cycle time analysis, flow efficiency, WIP monitoring, aging work identification.\r\n\r\n**Example prompt:**\r\n> \"Compute cycle-time percentiles and aging WIP for the current board using `flow_metrics_engine`.\"\r\n\r\n---\r\n\r\n#### 11.2 `monte_carlo_delivery_forecaster`\r\n**Purpose:** Runs seeded 10,000-trial throughput simulations for completion-date and throughput forecasting with cold-start fallback.\r\n\r\n**Input schema** (`MonteCarloDeliveryForecasterInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `historicalThroughput[]` | Yes | `array[number >=0]` | Historical throughput data |\r\n| `mode` | Yes | `\"forecast-completion-date\"\\|\"forecast-throughput\"` | Forecast mode |\r\n| `itemsRemaining` | No | `number` (int, >=0) | Items left to deliver |\r\n| `targetDate` | No | `datetime` | Target completion date |\r\n| `trials` | No | `number` (int, positive, default 10000) | Simulation trials |\r\n| `seed` | No | `number` (int, >=0) | Random seed |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n\r\n**Output** (`MonteCarloDeliveryForecasterOutputSchema`):\r\n- `trials` — `number` (int, positive)\r\n- `seed?` — `number` (int, >=0)\r\n- `p50/p70/p85/p95` — `{ completionDate?, itemCount? }`\r\n- `coldStart` — `boolean`\r\n- `fallbackUsed` — `boolean`\r\n- `forecastSummary` — `string`\r\n- `confidenceInterval` — `tuple[datetime?, datetime?]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Delivery date forecasting, throughput simulation, probabilistic planning, commitment setting.\r\n\r\n**Example prompt:**\r\n> \"Run a seeded 10,000-trial completion-date forecast for the current backlog using `monte_carlo_delivery_forecaster`.\"\r\n\r\n---\r\n\r\n#### 11.3 `dora_and_devops_metrics_aggregator`\r\n**Purpose:** Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR and DORA Elite/High/Medium/Low tier.\r\n\r\n**Input schema** (`DoraAndDevopsMetricsAggregatorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `deployments[]` | Yes | `array[{ id, environment, deployedAt, success, changeFailure? }]` | Deployment records |\r\n| `leadTimes[]` | Yes | `array[{ id, minutes }]` | Lead time samples |\r\n| `mttrMinutes` | Yes | `number` (>=0) | Mean time to recover |\r\n| `deploymentFrequencyPerWeek` | Yes | `number` (>=0) | Deployments per week |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n\r\n**Output** (`DoraAndDevopsMetricsAggregatorOutputSchema`):\r\n- `deploymentFrequencyPerWeek` — `number` (>=0)\r\n- `leadTimeForChanges` — `{ p50, p85, p95, mean }`\r\n- `changeFailureRatePct` — `number` (0-100)\r\n- `mttrMinutes` — `number` (>=0)\r\n- `doraTier` — `\"ELITE\"\\|\"HIGH\"\\|\"MEDIUM\"\\|\"LOW\"`\r\n- `recommendations[]` — `string[]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** DORA metrics calculation, DevOps performance assessment, tier classification, improvement recommendations.\r\n\r\n**Example prompt:**\r\n> \"Compute the team's DORA tier and Change Failure Rate using `dora_and_devops_metrics_aggregator`.\"\r\n\r\n---\r\n\r\n### Module 12 — Executive Delivery Reporting & Portfolio Governance (2 tools)\r\n\r\n**Package:** `packages/skills-metrics-reporting`\r\n\r\n#### 12.1 `executive_steering_report_generator`\r\n**Purpose:** Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status, PRINCE2 Highlight Report, milestone burnup, EVM health, Top RAIDs and Decisions Needed.\r\n\r\n**Input schema** (`ExecutiveSteeringReportGeneratorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `reportType` | Yes | `\"weekly\"\\|\"monthly\"\\|\"board\"\\|\"client\"` | Report type |\r\n| `periodStart` | Yes | `datetime` | Period start |\r\n| `periodEnd` | Yes | `datetime` | Period end |\r\n| `squadName` | Yes | `string` (min 1) | Squad/program name |\r\n| `milestones[]` | Yes | `array[{ id, name, targetDate, completed, actualDate? }]` | Milestones |\r\n| `raids[]` | Yes | `array[{ id, type: \"risk\\|assumption\\|issue\\|dependency\", title, impact: 1-5, probability: 1-5, status }]` | RAID items |\r\n| `budget` | Yes | `{ total, spent, bac, ev, pv, ac }` | Budget/EVM data |\r\n| `decisionsNeeded[]` | Yes | `array[{ id, title, description, dueDate }]` | Decisions required |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`ExecutiveSteeringReportGeneratorOutputSchema`):\r\n- `reportId` — `string` (uuid)\r\n- `reportType` — `\"weekly\"\\|\"monthly\"\\|\"board\"\\|\"client\"`\r\n- `period` — `{ start, end }`\r\n- `ragStatus` — `\"RED\"\\|\"AMBER\"\\|\"GREEN\"`\r\n- `ragRationale` — `string`\r\n- `highlightReport` — `{ projectStatus, milestoneSummary, topRisks[], decisionsRequired[] }`\r\n- `milestoneBurnup[]` — `{ milestone, plannedPct, actualPct }`\r\n- `evmHealth` — `{ cpi?, spi?, status }`\r\n- `topRaids[]` — `string[]`\r\n- `decisionsNeeded[]` — `string[]`\r\n- `nextSteps[]` — `string[]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Board reporting, executive dashboards, PRINCE2 highlight reports, stakeholder updates.\r\n\r\n**Example prompt:**\r\n> \"Compile a board steering report with RAG status and top RAIDs using `executive_steering_report_generator`.\"\r\n\r\n---\r\n\r\n#### 12.2 `qbr_and_portfolio_rollup_synthesizer`\r\n**Purpose:** Aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn into QBR / Portfolio rollups.\r\n\r\n**Input schema** (`QbrAndPortfolioRollupSynthesizerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `quarter` | Yes | `string` (min 1) | Quarter label |\r\n| `squads[]` | Yes | `array[{ id: uuid, name, kpis: Record<string, number> }]` | Squad KPIs |\r\n| `okrs[]` | Yes | `array[{ id, objective, keyResults[]: { id, target, current, confidence: 0-100 } }]` | OKRs |\r\n| `dependencies[]` | Yes | `array[{ id, from, to, type, risk: \"LOW\"\\|\"MEDIUM\"\\|\"HIGH\" }]` | Cross-team dependencies |\r\n| `budgetBurn[]` | Yes | `array[{ project, planned: number >=0, actual: number >=0 }]` | Budget burn |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`QbrAndPortfolioRollupSynthesizerOutputSchema`):\r\n- `rollupId` — `string` (uuid)\r\n- `quarter` — `string`\r\n- `portfolioKpis` — `Record<string, number>`\r\n- `okrProgress[]` — `{ objective, progressPct, status }`\r\n- `dependencyRisks[]` — `string[]`\r\n- `budgetBurn[]` — `{ project, variancePct, status }`\r\n- `squadRollups[]` — `{ squadId, squadName, kpiSummary }`\r\n- `executiveSummary` — `string`\r\n- `recommendations[]` — `string[]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** QBR preparation, portfolio rollup, OKR tracking, budget variance analysis.\r\n\r\n**Example prompt:**\r\n> \"Synthesize a quarterly business review portfolio rollup across squads using `qbr_and_portfolio_rollup_synthesizer`.\"\r\n\r\n---\r\n\r\n### Module 13 — Retrospectives & Continuous Improvement (2 tools)\r\n\r\n**Package:** `packages/skills-metrics-reporting`\r\n\r\n#### 13.1 `retro_evidence_and_sentiment_gatherer`\r\n**Purpose:** Synthesizes objective sprint evidence into structured prompts for 4Ls, Sailboat, Starfish and Mad/Sad/Glad retrospectives.\r\n\r\n**Input schema** (`RetroEvidenceAndSentimentGathererInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `sprintId` | Yes | `string` (min 1) | Sprint identifier |\r\n| `sprintGoal` | Yes | `string` (min 1) | Sprint goal |\r\n| `carryoverRatePct` | Yes | `number` (0-100) | Carry-over rate % |\r\n| `prReviewLatencyHours` | Yes | `number` (>=0) | PR review latency |\r\n| `incidentCount` | Yes | `number` (int, >=0) | Incident count |\r\n| `scopeChurnPct` | Yes | `number` (0-100) | Scope churn % |\r\n| `teamSentiment[]` | Yes | `array[{ memberId: uuid, sentiment: \"positive\\|neutral\\|negative\", note? }]` | Team sentiment |\r\n| `format` | Yes | `\"4Ls\"\\|\"sailboat\"\\|\"starfish\"\\|\"mad-sad-glad\"` | Retro format |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`RetroEvidenceAndSentimentGathererOutputSchema`):\r\n- `evidenceId` — `string` (uuid)\r\n- `sprintId` — `string`\r\n- `format` — `\"4Ls\"\\|\"sailboat\"\\|\"starfish\"\\|\"mad-sad-glad\"`\r\n- `evidenceSummary` — `{ carryoverRatePct, prReviewLatencyHours, incidentCount, scopeChurnPct }`\r\n- `structuredPrompt` — `string`\r\n- `categories[]` — `{ category, items[] }`\r\n- `suggestedActions[]` — `string[]`\r\n- `sentimentSummary` — `{ positive, neutral, negative }`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Retrospective preparation, sprint evidence gathering, sentiment analysis, retro facilitation.\r\n\r\n**Example prompt:**\r\n> \"Gather objective sprint evidence to seed a 4Ls retrospective using `retro_evidence_and_sentiment_gatherer`.\"\r\n\r\n---\r\n\r\n#### 13.2 `retro_action_accountability_tracker`\r\n**Purpose:** Tracks retrospective improvement commitments across sprints and measures subsequent flow/DORA improvement.\r\n\r\n**Input schema** (`RetroActionAccountabilityTrackerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `retroId` | Yes | `string` (min 1) | Retrospective ID |\r\n| `actions[]` | Yes | `array[{ id: uuid, title, owner, status: \"open\\|in-progress\\|completed\", dueDate, completedAt?, linkedMetric?, baselineValue?, currentValue? }]` | Action items |\r\n| `previousFlowMetrics` | Yes | `{ flowEfficiencyPct, cycleTimeP95Hours, throughput }` | Prior metrics |\r\n| `currentFlowMetrics` | Yes | `{ flowEfficiencyPct, cycleTimeP95Hours, throughput }` | Current metrics |\r\n| `previousDora` | Yes | `{ deploymentFrequencyPerWeek, leadTimeForChangesHours, changeFailureRatePct, mttrMinutes }` | Prior DORA |\r\n| `currentDora` | Yes | `{ deploymentFrequencyPerWeek, leadTimeForChangesHours, changeFailureRatePct, mttrMinutes }` | Current DORA |\r\n| `sector` | No | `Sector` | Sector for terminology |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`RetroActionAccountabilityTrackerOutputSchema`):\r\n- `trackerId` — `string` (uuid)\r\n- `retroId` — `string`\r\n- `actionStatus[]` — `{ id, status, completed, improvedMetric?, improvementPct? }`\r\n- `overallImprovement` — `{ flowEfficiencyDeltaPct, doraTierChange, mttrDeltaMinutes }`\r\n- `atRiskActions[]` — `string[]`\r\n- `recommendations[]` — `string[]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Retro action tracking, improvement measurement, DORA impact tracking, action accountability.\r\n\r\n**Example prompt:**\r\n> \"Track retro action items and measure resulting DORA improvement across sprints using `retro_action_accountability_tracker`.\"\r\n\r\n---\r\n\r\n### Module 14 — Document Exporters & Diagrams (2 tools)\r\n\r\n**Package:** `packages/exporters` (`@cadence-os/mcp-exporters`)\r\n\r\n#### 14.1 `diagram_and_whiteboard_generator`\r\n**Purpose:** Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.\r\n\r\n**Input schema** (`DiagramAndWhiteboardGeneratorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `diagramType` | Yes | `\"roadmap\"\\|\"vsm\"\\|\"wbs\"\\|\"safe-pi\"\\|\"workflow\"` | Diagram type |\r\n| `sourceData` | Yes | `Record<string, unknown>` | Source data (nodes, edges) |\r\n| `format` | Yes | `\"miro\"\\|\"mural\"\\|\"lucidchart\"\\|\"drawio\"\\|\"vsdx\"\\|\"mermaid\"\\|\"plantuml\"` | Output format |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`DiagramAndWhiteboardGeneratorOutputSchema`):\r\n- `artifactType` — `string`\r\n- `content` — `string` (diagram content: XML, JSON, CSV, Mermaid, PlantUML)\r\n- `bytes?` — `Uint8Array`\r\n- `fileName` — `string` (e.g. `vsm.drawio`, `roadmap.mermaid`)\r\n- `validation` — `{ valid: boolean, errors: string[] }`\r\n\r\n**Supported formats:**\r\n| Format | File extension | Content type | Notes |\r\n|---|---|---|---|\r\n| `mermaid` | `.mmd` | Mermaid.js `graph TD` | Validated for balanced brackets |\r\n| `plantuml` | `.iuml` | PlantUML `@startuml...@enduml` | Validated for start/end markers |\r\n| `drawio` | `.drawio` | Draw.io MXGraph XML | Valid mxfile root + diagram |\r\n| `vsdx` | `.vsdx` | Visio XML skeleton | VisioDocument root + Pages (no OPC ZIP) |\r\n| `miro` | `.miro.json` | Miro board JSON | Board + widgets + connections |\r\n| `mural` | `.mural.json` | Mural board JSON | Title + nodes + edges |\r\n| `lucidchart` | `.lucidchart.csv` | Lucidchart CSV import | id,label,x,y,status,from,to |\r\n\r\n**Where to use:** Architecture diagrams, value stream maps, WBS trees, PI program boards, workflow visualization, whiteboard exports.\r\n\r\n**Example prompt:**\r\n> \"Generate a Draw.io value-stream map from the current backlog flow using `diagram_and_whiteboard_generator` with format `drawio`.\"\r\n\r\n---\r\n\r\n#### 14.2 `document_exporter`\r\n**Purpose:** Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.\r\n\r\n**Input schema** (`DocumentExporterInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `format` | Yes | `\"docx\"\\|\"xlsx\"\\|\"pdf\"\\|\"markdown\"\\|\"json\"\\|\"csv\"` | Export format |\r\n| `content` | Yes | `Record<string, unknown>` | Format-specific content |\r\n| `fileName` | No | `string` | Output file name |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (dry run): `{ dryRun: true, confirmationToken, idempotencyKey, preview: { wouldExport, format, fileName } }`  \r\n**Output** (confirmed): `{ dryRun: false, confirmationToken, idempotencyKey, filePath, size, format }`\r\n\r\n**Format-specific content schemas:**\r\n- **docx** — `{ title?, sections: [{ heading?, body? }] }` → `.docx` via `docx` library (ZIP with `word/document.xml`)\r\n- **xlsx** — `{ title?, sheets: [{ name, rows: any[][] }] }` → `.xlsx` via `exceljs` (ZIP with `workbook.xml` + sheet XML, live formulas)\r\n- **pdf** — `{ title?, lines: string[] }` → `.pdf` via `pdf-lib` (`%PDF-` header + `%%EOF` trailer)\r\n- **markdown** — plain markdown text → `.md`\r\n- **json** — JSON object → `.json`\r\n- **csv** — CSV text → `.csv`\r\n\r\n**Where to use:** SOW/charter export (.docx), EVM/bid packs (.xlsx), status reports (.pdf), data interchange (.json/.csv/.md).\r\n\r\n**Example prompt:**\r\n> \"Export the EVM pack to `.xlsx` after confirming with `dryRun: false` using `document_exporter`.\"\r\n\r\n---\r\n\r\n### Module 15 — Knowledge Base & RAG (3 tools)\r\n\r\n**Package:** `packages/rag` (`@cadence-os/mcp-rag`)\r\n\r\n#### 15.1 `knowledge_base_ingestor`\r\n**Purpose:** Ingests delivery knowledge documents into the RAG index with citation preservation.\r\n\r\n**Input schema** (`KnowledgeBaseIngestorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `documents[]` | Yes | `array[{ id, title, content: string (min 1), metadata?: { sector?, client?, projectId?, artifactType?, confidentiality? } }]` | Documents to ingest |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n\r\n**Output** (`KnowledgeBaseIngestorOutputSchema`):\r\n- `indexedCount` — `number` (int, >=0)\r\n- `docIds[]` — `string[]`\r\n- `chunksIndexed` — `number` (int, >=0)\r\n- `citationsMap` — `Record<string, { section, page }[]>`\r\n\r\n**Where to use:** Document ingestion, knowledge base building, citation-enabled retrieval.\r\n\r\n**Example prompt:**\r\n> \"Ingest a past SOW and its compliance review so later queries can cite it by source using `knowledge_base_ingestor`.\"\r\n\r\n---\r\n\r\n#### 15.2 `precedent_and_clause_retriever`\r\n**Purpose:** Retrieves precedents and clauses via hybrid BM25+vector search with citations.\r\n\r\n**Input schema** (`PrecedentAndClauseRetrieverInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `query` | Yes | `string` (min 1) | Search query |\r\n| `sector` | No | `Sector` | Sector filter |\r\n| `artifactType` | No | `string` | Artifact type filter |\r\n| `confidentiality` | No | `string` | Confidentiality filter |\r\n| `topK` | No | `number` (int, positive, default 5) | Max results |\r\n\r\n**Output** (`PrecedentAndClauseRetrieverOutputSchema`):\r\n- `precedents[]` — `{ docId, section, page, snippet, confidence, citation }`\r\n- `clauses[]` — `{ clauseId, text, sourceDoc, reuseCount }`\r\n\r\n**Where to use:** Clause retrieval, precedent search, contract template discovery, legal research.\r\n\r\n**Example prompt:**\r\n> \"Find the 'termination for convenience' clause across previous SOWs with source citations using `precedent_and_clause_retriever`.\"\r\n\r\n---\r\n\r\n#### 15.3 `project_memory_manager`\r\n**Purpose:** Stores cross-sprint project memory decisions with recency-weighted retrieval.\r\n\r\n**Input schema** (`ProjectMemoryManagerInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `decision` | Yes | `{ title: string (min 1), rationale: string (min 1), stakeholders: string[], sprint?, projectId }` | Decision record |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n\r\n**Output** (`ProjectMemoryManagerOutputSchema`):\r\n- `memoryId` — `string`\r\n- `stored` — `boolean`\r\n- `retrievableQuery` — `string`\r\n- `crossSprintLinks[]` — `string[]`\r\n\r\n**Where to use:** Architecture decision recording, cross-sprint memory, institutional knowledge retention.\r\n\r\n**Example prompt:**\r\n> \"Record a key architecture decision and retrieve it again next sprint with recency weighting using `project_memory_manager`.\"\r\n\r\n---\r\n\r\n### Module 16 — Agent Evaluation, Guardrails & Self-Audit (2 tools)\r\n\r\n**Package:** `packages/skills-evals` (`@cadence-os/mcp-skills-evals`)\r\n\r\n#### 16.1 `artifact_quality_and_compliance_evaluator`\r\n**Purpose:** Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists.\r\n\r\n**Input schema** (`ArtifactQualityAndComplianceEvaluatorInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `artifactId` | Yes | `string` (uuid) | Artifact ID |\r\n| `artifactType` | Yes | `\"sow\"\\|\"user_story\"\\|\"charter\"\\|\"steering_report\"\\|\"other\"` | Artifact type |\r\n| `content` | Yes | `string` (min 1) | Artifact content |\r\n| `sector` | No | `Sector` | Sector for rubric |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n| `complianceFrameworks[]` | No | `ComplianceFramework[]` | Frameworks to check |\r\n| `rubricId` | No | `string` | Custom rubric ID |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`ArtifactQualityAndComplianceEvaluatorOutputSchema`):\r\n- `evaluationId` — `string` (uuid)\r\n- `artifactId` — `string` (uuid)\r\n- `artifactType` — `\"sow\"\\|\"user_story\"\\|\"charter\"\\|\"steering_report\"\\|\"other\"`\r\n- `overallScore` — `number` (int, 0-100)\r\n- `grade` — `\"A\"\\|\"B\"\\|\"C\"\\|\"D\"\\|\"F\"`\r\n- `passed` — `boolean`\r\n- `completenessChecklist[]` — `{ id, checked: boolean, detail }`\r\n- `complianceResults[]` — `{ framework, ruleId, passed: boolean, detail }`\r\n- `recommendations[]` — `string[]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Artifact quality grading, compliance checking, SOW review, document quality assurance.\r\n\r\n**Example prompt:**\r\n> \"Grade a generated SOW against the `gds_14_point` rubric and completeness checklist using `artifact_quality_and_compliance_evaluator`.\"\r\n\r\n---\r\n\r\n#### 16.2 `hallucination_and_citation_verifier`\r\n**Purpose:** Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims.\r\n\r\n**Input schema** (`HallucinationAndCitationVerifierInputSchema`):\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `claimText` | Yes | `string` (min 1) | Text to verify |\r\n| `sourceOutputs[]` | No | `array[Record<string, unknown>]` (default []) | Source tool outputs to check against |\r\n| `entities[]` | No | `array[\"financial_figure\"\\|\"ticket_id\"\\|\"date\"\\|\"citation\"]` | Entity types to extract |\r\n| `sector` | No | `Sector` | Sector context |\r\n| `methodologies[]` | No | `Methodology[]` | Methodologies |\r\n| `workspaceId` | Yes | `string` (uuid) | Workspace ID |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output** (`HallucinationAndCitationVerifierOutputSchema`):\r\n- `verificationId` — `string` (uuid)\r\n- `claimText` — `string`\r\n- `overallVerdict` — `\"verified\"\\|\"unverified\"\\|\"unsupported\"\\|\"contradicted\"`\r\n- `citationFidelity` — `number` (0-1)\r\n- `unsupportedCount` — `number` (int, >=0)\r\n- `flaggedClaims[]` — `{ claim, status, reason, sourceMatch? }`\r\n- `recommendations[]` — `string[]`\r\n- `terminology` — `Record<string, string>`\r\n\r\n**Where to use:** Fact-checking generated documents, citation verification, hallucination detection, audit trail validation.\r\n\r\n**Example prompt:**\r\n> \"Verify financial figures and citations in a steering report against source tool outputs using `hallucination_and_citation_verifier`.\"\r\n\r\n---\r\n\r\n### Core Diagnostic Tool\r\n\r\n#### `cadenceos_capabilities`\r\n**Purpose:** Returns CadenceOS server capabilities, transport mode, and supported modules.\r\n\r\n**Input:** None (`{}`)  \r\n**Output:** `{ ok: true, data: { transport, server, version, modules[], hitlDefault, features[] }, meta }`  \r\n**HITL:** No (read-only)  \r\n**Where to use:** Server discovery, capability enumeration, transport detection.  \r\n**Example prompt:** \"Discover server metadata and the full list of supported modules before calling other tools.\"\r\n\r\n---\r\n\r\n## 4. Tracker Bridge Tools (Live Integrations)\r\n\r\n**Package:** `packages/adapters` (`@cadence-os/mcp-adapters`)\r\n\r\nThese 4 tools are registered directly in `stdio.ts` (not via skill packages) and wrap `WorkTrackerPort` adapters for Jira, Azure DevOps, GitHub, Asana, and custom REST/GraphQL connectors. When no credentials are configured, a `MockSandbox` fallback is used so local dry-runs always work.\r\n\r\n### 4.1 `tracker_list_active_connectors`\r\n**Purpose:** Lists which tracker adapters are configured and ready. Read-only.  \r\n**Input:** `{}`  \r\n**Output:** `{ ok: true, connectors: [{ name, type, configured }] }`  \r\n**HITL:** No  \r\n**Example:** \"Which trackers are connected?\" → `tracker_list_active_connectors`\r\n\r\n### 4.2 `tracker_query_work_items`\r\n**Purpose:** Queries live issues/PRs/work items from Jira (JQL), Azure DevOps (WIQL), GitHub (issues), Asana (tasks), or custom endpoints. Read-only: no state changes.  \r\n**Input:**\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `tracker` | Yes | `string` | `jira`, `azure-devops`, `github`, `asana`, or `custom:<spec>` |\r\n| `query` | No | `string` | JQL / WIQL / search term / custom endpoint id |\r\n| `maxResults` | No | `number` | Max results |\r\n\r\n**Output:** `{ ok: true, result }` where result is tracker-specific.  \r\n**HITL:** No  \r\n**Example:** \"Query all open Jira issues in my project using `tracker_query_work_items` with tracker `jira` and JQL `project = CAD AND status = Open`.\"\r\n\r\n### 4.3 `tracker_sync_work_items`\r\n**Purpose:** Creates/updates/transitions/deletes live tickets across Jira, Azure DevOps, GitHub, Asana, or custom connectors. HITL-guarded.  \r\n**Input:**\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `tracker` | Yes | `string` | Tracker name |\r\n| `operation` | Yes | `\"create\"\\|\"update\"\\|\"transition\"\\|\"delete\"` | Mutation type |\r\n| `itemId` | No | `string` | Target item id (for update/transition/delete) |\r\n| `payload` | Yes | `Record<string, unknown>` | Create/update payload |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output:** `{ ok: true, result: { dryRun, confirmationToken, idempotencyKey, preview\\|result } }`  \r\n**HITL:** Yes  \r\n**Example:** \"Create a Jira ticket for the standup blocker using `tracker_sync_work_items` with tracker `jira`, operation `create`, and the payload.\"\r\n\r\n### 4.4 `tracker_post_status_comment`\r\n**Purpose:** Posts a comment back to a ticket/PR (standup summary, CAB readiness, DoD audit). HITL-guarded.  \r\n**Input:**\r\n| Field | Required | Type | Description |\r\n|---|---|---|---|\r\n| `tracker` | Yes | `string` | Tracker name |\r\n| `itemId` | Yes | `string` | Ticket/PR id to comment on |\r\n| `comment` | Yes | `string` | Comment body |\r\n| `dryRun` | No | `boolean` (default true) | HITL dry run |\r\n| `confirmationToken` | No | `string` | HITL confirmation token |\r\n| `idempotencyKey` | No | `string` | HITL idempotency key |\r\n\r\n**Output:** `{ ok: true, result: { dryRun, confirmationToken, idempotencyKey, preview\\|result } }`  \r\n**HITL:** Yes  \r\n**Example:** \"Post a standup summary comment to Jira ticket PROJ-123 using `tracker_post_status_comment`.\"\r\n\r\n---\r\n\r\n## 5. Platform Integrations & Environment Variables\r\n\r\n### 5.1 Tracker Adapters\r\n\r\n| Adapter | Env vars (required) | Env vars (optional) | Fallback |\r\n|---|---|---|---|\r\n| **Jira** | `JIRA_BASE_URL`, `JIRA_API_TOKEN` (or `JIRA_TOKEN`) | `JIRA_EMAIL` (with API token), `CADENCE_WORKSPACE_ID` | `MockSandbox` |\r\n| **Azure DevOps** | `AZDO_ORG_URL`, `AZDO_PAT` | `AZDO_PROJECT` (default `default`) | `MockSandbox` |\r\n| **GitHub** | `GITHUB_TOKEN` | `GITHUB_OWNER` (default `owner`), `GITHUB_BASE_URL` (default `https://api.github.com`) | `MockSandbox` |\r\n| **Asana** | `ASANA_TOKEN` | `ASANA_WORKSPACE_GID`, `ASANA_BASE_URL` (default `https://app.asana.com/api/1.0`) | `MockSandbox` |\r\n| **Custom** | `CADENCEOS_CUSTOM_CONNECTORS` (comma-separated ConnectorSpec JSON paths) | — | N/A |\r\n\r\n### 5.2 Exporters\r\n\r\n| Exporter | Format | Library | Output | Validation |\r\n|---|---|---|---|---|\r\n| `document_exporter` | `.docx` | `docx` | ZIP + `word/document.xml` | Parsable document.xml |\r\n| `document_exporter` | `.xlsx` | `exceljs` | ZIP + `workbook.xml` + sheet XML | Valid XLSX structure |\r\n| `document_exporter` | `.pdf` | `pdf-lib` | `%PDF-` header + `%%EOF` trailer | Valid PDF bytes |\r\n| `document_exporter` | `.markdown` | Pure JS | `.md` text | Well-formed markdown |\r\n| `document_exporter` | `.json` | Pure JS | `.json` text | Valid JSON |\r\n| `document_exporter` | `.csv` | Pure JS | `.csv` text | Well-formed CSV |\r\n| `diagram_and_whiteboard_generator` | `.drawio` | Pure JS | Draw.io `mxfile` XML | Valid mxfile root |\r\n| `diagram_and_whiteboard_generator` | `.vsdx` | Pure JS | Visio XML skeleton | VisioDocument root |\r\n| `diagram_and_whiteboard_generator` | `.mermaid` | Pure JS | Mermaid `graph TD` | Balanced brackets |\r\n| `diagram_and_whiteboard_generator` | `.plantuml` | Pure JS | PlantUML `@startuml...@enduml` | Start/end markers |\r\n| `diagram_and_whiteboard_generator` | `.miro.json` | Pure JS | Miro board JSON | Board + widgets |\r\n| `diagram_and_whiteboard_generator` | `.mural.json` | Pure JS | Mural board JSON | Title + nodes |\r\n| `diagram_and_whiteboard_generator` | `.lucidchart.csv` | Pure JS | Lucidchart CSV | Header row |\r\n\r\nAll exports write to `./dist/exports/` by default.\r\n\r\n---\r\n\r\n## 6. Enterprise Guardrails & Governance Architecture\r\n\r\n### 6.1 HITL (Human-in-the-Loop) Confirmation Tokens\r\n\r\nEvery mutating tool is wrapped in `HitlEnforcer.enforce(guard)`:\r\n\r\n1. **`dryRun: true`** (default) → Issues a single-use `confirmationToken` and `idempotencyKey` (both `crypto.randomUUID()`), stores them in-memory, returns a preview. Nothing is committed. The `AuditLogger` logs the dry-run call.\r\n2. **`dryRun: false`** → Requires both a valid pending token and an unconsumed key. Consumes (deletes) them on success. Replay of either throws `\"fresh confirmation token required\"` / `\"fresh idempotency key required\"`.\r\n3. **Token/key scope** — Per-enforcer instance (in-memory). Each skill package and the exporters package maintain their own `HitlEnforcer` instance.\r\n\r\nThis guarantees single-use confirmation and idempotency for every mutating action across all 16 modules plus the tracker bridges and document exporter.\r\n\r\n### 6.2 DeliveryProfile — Sector Terminology Localization\r\n\r\n`DeliveryProfileEngine` (in `packages/core/src/delivery-profile.ts`) resolves sector/methodology terminology:\r\n\r\n- **Sectors:** `public_gds` (UK Government Digital Service), `private_enterprise`, `global_consulting`, `custom`\r\n- **Methodologies:** `scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`\r\n- **Default:** `private_enterprise` + `scrum`\r\n\r\nTerminology map (per methodology): `timebox`, `planning`, `review`, `retrospective`, `daily`, `artifact`, `cadence`.  \r\nExample: scrum → `timebox: \"Sprint\"`, safe → `timebox: \"Program Increment (PI)\"`, prince2 → `timebox: \"Stage\"`, itil4 → `timebox: \"Change Cycle\"`.\r\n\r\nCompliance rule packs built-in: `gds_14_point` (14 rules), `iso_27001` (6), `iso_9001` (6), `soc2_type_ii` (8), `wcag_2_2_aa` (8). Rules can be filtered by gate (`alpha`, `beta`, `live`, `stage_boundary`, `tranche`).\r\n\r\n### 6.3 SHA-256 AuditLogger\r\n\r\n`AuditLogger` (in `packages/server/src/security/audit-log.ts`) maintains an append-only, immutable log:\r\n\r\n- Each entry: `{ id, timestamp, actor, tool, inputHash, outputHash?, idempotencyKey?, dryRun, workspaceId, previousHash? }`\r\n- Hash chain: `SHA-256(timestamp \\| actor \\| tool \\| inputHash \\| previousHash)`\r\n- `verifyChain()` walks all entries recomputing the chain; returns `false` on any tampering\r\n- Used on all mutating tools in every module, plus `document_exporter` and tracker sync/comment tools\r\n- `CLI_ACTOR = \"cli-local\"` for stdio mode\r\n\r\n### 6.4 Where Each Guardrail Applies\r\n\r\n| Guardrail | Applies to | Enforced by |\r\n|---|---|---|\r\n| HITL dry_run + confirmation token | All 50 delivery tools + 4 tracker bridges (sync, comment) + `document_exporter` | `HitlEnforcer` per package |\r\n| AuditLogger hash chain | All mutating calls (dry + confirmed) | `AuditLogger.log()` + `verifyChain()` |\r\n| DeliveryProfile terminology | All tools accepting `sector`/`methodologies` | `DeliveryProfileEngine.resolveTerminology()` |\r\n| Compliance rule packs | `governance_and_compliance_auditor`, `artifact_quality_and_compliance_evaluator` | `COMPLIANCE_RULE_PACKS` in delivery-profile.ts |\r\n| MockSandbox fallback | Tracker adapters when no credentials set | `createAdaptersFromEnv()` |\r\n\r\n---\r\n\r\n## 7. Summary Counts\r\n\r\n| Category | Count |\r\n|---|---|\r\n| Delivery modules | 16 |\r\n| Delivery tools (skill modules) | 50 |\r\n| Core diagnostic tools | 1 (`cadenceos_capabilities`) |\r\n| Tracker bridge tools | 4 |\r\n| **Total registered in stdio.ts** | **55** |\r\n| Exporter formats (document_exporter) | 6 (docx, xlsx, pdf, markdown, json, csv) |\r\n| Diagram/whiteboard formats | 7 (mermaid, plantuml, drawio, vsdx, miro, mural, lucidchart) |\r\n| Tracker adapters | 5 (Jira, Azure DevOps, GitHub, Asana, custom) + MockSandbox fallback |\r\n| Compliance frameworks | 5 (gds_14_point, iso_27001, iso_9001, soc2_type_ii, wcag_2_2_aa) |\r\n| Sectors | 4 (public_gds, private_enterprise, global_consulting, custom) |\r\n| Methodologies | 10 (scrum, kanban, xp, crystal, safe, less, prince2, msp, agilepm, itil4) |\n---\n\n## 8. Quantitative ML & Mental Models Intelligence Layer\n\nEvery tool response carries an optional, backwards-compatible `intelligence`\nexplainability envelope built from zero-dependency, deterministic,\nseeded-PRNG primitives in `@cadence-os/mcp-core`:\n\n| Primitive | Capabilities |\n|---|---|\n| `bayesian-kalman.ts` | Bayesian Normal-Normal conjugate update, 1D Kalman Filter, seeded Cholesky-correlated Latin Hypercube Monte Carlo |\n| `graph-topology.ts` | PageRank/eigenvector centrality, Tarjan SCC cycle detection, Betweenness Centrality, Critical Chain buffer sizing |\n| `anomaly-drift.ts` | Seeded Isolation Forest, Modified MAD Z-score, CUSUM drift, EWMA drift |\n| `attention-retrieval.ts` | Scaled dot-product attention, Ebbinghaus temporal decay, Maximal Marginal Relevance (MMR) |\n| `mental-models.ts` | TOPSIS MCDA, FMEA RPN (S×O×D), Cynefin domain classifier, Second-Order Consequence scoring |\n| `explainability.ts` | `IntelligenceEnvelope` type + `buildIntelligenceEnvelope` factory |\n\nThe `ToolResponseSchema` gains an optional `intelligence` field\n(`modelsApplied`, `mentalModels`, `confidenceScore`, `confidenceInterval`,\n`featureAttributions`, `anomalyAlerts`, `calibratedRecommendation`) — all\nexisting responses remain 100% backwards compatible.\n\nA Universal Intelligence Wrapper in `packages/server/src/lib/register-tool.ts`\nenriches every registered tool response (100% coverage). Deep ML wiring into\nquantitative/flow/RAG/adapter handlers: Monte Carlo, Flow Metrics, DORA, EVM,\nWBS, Master Project Planner, VSM, Bottleneck, RAG retriever, and tracker\n`queryWorkItems` (PageRank × FMEA risk prioritization).\n\nCounts (tools, modules, capabilities) are derived dynamically from the live\n`stdio.ts`/`register-*.ts` registry via `scripts/build-docs-data.js` — never\nhardcoded.\n",
      "headings": [
        {
          "level": 1,
          "title": "CadenceOS Complete Capability Matrix",
          "id": "heading-1"
        },
        {
          "level": 2,
          "title": "1. Overview",
          "id": "heading-2"
        },
        {
          "level": 2,
          "title": "2. Shared Contracts",
          "id": "heading-3"
        },
        {
          "level": 3,
          "title": "2.1 HITL Guard (HitlEnforcer)",
          "id": "heading-4"
        },
        {
          "level": 3,
          "title": "2.2 DeliveryProfile",
          "id": "heading-5"
        },
        {
          "level": 3,
          "title": "2.3 ToolResponse Envelope",
          "id": "heading-6"
        },
        {
          "level": 2,
          "title": "3. Module-by-Module Tool Inventory",
          "id": "heading-7"
        },
        {
          "level": 3,
          "title": "Module 1 — Commercial, Bidding & Pre-Sales (5 tools)",
          "id": "heading-8"
        },
        {
          "level": 4,
          "title": "1.1 `rfp_tender_deconstructor`",
          "id": "heading-9"
        },
        {
          "level": 4,
          "title": "1.2 `compliance_and_bid_matrix_builder`",
          "id": "heading-10"
        },
        {
          "level": 4,
          "title": "1.3 `wbs_and_effort_estimator`",
          "id": "heading-11"
        },
        {
          "level": 4,
          "title": "1.4 `sow_and_contract_generator`",
          "id": "heading-12"
        },
        {
          "level": 4,
          "title": "1.5 `change_request_impact_analyzer`",
          "id": "heading-13"
        },
        {
          "level": 3,
          "title": "Module 2 — Governance, Public Sector, Compliance (4 tools)",
          "id": "heading-14"
        },
        {
          "level": 4,
          "title": "2.1 `project_and_team_charter_generator`",
          "id": "heading-15"
        },
        {
          "level": 4,
          "title": "2.2 `governance_and_compliance_auditor`",
          "id": "heading-16"
        },
        {
          "level": 4,
          "title": "2.3 `raid_and_decision_log_manager`",
          "id": "heading-17"
        },
        {
          "level": 4,
          "title": "2.4 `stakeholder_and_comms_planner`",
          "id": "heading-18"
        },
        {
          "level": 3,
          "title": "Module 3 — Financials, Project Costs, Margin & Funding (4 tools)",
          "id": "heading-19"
        },
        {
          "level": 4,
          "title": "3.1 `ratecard_and_resource_cost_modeler`",
          "id": "heading-20"
        },
        {
          "level": 4,
          "title": "3.2 `budget_and_evm_controller`",
          "id": "heading-21"
        },
        {
          "level": 4,
          "title": "3.3 `funding_and_milestone_billing_planner`",
          "id": "heading-22"
        },
        {
          "level": 4,
          "title": "3.4 `cost_of_delay_and_roi_calculator`",
          "id": "heading-23"
        },
        {
          "level": 3,
          "title": "Module 4 — Product Strategy, Roadmaps & Master Project Planner (3 tools)",
          "id": "heading-24"
        },
        {
          "level": 4,
          "title": "4.1 `product_roadmap_builder`",
          "id": "heading-25"
        },
        {
          "level": 4,
          "title": "4.2 `team_and_art_roadmap_planner`",
          "id": "heading-26"
        },
        {
          "level": 4,
          "title": "4.3 `master_project_planner`",
          "id": "heading-27"
        },
        {
          "level": 3,
          "title": "Module 5 — Value Stream Management & Lean Flow (3 tools)",
          "id": "heading-28"
        },
        {
          "level": 4,
          "title": "5.1 `value_stream_mapper`",
          "id": "heading-29"
        },
        {
          "level": 4,
          "title": "5.2 `bottleneck_and_waste_analyzer`",
          "id": "heading-30"
        },
        {
          "level": 4,
          "title": "5.3 `flow_efficiency_optimizer`",
          "id": "heading-31"
        },
        {
          "level": 3,
          "title": "Module 6 — Backlog Engineering & Product Discovery (3 tools)",
          "id": "heading-32"
        },
        {
          "level": 4,
          "title": "6.1 `epic_and_story_decomposer`",
          "id": "heading-33"
        },
        {
          "level": 4,
          "title": "6.2 `acceptance_criteria_and_bdd_writer`",
          "id": "heading-34"
        },
        {
          "level": 4,
          "title": "6.3 `backlog_hygiene_and_readiness_auditor`",
          "id": "heading-35"
        },
        {
          "level": 3,
          "title": "Module 7 — Sprint / PI Planning & Estimation (4 tools)",
          "id": "heading-36"
        },
        {
          "level": 4,
          "title": "7.1 `team_capacity_and_roster_calculator`",
          "id": "heading-37"
        },
        {
          "level": 4,
          "title": "7.2 `velocity_and_predictability_analyzer`",
          "id": "heading-38"
        },
        {
          "level": 4,
          "title": "7.3 `story_point_and_complexity_calibrator`",
          "id": "heading-39"
        },
        {
          "level": 4,
          "title": "7.4 `sprint_and_pi_plan_synthesizer`",
          "id": "heading-40"
        },
        {
          "level": 3,
          "title": "Module 8 — Agile Execution & Daily Flow Operations (4 tools)",
          "id": "heading-41"
        },
        {
          "level": 4,
          "title": "8.1 `daily_standup_and_async_check_in_synthesizer`",
          "id": "heading-42"
        },
        {
          "level": 4,
          "title": "8.2 `aging_wip_and_blocker_detector`",
          "id": "heading-43"
        },
        {
          "level": 4,
          "title": "8.3 `scope_creep_and_churn_guard`",
          "id": "heading-44"
        },
        {
          "level": 4,
          "title": "8.4 `pr_to_workitem_traceability_auditor`",
          "id": "heading-45"
        },
        {
          "level": 3,
          "title": "Module 9 — Quality, Security, Compliance & Release Readiness (3 tools)",
          "id": "heading-46"
        },
        {
          "level": 4,
          "title": "9.1 `dod_and_gate_compliance_verifier`",
          "id": "heading-47"
        },
        {
          "level": 4,
          "title": "9.2 `release_notes_and_changelog_generator`",
          "id": "heading-48"
        },
        {
          "level": 4,
          "title": "9.3 `deployment_risk_and_readiness_scorer`",
          "id": "heading-49"
        },
        {
          "level": 3,
          "title": "Module 10 — ITIL 4 & ServiceOps Bridge (2 tools)",
          "id": "heading-50"
        },
        {
          "level": 4,
          "title": "10.1 `change_enablement_and_cab_assessor`",
          "id": "heading-51"
        },
        {
          "level": 4,
          "title": "10.2 `incident_and_problem_flow_correlator`",
          "id": "heading-52"
        },
        {
          "level": 3,
          "title": "Module 11 — Metrics, Monte Carlo Forecasting & DORA (3 tools)",
          "id": "heading-53"
        },
        {
          "level": 4,
          "title": "11.1 `flow_metrics_engine`",
          "id": "heading-54"
        },
        {
          "level": 4,
          "title": "11.2 `monte_carlo_delivery_forecaster`",
          "id": "heading-55"
        },
        {
          "level": 4,
          "title": "11.3 `dora_and_devops_metrics_aggregator`",
          "id": "heading-56"
        },
        {
          "level": 3,
          "title": "Module 12 — Executive Delivery Reporting & Portfolio Governance (2 tools)",
          "id": "heading-57"
        },
        {
          "level": 4,
          "title": "12.1 `executive_steering_report_generator`",
          "id": "heading-58"
        },
        {
          "level": 4,
          "title": "12.2 `qbr_and_portfolio_rollup_synthesizer`",
          "id": "heading-59"
        },
        {
          "level": 3,
          "title": "Module 13 — Retrospectives & Continuous Improvement (2 tools)",
          "id": "heading-60"
        },
        {
          "level": 4,
          "title": "13.1 `retro_evidence_and_sentiment_gatherer`",
          "id": "heading-61"
        },
        {
          "level": 4,
          "title": "13.2 `retro_action_accountability_tracker`",
          "id": "heading-62"
        },
        {
          "level": 3,
          "title": "Module 14 — Document Exporters & Diagrams (2 tools)",
          "id": "heading-63"
        },
        {
          "level": 4,
          "title": "14.1 `diagram_and_whiteboard_generator`",
          "id": "heading-64"
        },
        {
          "level": 4,
          "title": "14.2 `document_exporter`",
          "id": "heading-65"
        },
        {
          "level": 3,
          "title": "Module 15 — Knowledge Base & RAG (3 tools)",
          "id": "heading-66"
        },
        {
          "level": 4,
          "title": "15.1 `knowledge_base_ingestor`",
          "id": "heading-67"
        },
        {
          "level": 4,
          "title": "15.2 `precedent_and_clause_retriever`",
          "id": "heading-68"
        },
        {
          "level": 4,
          "title": "15.3 `project_memory_manager`",
          "id": "heading-69"
        },
        {
          "level": 3,
          "title": "Module 16 — Agent Evaluation, Guardrails & Self-Audit (2 tools)",
          "id": "heading-70"
        },
        {
          "level": 4,
          "title": "16.1 `artifact_quality_and_compliance_evaluator`",
          "id": "heading-71"
        },
        {
          "level": 4,
          "title": "16.2 `hallucination_and_citation_verifier`",
          "id": "heading-72"
        },
        {
          "level": 3,
          "title": "Core Diagnostic Tool",
          "id": "heading-73"
        },
        {
          "level": 4,
          "title": "`cadenceos_capabilities`",
          "id": "heading-74"
        },
        {
          "level": 2,
          "title": "4. Tracker Bridge Tools (Live Integrations)",
          "id": "heading-75"
        },
        {
          "level": 3,
          "title": "4.1 `tracker_list_active_connectors`",
          "id": "heading-76"
        },
        {
          "level": 3,
          "title": "4.2 `tracker_query_work_items`",
          "id": "heading-77"
        },
        {
          "level": 3,
          "title": "4.3 `tracker_sync_work_items`",
          "id": "heading-78"
        },
        {
          "level": 3,
          "title": "4.4 `tracker_post_status_comment`",
          "id": "heading-79"
        },
        {
          "level": 2,
          "title": "5. Platform Integrations & Environment Variables",
          "id": "heading-80"
        },
        {
          "level": 3,
          "title": "5.1 Tracker Adapters",
          "id": "heading-81"
        },
        {
          "level": 3,
          "title": "5.2 Exporters",
          "id": "heading-82"
        },
        {
          "level": 2,
          "title": "6. Enterprise Guardrails & Governance Architecture",
          "id": "heading-83"
        },
        {
          "level": 3,
          "title": "6.1 HITL (Human-in-the-Loop) Confirmation Tokens",
          "id": "heading-84"
        },
        {
          "level": 3,
          "title": "6.2 DeliveryProfile — Sector Terminology Localization",
          "id": "heading-85"
        },
        {
          "level": 3,
          "title": "6.3 SHA-256 AuditLogger",
          "id": "heading-86"
        },
        {
          "level": 3,
          "title": "6.4 Where Each Guardrail Applies",
          "id": "heading-87"
        },
        {
          "level": 2,
          "title": "7. Summary Counts",
          "id": "heading-88"
        },
        {
          "level": 2,
          "title": "8. Quantitative ML & Mental Models Intelligence Layer",
          "id": "heading-89"
        }
      ],
      "lastUpdated": "2026-12-27T21:02:09.924Z"
    },
    {
      "id": "end-to-end-workflows",
      "title": "End-to-End Workflows",
      "source": "C:\\AI Projects\\cadenceos/docs/END_TO_END_WORKFLOWS.md",
      "content": "# CadenceOS End-to-End Workflows\r\n\r\n**Repository:** `C:\\AI Projects\\cadenceos`  \r\n**Package:** `@cadence-os/mcp` (v0.2.1)  \r\n**Scope:** 6 complete, chained end-to-end workflows spanning all 16 modules, tracker bridges, and exporters.\r\n\r\nEvery workflow follows the shared CadenceOS HITL contract:\r\n\r\n1. **Preview** — call tool with `dryRun: true` → receive `confirmationToken` + `idempotencyKey` + `preview`\r\n2. **Confirm** — call again with `dryRun: false`, `confirmationToken`, `idempotencyKey` → committed `result`\r\n3. **Export** — `document_exporter` or `diagram_and_whiteboard_generator` (may themselves require HITL confirm)\r\n4. **Verify** — `verifyChain()` on AuditLogger returns `true`; `hallucination_and_citation_verifier` flags unsupported claims\r\n\r\n---\r\n\r\n## Workflow 1 — Commercial Bid & RFP-to-Contract Pipeline\r\n\r\n**Goal:** Take a raw RFP/tender document through deconstruction, compliance matrix, PERT WBS, EVM baseline, SOW generation, and export to an `.xlsx` bid pack.\r\n\r\n### Exact tool sequence\r\n\r\n```\r\nStep 1: rfp_tender_deconstructor        (sector: public_gds, rfpText)\r\nStep 2: compliance_and_bid_matrix_builder (deconstruction output, noGoCriteria, capabilityProfile)\r\nStep 3: wbs_and_effort_estimator        (scopeItems, methodology: safe, teamProfile)\r\nStep 4: budget_and_evm_controller       (pv, ev, ac, bac, periodLabel)\r\nStep 5: sow_and_contract_generator      (wbs output, ratecard, client, parties, terms, governingLaw, sector)\r\nStep 6: document_exporter               (format: xlsx, content: bid pack sheets, dryRun: true → confirm)\r\n```\r\n\r\n### Copy-pasteable prompt\r\n\r\n```\r\nDeconstruct this RFP tender with `rfp_tender_deconstructor` using sector `public_gds`. Then build a compliance matrix with `compliance_and_bid_matrix_builder` against our capability profile, emitting a GO/NO-GO recommendation. If GO, produce a three-point PERT WBS with `wbs_and_effort_estimator` (methodology: safe). Run full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with `budget_and_evm_controller`. Generate a sector-tailored SOW with `sow_and_contract_generator`. Finally export the complete bid pack (WBS, EVM, SOW) to `.xlsx` via `document_exporter` — preview with `dryRun: true`, capture the confirmationToken + idempotencyKey, then confirm with `dryRun: false`.\r\n```\r\n\r\n### Verification checklist\r\n\r\n- [ ] `rfp_tender_deconstructor` returns `sections[]`, `mandatoryCriteria[]`, `evaluationCriteria[]`, `deadlines[]`, `estimatedEffortHours`, `confidence`\r\n- [ ] `compliance_and_bid_matrix_builder` returns `goNoGoRecommendation` of `\"GO\"` or `\"CONDITIONAL\"`, `score` 0-100, `matrix[]` with `met`/`gap`/`weight`\r\n- [ ] `wbs_and_effort_estimator` returns `wbs[]` with `pertEffort`, `confidenceRange`, `totalEffortHours`, `criticalPath[]`\r\n- [ ] `budget_and_evm_controller` returns `cpi`, `spi`, `eac`, `status` (`\"ON_TRACK\"\\|\"AT_RISK\"\\|\"OFF_TRACK\"`)\r\n- [ ] `sow_and_contract_generator` returns `sowMarkdown`, `clauses[]`, `acceptanceCriteria[]`, `changeControlProcedure`\r\n- [ ] `document_exporter` dry-run returns `confirmationToken` + `idempotencyKey`; confirmed run returns `filePath`, `size`, `format: \"xlsx\"`; `.xlsx` is valid ZIP with `workbook.xml`\r\n- [ ] `AuditLogger.verifyChain()` returns `true` after all mutating calls\r\n\r\n---\r\n\r\n## Workflow 2 — UK Public Sector GDS & Regulatory Assurance Pipeline\r\n\r\n**Goal:** Run a GDS 14-point service standard audit (plus ISO 27001 / SOC 2 / WCAG 2.2), log non-compliant criteria as RAID items, get HITL confirmation, and export a `.docx` assurance pack.\r\n\r\n### Exact tool sequence\r\n\r\n```\r\nStep 1: governance_and_compliance_auditor   (artifacts[], framework: gds_14_point, gate: alpha|beta|live)\r\nStep 2: governance_and_compliance_auditor   (artifacts[], framework: iso_27001)\r\nStep 3: governance_and_compliance_auditor   (artifacts[], framework: soc2_type_ii)\r\nStep 4: governance_and_compliance_auditor   (artifacts[], framework: wcag_2_2_aa)\r\nStep 5: raid_and_decision_log_manager       (raidEntries from FAIL/PARTIAL results, adrIds)\r\nStep 6: artifact_quality_and_compliance_evaluator (assurance pack content, complianceFrameworks: [gds_14_point, iso_27001, soc2_type_ii, wcag_2_2_aa])\r\nStep 7: document_exporter                   (format: docx, content: assurance pack, dryRun: true → confirm)\r\n```\r\n\r\n### Copy-pasteable prompt\r\n\r\n```\r\nRun a GDS 14-point service standard audit on my delivery using `governance_and_compliance_auditor` with sector `public_gds`. Check compliance against `gds_14_point`, `iso_27001`, `soc2_type_ii`, and `wcag_2_2_aa`. For every FAIL or PARTIAL criterion, create a RAID entry with `raid_and_decision_log_manager` (type: \"risk\", impact × probability scored). Grade the assurance pack with `artifact_quality_and_compliance_evaluator` against all four frameworks. Then export the full remediation roadmap to `.docx` via `document_exporter` — preview with `dryRun: true`, capture confirmationToken + idempotencyKey, then confirm with `dryRun: false`.\r\n```\r\n\r\n### Verification checklist\r\n\r\n- [ ] `governance_and_compliance_auditor` returns `results[]` with `status: \"PASS\"\\|\"FAIL\"\\|\"PARTIAL\"\\|\"NOT_APPLICABLE\"`, `overallScore` 0-100, `gateRecommendation`\r\n- [ ] `raid_and_decision_log_manager` returns `raidLog`, `openRisks[]` with `score` (impact × probability), `decisions[]`\r\n- [ ] `artifact_quality_and_compliance_evaluator` returns `overallScore` 0-100, `grade: \"A\"\\|\"B\"\\|\"C\"\\|\"D\"\\|\"F\"`, `complianceResults[]` per framework\r\n- [ ] `document_exporter` dry-run returns tokens; confirmed run returns `filePath`, `size`, `format: \"docx\"`; `.docx` is valid ZIP with `word/document.xml`\r\n- [ ] `AuditLogger.verifyChain()` returns `true`\r\n\r\n---\r\n\r\n## Workflow 3 — Live Engineering & Tracker Execution Pipeline\r\n\r\n**Goal:** Break down a PRD into stories, query live work items from Jira/Azure DevOps/GitHub/Asana, sync status changes, and post standup comments back to the tracker.\r\n\r\n### Exact tool sequence\r\n\r\n```\r\nStep 1: epic_and_story_decomposer         (initiative, methodology, userPersonas)\r\nStep 2: acceptance_criteria_and_bdd_writer (story, nfrs)\r\nStep 3: tracker_list_active_connectors     (read-only: which trackers configured)\r\nStep 4: tracker_query_work_items           (tracker: jira|azure-devops|github|asana, query, maxResults)\r\nStep 5: tracker_sync_work_items            (tracker, operation: create|update|transition, itemId?, payload, dryRun: true → confirm)\r\nStep 6: tracker_post_status_comment        (tracker, itemId, comment, dryRun: true → confirm)\r\n```\r\n\r\n### Copy-pasteable prompt\r\n\r\n```\r\nDecompose this PRD into Epics → Features → Vertical-Sliced User Stories with `epic_and_story_decomposer` (methodology: scrum). Write Gherkin acceptance criteria with `acceptance_criteria_and_bdd_writer`. List active tracker connectors with `tracker_list_active_connectors`. Query live work items from Jira with `tracker_query_work_items` (tracker: jira, query: JQL). Sync status changes with `tracker_sync_work_items` (operation: transition, itemId, payload) — preview with dryRun: true, then confirm with dryRun: false. Post a standup summary comment with `tracker_post_status_comment` — preview, then confirm.\r\n```\r\n\r\n### Verification checklist\r\n\r\n- [ ] `epic_and_story_decomposer` returns `epics[]`, `features[]`, `stories[]` (with `sizePoints`, `moscoW`), `subtasks[]`\r\n- [ ] `acceptance_criteria_and_bdd_writer` returns `gherkin[]` (given/when/then), `nfrTestabilityScore` 0-100, `automatable`\r\n- [ ] `tracker_list_active_connectors` returns `connectors[]` with `name`, `type`, `configured`\r\n- [ ] `tracker_query_work_items` returns tracker-specific items (Jira issues, ADO work items, GitHub issues, Asana tasks)\r\n- [ ] `tracker_sync_work_items` dry-run returns `confirmationToken` + `idempotencyKey`; confirmed run mutates the live tracker\r\n- [ ] `tracker_post_status_comment` dry-run returns tokens; confirmed run posts comment to ticket\r\n- [ ] `AuditLogger.verifyChain()` returns `true` after all sync/comment calls\r\n\r\n---\r\n\r\n## Workflow 4 — Portfolio Forecasting & Flow Optimization Pipeline\r\n\r\n**Goal:** Run Value Stream Management, bottleneck analysis, flow metrics, Monte Carlo forecasting, DORA metrics, and produce an executive dashboard.\r\n\r\n### Exact tool sequence\r\n\r\n```\r\nStep 1: value_stream_mapper              (processSteps[])\r\nStep 2: bottleneck_and_waste_analyzer    (queueLengths, cycleTimes, wip)\r\nStep 3: flow_metrics_engine              (workItems[], timeWindowStart, timeWindowEnd)\r\nStep 4: monte_carlo_delivery_forecaster  (historicalThroughput, mode, itemsRemaining, trials: 10000)\r\nStep 5: dora_and_devops_metrics_aggregator (deployments[], leadTimes[], mttrMinutes, deploymentFrequencyPerWeek)\r\nStep 6: executive_steering_report_generator (reportType: board, periodStart, periodEnd, squadName, milestones, raids, budget, decisionsNeeded)\r\nStep 7: diagram_and_whiteboard_generator   (diagramType: vsm, format: drawio, sourceData: VSM output)\r\nStep 8: document_exporter                  (format: docx or xlsx, executive dashboard, dryRun: true → confirm)\r\n```\r\n\r\n### Copy-pasteable prompt\r\n\r\n```\r\nMap our idea-to-production value stream with `value_stream_mapper`. Run Little's Law bottleneck analysis with `bottleneck_and_waste_analyzer`. Compute flow metrics (cycle time P50/P85/P95, throughput, WIP, flow efficiency) with `flow_metrics_engine`. Run a seeded 10,000-trial Monte Carlo completion-date forecast with `monte_carlo_delivery_forecaster`. Compute DORA metrics (deployment frequency, lead time, change failure rate, MTTR, tier) with `dora_and_devops_metrics_aggregator`. Compile a board steering report with RAG status, milestone burnup, EVM health, and top RAIDs with `executive_steering_report_generator`. Generate a Draw.io VSM diagram with `diagram_and_whiteboard_generator` (format: drawio). Export the executive dashboard to `.docx` via `document_exporter` — preview with dryRun: true, then confirm with dryRun: false.\r\n```\r\n\r\n### Verification checklist\r\n\r\n- [ ] `value_stream_mapper` returns `totalLeadTimeHours`, `totalProcessTimeHours`, `pctCAndA`, `flowEfficiencyPct`, `steps[]`\r\n- [ ] `bottleneck_and_waste_analyzer` returns `bottleneckStepId`, `wasteTypes[]`, `littleLawValidation.consistent`, `recommendedWipLimits`\r\n- [ ] `flow_metrics_engine` returns `cycleTime.{p50,p85,p95,mean}`, `leadTime.{p50,p85,p95,mean}`, `throughput`, `wipCount`, `flowEfficiencyPct`, `agingWip[]`\r\n- [ ] `monte_carlo_delivery_forecaster` returns `p50/p70/p85/p95.{completionDate,itemCount}`, `coldStart`, `fallbackUsed`, `forecastSummary`\r\n- [ ] `dora_and_devops_metrics_aggregator` returns `doraTier: \"ELITE\"\\|\"HIGH\"\\|\"MEDIUM\"\\|\"LOW\"`, `changeFailureRatePct`, `mttrMinutes`\r\n- [ ] `executive_steering_report_generator` returns `ragStatus: \"RED\"\\|\"AMBER\"\\|\"GREEN\"`, `highlightReport`, `milestoneBurnup[]`, `evmHealth`\r\n- [ ] `diagram_and_whiteboard_generator` returns `validation.valid === true`, `content` (Draw.io XML), `fileName` ending in `.drawio`\r\n- [ ] `document_exporter` confirmed run returns `filePath`, `size`, `format`\r\n- [ ] `AuditLogger.verifyChain()` returns `true`\r\n\r\n---\r\n\r\n## Workflow 5 — Architecture & Visual Whiteboard Blueprinting Pipeline\r\n\r\n**Goal:** Discover system architecture, generate diagrams in multiple whiteboard formats, and export as a shareable artifact.\r\n\r\n### Exact tool sequence\r\n\r\n```\r\nStep 1: master_project_planner          (tasks[], resourceConstraints, baseline?)\r\nStep 2: team_and_art_roadmap_planner    (squads[], dependencies[], piCadenceWeeks)\r\nStep 3: diagram_and_whiteboard_generator (diagramType: roadmap, format: mermaid|drawio|miro|mural|lucidchart|plantuml|vsdx, sourceData)\r\nStep 4: diagram_and_whiteboard_generator (diagramType: vsm, format: drawio, sourceData)\r\nStep 5: diagram_and_whiteboard_generator (diagramType: wbs, format: mermaid, sourceData)\r\nStep 6: document_exporter                 (format: docx or pdf, architecture brief, dryRun: true → confirm)\r\n```\r\n\r\n### Copy-pasteable prompt\r\n\r\n```\r\nRun CPM scheduling with `master_project_planner` to identify the critical path. Lay out a SAFe ART Program Board with `team_and_art_roadmap_planner`. Generate architecture diagrams in multiple formats with `diagram_and_whiteboard_generator`: Mermaid roadmap, Draw.io VSM, Miro board JSON, Lucidchart CSV. Export the complete blueprint pack (CPM schedule, program board, diagrams) to `.docx` via `document_exporter` — preview with dryRun: true, capture confirmationToken + idempotencyKey, then confirm with dryRun: false.\r\n```\r\n\r\n### Verification checklist\r\n\r\n- [ ] `master_project_planner` returns `criticalPath[]`, `taskSchedule[]` (with `es/ef/ls/lf`, `totalFloat`, `isCritical`), `compressionOptions[]`\r\n- [ ] `team_and_art_roadmap_planner` returns `programBoard[]`, `crossTeamDependencies[]`, `syncCadence`\r\n- [ ] `diagram_and_whiteboard_generator` returns `validation.valid === true` for each format; `content` matches format (Mermaid `graph TD`, Draw.io `mxfile` XML, Miro JSON, Lucidchart CSV, PlantUML `@startuml...@enduml`, Visio `VisioDocument` XML)\r\n- [ ] `document_exporter` confirmed run returns `filePath`, `size`, `format`\r\n- [ ] `AuditLogger.verifyChain()` returns `true`\r\n\r\n---\r\n\r\n## Workflow 6 — ITIL 4 ServiceOps & Incident/Change Governance Pipeline\r\n\r\n**Goal:** Assess a proposed change through ITIL 4 CAB gate, correlate incidents to tech debt, get HITL dry-run confirmation, and maintain SHA-256 audit trail.\r\n\r\n### Exact tool sequence\r\n\r\n```\r\nStep 1: incident_and_problem_flow_correlator  (incidents[], problems[], techDebtItems[], mttrMinutes, cfrPct)\r\nStep 2: change_enablement_and_cab_assessor    (changeType, affectedServices[], blastRadius, backoutPlanExists, cabApproval[], changeWindow)\r\nStep 3: raid_and_decision_log_manager          (raidEntries from change risk, adrIds)\r\nStep 4: change_enablement_and_cab_assessor     (confirm with dryRun: false, confirmationToken, idempotencyKey)\r\nStep 5: artifact_quality_and_compliance_evaluator (change assessment content, complianceFrameworks: [iso_27001, soc2_type_ii])\r\nStep 6: document_exporter                      (format: docx, CAB pack, dryRun: true → confirm)\r\n```\r\n\r\n### Copy-pasteable prompt\r\n\r\n```\r\nCorrelate production incidents to backlog tech-debt items and DORA MTTR/CFR impact with `incident_and_problem_flow_correlator`. Classify the proposed change as ITIL 4 Standard / Normal / Emergency with `change_enablement_and_cab_assessor` (changeType, affectedServices, blastRadius, backoutPlanExists, cabApproval, changeWindow) — preview with dryRun: true. Log change risks as RAID entries with `raid_and_decision_log_manager`. Confirm the change assessment with `change_enablement_and_cab_assessor` using dryRun: false, confirmationToken, idempotencyKey. Grade the CAB pack with `artifact_quality_and_compliance_evaluator` against ISO 27001 and SOC 2. Export the CAB decision pack to `.docx` via `document_exporter` — preview with dryRun: true, then confirm with dryRun: false.\r\n```\r\n\r\n### Verification checklist\r\n\r\n- [ ] `incident_and_problem_flow_correlator` returns `correlations[]`, `rootCauseTrends[]`, `doraImpact.{mttrMinutes, cfrPct}`, `recommendedActions[]`\r\n- [ ] `change_enablement_and_cab_assessor` dry-run returns `confirmationToken` + `idempotencyKey`; confirmed run returns `changeCategory`, `cabReady`, `blastRadiusAssessment`, `backoutPlanValid`, `riskLevel`\r\n- [ ] `raid_and_decision_log_manager` returns `raidLog`, `openRisks[]` with `score`, `decisions[]`\r\n- [ ] `artifact_quality_and_compliance_evaluator` returns `overallScore` 0-100, `grade`, `complianceResults[]` per framework\r\n- [ ] `document_exporter` confirmed run returns `filePath`, `size`, `format: \"docx\"`\r\n- [ ] `AuditLogger.verifyChain()` returns `true` after all mutating calls (change assessment, RAID, export)\r\n\r\n---\r\n\r\n## Cross-Workflow Verification Patterns\r\n\r\n### HITL confirmation flow (applies to all mutating tools)\r\n\r\n```\r\n1. Call tool with { ..., dryRun: true }\r\n2. Capture: confirmationToken, idempotencyKey from response.data\r\n3. Call tool with { ..., dryRun: false, confirmationToken, idempotencyKey }\r\n4. Confirm response.data.dryRun === false and result committed\r\n5. Replay attempt with same token/key → throws \"fresh confirmation token required\" / \"fresh idempotency key required\"\r\n```\r\n\r\n### Audit chain verification\r\n\r\n```\r\nAfter any sequence of mutating calls:\r\nAuditLogger.verifyChain() === true\r\n```\r\n\r\n### Hallucination check (for generated deliverables)\r\n\r\n```\r\nhallucination_and_citation_verifier({\r\n  claimText: \"<generated content claims>\",\r\n  sourceOutputs: [<tool outputs to verify against>],\r\n  entities: [\"financial_figure\", \"ticket_id\", \"date\", \"citation\"]\r\n})\r\n→ overallVerdict: \"verified\" | \"unverified\" | \"unsupported\" | \"contradicted\"\r\n```\r\n\r\n### DeliveryProfile localization (optional, any workflow step)\r\n\r\n```\r\nPass sector (\"public_gds\"|\"private_enterprise\"|\"global_consulting\"|\"custom\")\r\nand methodologies ([\"scrum\"]|[\"safe\"]|[\"prince2\"]|...) in tool input\r\n→ Output includes terminology map: { timebox, planning, review, retrospective, daily, artifact, cadence }\r\n```\n---\n\n## 7. ML-Enhanced Delivery Forecasting Workflow\n\nThis workflow chains quantitative ML primitives across multiple tools to\nproduce a board-ready delivery forecast with audit-grade explainability.\n\nTools: `monte_carlo_delivery_forecaster` → `flow_metrics_engine` →\n`dora_and_devops_metrics_aggregator` → `executive_steering_report_generator`\n\n> \"Run a seeded Monte Carlo delivery forecast with `monte_carlo_delivery_forecaster`\n> for our current backlog, compute flow metrics with `flow_metrics_engine`,\n> assess DORA drift with `dora_and_devops_metrics_aggregator`, and compile a\n> board-ready steering report with `executive_steering_report_generator` — each\n> response carrying an `intelligence` explainability envelope.\"\n\nFlow:\n1. **Monte Carlo forecast** — seeded Cholesky-correlated Latin Hypercube\n   simulation over historical throughput; returns P50/P70/P85/P95 completion\n   dates with `intelligence.confidenceScore` and `intelligence.confidenceInterval`.\n2. **Flow metrics** — Kalman-smoothed cycle time percentiles with CUSUM/EWMA\n   drift detection; flags anomalies via `intelligence.anomalyAlerts`.\n3. **DORA aggregation** — CUSUM/EWMA drift on deployment frequency and lead\n   time; classifies DORA tier with `intelligence.mentalModels` (Cynefin domain).\n4. **Executive steering report** — RAG status, milestone burnup, EVM health,\n   top RAIDs; every tool response in the chain carries the `intelligence`\n   envelope for end-to-end auditability.\n\nVerification checklist:\n- [ ] All tool responses include `intelligence.modelsApplied` (non-empty array)\n- [ ] `intelligence.confidenceScore` is within [0, 1]\n- [ ] Monte Carlo output is deterministic: same seed ⇒ same P50/P85/P95\n- [ ] CUSUM/EWMA drift detectors do not alarm on stable series\n- [ ] No hardcoded tool/module counts — regenerate via\n  `node scripts/build-docs-data.js`\n",
      "headings": [
        {
          "level": 1,
          "title": "CadenceOS End-to-End Workflows",
          "id": "heading-1"
        },
        {
          "level": 2,
          "title": "Workflow 1 — Commercial Bid & RFP-to-Contract Pipeline",
          "id": "heading-2"
        },
        {
          "level": 3,
          "title": "Exact tool sequence",
          "id": "heading-3"
        },
        {
          "level": 3,
          "title": "Copy-pasteable prompt",
          "id": "heading-4"
        },
        {
          "level": 3,
          "title": "Verification checklist",
          "id": "heading-5"
        },
        {
          "level": 2,
          "title": "Workflow 2 — UK Public Sector GDS & Regulatory Assurance Pipeline",
          "id": "heading-6"
        },
        {
          "level": 3,
          "title": "Exact tool sequence",
          "id": "heading-7"
        },
        {
          "level": 3,
          "title": "Copy-pasteable prompt",
          "id": "heading-8"
        },
        {
          "level": 3,
          "title": "Verification checklist",
          "id": "heading-9"
        },
        {
          "level": 2,
          "title": "Workflow 3 — Live Engineering & Tracker Execution Pipeline",
          "id": "heading-10"
        },
        {
          "level": 3,
          "title": "Exact tool sequence",
          "id": "heading-11"
        },
        {
          "level": 3,
          "title": "Copy-pasteable prompt",
          "id": "heading-12"
        },
        {
          "level": 3,
          "title": "Verification checklist",
          "id": "heading-13"
        },
        {
          "level": 2,
          "title": "Workflow 4 — Portfolio Forecasting & Flow Optimization Pipeline",
          "id": "heading-14"
        },
        {
          "level": 3,
          "title": "Exact tool sequence",
          "id": "heading-15"
        },
        {
          "level": 3,
          "title": "Copy-pasteable prompt",
          "id": "heading-16"
        },
        {
          "level": 3,
          "title": "Verification checklist",
          "id": "heading-17"
        },
        {
          "level": 2,
          "title": "Workflow 5 — Architecture & Visual Whiteboard Blueprinting Pipeline",
          "id": "heading-18"
        },
        {
          "level": 3,
          "title": "Exact tool sequence",
          "id": "heading-19"
        },
        {
          "level": 3,
          "title": "Copy-pasteable prompt",
          "id": "heading-20"
        },
        {
          "level": 3,
          "title": "Verification checklist",
          "id": "heading-21"
        },
        {
          "level": 2,
          "title": "Workflow 6 — ITIL 4 ServiceOps & Incident/Change Governance Pipeline",
          "id": "heading-22"
        },
        {
          "level": 3,
          "title": "Exact tool sequence",
          "id": "heading-23"
        },
        {
          "level": 3,
          "title": "Copy-pasteable prompt",
          "id": "heading-24"
        },
        {
          "level": 3,
          "title": "Verification checklist",
          "id": "heading-25"
        },
        {
          "level": 2,
          "title": "Cross-Workflow Verification Patterns",
          "id": "heading-26"
        },
        {
          "level": 3,
          "title": "HITL confirmation flow (applies to all mutating tools)",
          "id": "heading-27"
        },
        {
          "level": 3,
          "title": "Audit chain verification",
          "id": "heading-28"
        },
        {
          "level": 3,
          "title": "Hallucination check (for generated deliverables)",
          "id": "heading-29"
        },
        {
          "level": 3,
          "title": "DeliveryProfile localization (optional, any workflow step)",
          "id": "heading-30"
        },
        {
          "level": 2,
          "title": "7. ML-Enhanced Delivery Forecasting Workflow",
          "id": "heading-31"
        }
      ],
      "lastUpdated": "2026-12-27T21:02:09.925Z"
    }
  ]
};
