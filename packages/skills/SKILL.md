# CadenceOS Skill SOPs

Portable, progressive-disclosure skill definitions for all **16 CadenceOS modules**.
Each module is an MCP tool group exposed by `@cadence-os/mcp-server` over `stdio`
and `Streamable HTTP`. Every tool follows the same HITL contract (dry-run by
default, single-use confirmation token + idempotency key, AuditLogger on
mutating actions) and adapts its output terminology to a `DeliveryProfile`
(sector + methodologies).

## How to use a skill

1. Pick a module below and read its `SKILL.md` (under `modules/`).
2. Call the tool via MCP with `dryRun: true` to receive a single-use
   `confirmationToken` + `idempotencyKey` and a preview.
3. To commit, call again with `dryRun: false`, the token, and the key.
4. Replaying a consumed token/key throws (`fresh confirmation token required` /
   `fresh idempotency key required`).
5. All mutating calls are append-only audit-logged with a verifiable hash chain.

## Module quick reference

| # | Module | Tools | Purpose |
|---|--------|-------|---------|
| 1 | Commercial, Bidding & Pre-Sales | `rfp_tender_deconstructor`, `compliance_and_bid_matrix_builder`, `wbs_and_effort_estimator`, `sow_and_contract_generator`, `change_request_impact_analyzer` | RFP analysis, compliance matrix, PERT WBS, SOW/contract, change impact |
| 2 | Governance, Public Sector, Compliance | `project_and_team_charter_generator`, `governance_and_compliance_auditor`, `raid_and_decision_log_manager`, `stakeholder_and_comms_planner` | Charter/PID, GDS/ISO/SOC2 audit, RAID log, comms plan |
| 3 | Financials, Project Costs, Margin & Funding | `ratecard_and_resource_cost_modeler`, `budget_and_evm_controller`, `funding_and_milestone_billing_planner`, `cost_of_delay_and_roi_calculator` | Rate cards, EVM, funding tranches, WSJF/ROI |
| 4 | Product Strategy, Roadmaps & Master Project Planner | `product_roadmap_builder`, `team_and_art_roadmap_planner`, `master_project_planner` | Now/Next/Later roadmaps, ART boards, CPM schedule |
| 5 | Value Stream Management & Lean Flow | `value_stream_mapper`, `bottleneck_and_waste_analyzer`, `flow_efficiency_optimizer` | VSM, Little's Law, flow optimization |
| 6 | Backlog Engineering & Product Discovery | `epic_and_story_decomposer`, `acceptance_criteria_and_bdd_writer`, `backlog_hygiene_and_readiness_auditor` | Epics→stories, Gherkin BDD, DoR audit |
| 7 | Sprint / PI Planning & Estimation | `team_capacity_and_roster_calculator`, `velocity_and_predictability_analyzer`, `story_point_and_complexity_calibrator`, `sprint_and_pi_plan_synthesizer` | Capacity, velocity, story points, PI objectives |
| 8 | Agile Execution & Daily Flow Operations | `daily_standup_and_async_check_in_synthesizer`, `aging_wip_and_blocker_detector`, `scope_creep_and_churn_guard`, `pr_to_workitem_traceability_auditor` | Standups, aging WIP, scope creep, PR traceability |
| 9 | Quality, Security, Compliance & Release Readiness | `dod_and_gate_compliance_verifier`, `release_notes_and_changelog_generator`, `deployment_risk_and_readiness_scorer` | DoD gate, release notes, deployment risk |
| 10 | ITIL 4 & ServiceOps Bridge | `change_enablement_and_cab_assessor`, `incident_and_problem_flow_correlator` | CAB change classification, incident→problem correlation |
| 11 | Metrics, Monte Carlo Forecasting & DORA | `flow_metrics_engine`, `monte_carlo_delivery_forecaster`, `dora_and_devops_metrics_aggregator` | Flow/DORA metrics, seeded Monte Carlo, DORA tier |
| 12 | Executive Delivery Reporting & Portfolio Governance | `executive_steering_report_generator`, `qbr_and_portfolio_rollup_synthesizer` | Steering reports (RAG/EVM/RAID), QBR/portfolio rollups |
| 13 | Retrospectives & Continuous Improvement | `retro_evidence_and_sentiment_gatherer`, `retro_action_accountability_tracker` | Retro prompts (4Ls/Sailboat/Starfish/MadSadGlad), action tracking |
| 14 | Native Document Exporters & Whiteboard/Diagram Engine | `diagram_and_whiteboard_generator`, `document_exporter` | Diagrams (Mermaid/PlantUML/etc.), doc export (docx/xlsx/pdf/md/json/csv) |
| 15 | Knowledge Base & RAG (Ingestor, Retriever, Memory) | `knowledge_base_ingestor`, `precedent_and_clause_retriever`, `project_memory_manager` | Hybrid BM25+vector ingest/retrieval, episodic memory |
| 16 | Agent Evaluation, Guardrails & Self-Audit | `artifact_quality_and_compliance_evaluator`, `hallucination_and_citation_verifier` | Artifact grading vs rubrics, claim/citation verification |

## Sector & methodology adaptation

All outputs carry a `terminology` map (timebox, planning, review, retrospective,
daily, artifact, cadence, artifact) resolved from the active `DeliveryProfile`:

- Sectors: `public_gds`, `private_enterprise`, `global_consulting`, `custom`
- Methodologies: `scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`

Omit `sector`/`methodologies` to default to `private_enterprise` + `scrum`.

## Compliance frameworks

Module 2 and Module 16 accept `complianceFrameworks`:
`gds_14_point`, `iso_27001`, `iso_9001`, `soc2_type_ii`, `wcag_2_2_aa`.

## Where to find each module

- `modules/module-01-commercial/SKILL.md`
- `modules/module-02-governance/SKILL.md`
- `modules/module-03-financials/SKILL.md`
- `modules/module-04-roadmaps/SKILL.md`
- `modules/module-05-vsm/SKILL.md`
- `modules/module-06-backlog/SKILL.md`
- `modules/module-07-sprint-pi/SKILL.md`
- `modules/module-08-execution/SKILL.md`
- `modules/module-09-quality-release/SKILL.md`
- `modules/module-10-itil/SKILL.md`
- `modules/module-11-metrics/SKILL.md`
- `modules/module-12-executive/SKILL.md`
- `modules/module-13-retro/SKILL.md`
- `modules/module-14-exporters/SKILL.md`
- `modules/module-15-rag/SKILL.md`
- `modules/module-16-eval/SKILL.md`

## CLI packaging

`npx @cadence-os/mcp init` generates native skill/rule bundles:

- Claude Code: `.claude/skills/cadenceos/`
- OpenAI Codex: `AGENTS.md` + `.codex/`
- Antigravity: `.agent/skills/cadenceos/`
- MCP server config: `claude_desktop_config.json`, `.mcp.json`

---

> Convention: each `modules/module-XX-*/SKILL.md` is the authoritative SOP for
> that module — purpose, tools, input shape, output shape, HITL flow, sector
> adaptation, and a worked example. Start there before invoking a tool.
