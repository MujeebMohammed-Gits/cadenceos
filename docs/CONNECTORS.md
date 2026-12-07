# Custom Connector YAML Guide

CadenceOS skills are portable MCP tool bundles. To wire CadenceOS into a custom
host or agent framework, author a connector YAML that references the stdio
command and the full tool list, then load it into your host's MCP client.

## Connector YAML schema

```yaml
server:
  name: cadenceos
  description: CadenceOS MCP server for delivery management
  command: npx
  args: ["@cadence-os/mcp"]
  transport: stdio   # or "streamable-http" with a URL endpoint
  cwd: .             # working directory of the host project

hitl:
  default: dry_run=true
  confirmationToken: single-use   # issued on dry_run, consumed on confirm
  idempotencyKey: single-use      # issued on dry_run, consumed on confirm
  replayRejected: true            # throws on token/key replay

audit:
  enabled: true
  hashChain: sha256               # AuditLogger append-only hash chain
  verifyChain: verifyChain()      # call to prove log integrity

modules:
  - id: commercial
    name: Commercial, Bidding & Pre-Sales
    tools:
      - rfp_tender_deconstructor
      - compliance_and_bid_matrix_builder
      - wbs_and_effort_estimator
      - sow_and_contract_generator
      - change_request_impact_analyzer
  - id: governance
    name: Governance, Public Sector, Compliance
    tools:
      - project_and_team_charter_generator
      - governance_and_compliance_auditor
      - raid_and_decision_log_manager
      - stakeholder_and_comms_planner
  - id: financials
    name: Financials, Project Costs, Margin & Funding
    tools:
      - ratecard_and_resource_cost_modeler
      - budget_and_evm_controller
      - funding_and_milestone_billing_planner
      - cost_of_delay_and_roi_calculator
  - id: roadmaps
    name: Product Strategy, Roadmaps & Master Project Planner
    tools:
      - product_roadmap_builder
      - team_and_art_roadmap_planner
      - master_project_planner
  - id: vsm
    name: Value Stream Management & Lean Flow
    tools:
      - value_stream_mapper
      - bottleneck_and_waste_analyzer
      - flow_efficiency_optimizer
  - id: backlog
    name: Backlog Engineering & Product Discovery
    tools:
      - epic_and_story_decomposer
      - acceptance_criteria_and_bdd_writer
      - backlog_hygiene_and_readiness_auditor
  - id: sprint-pi
    name: Sprint / PI Planning & Estimation
    tools:
      - team_capacity_and_roster_calculator
      - velocity_and_predictability_analyzer
      - story_point_and_complexity_calibrator
      - sprint_and_pi_plan_synthesizer
  - id: execution
    name: Agile Execution & Daily Flow Operations
    tools:
      - daily_standup_and_async_check_in_synthesizer
      - aging_wip_and_blocker_detector
      - scope_creep_and_churn_guard
      - pr_to_workitem_traceability_auditor
  - id: quality-release
    name: Quality, Security, Compliance & Release Readiness
    tools:
      - dod_and_gate_compliance_verifier
      - release_notes_and_changelog_generator
      - deployment_risk_and_readiness_scorer
  - id: itil
    name: ITIL 4 & ServiceOps Bridge
    tools:
      - change_enablement_and_cab_assessor
      - incident_and_problem_flow_correlator
  - id: metrics
    name: Metrics, Monte Carlo Forecasting & DORA
    tools:
      - flow_metrics_engine
      - monte_carlo_delivery_forecaster
      - dora_and_devops_metrics_aggregator
  - id: executive
    name: Executive Delivery Reporting & Portfolio Governance
    tools:
      - executive_steering_report_generator
      - qbr_and_portfolio_rollup_synthesizer
  - id: retro
    name: Retrospectives & Continuous Improvement
    tools:
      - retro_evidence_and_sentiment_gatherer
      - retro_action_accountability_tracker
  - id: exporters
    name: Document Exporters & Diagram Engine
    tools:
      - diagram_and_whiteboard_generator
      - document_exporter
  - id: rag
    name: Knowledge Base & RAG
    tools:
      - knowledge_base_ingestor
      - precedent_and_clause_retriever
      - project_memory_manager
  - id: eval
    name: Agent Evaluation, Guardrails & Self-Audit (Module 16)
    tools:
      - artifact_quality_and_compliance_evaluator
      - hallucination_and_citation_verifier
```

Total: **100 tools** across 16 modules.

## Host integration examples

### Claude Code

Run `npx @cadence-os/mcp init` in your project. It writes:

- `.claude/skills/cadenceos/cadenceos.json` — skill definition with all 100 tools
- `.claude/skills/cadenceos/SKILL.md` — progressive-disclosure SOP

Then call any tool over stdio from Claude Code:

```
tool: artifact_quality_and_compliance_evaluator
input: { artifactId: "<uuid>", artifactType: "sow", content: "...",
         workspaceId: "<uuid>" }
guard: { dryRun: true }
```

Receive `confirmationToken` + `idempotencyKey`; confirm with `dryRun: false`.

### OpenAI Codex

`npx @cadence-os/mcp init` writes `AGENTS.md` and `.codex/cadenceos.json`
(name, type: mcp, command, args, transport, tools, version). Point Codex's MCP
client at `.codex/cadenceos.json`.

### Antigravity

`npx @cadence-os/mcp init` writes `.agent/skills/cadenceos/skill.json`
(id, name, type: mcp, command, transport, tools, version).

### Claude Desktop

`npx @cadence-os/mcp init` writes `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "cadenceos": {
      "command": "npx",
      "args": ["@cadence-os/mcp"],
      "env": {}
    }
  }
}
```

### Generic `.mcp.json`

Also written by `init`:

```json
{
  "servers": {
    "cadenceos": {
      "command": "npx",
      "args": ["@cadence-os/mcp"],
      "transport": "stdio",
      "tools": [ "..." ]
    }
  }
}
```

## Tool call contract (all modules)

1. **Discover** — call `cadenceos_capabilities` for transport, modules, features.
2. **Preview** — call target tool with `dryRun: true`; receive
   `confirmationToken` + `idempotencyKey` + `preview`.
3. **Confirm** — call again with `dryRun: false`, `confirmationToken`,
   `idempotencyKey`; receive committed `result`.
4. **Replay protection** — reusing a consumed token/key throws
   `fresh confirmation token required` / `fresh idempotency key required`.
5. **Audit** — every mutating call is logged; call `verifyChain()` on the
   AuditLogger to prove integrity.

## Sector & methodology adaptation

Pass `sector` (`public_gds`, `private_enterprise`, `global_consulting`,
`custom`) and `methodologies` (`scrum`, `kanban`, `xp`, `crystal`, `safe`,
`less`, `prince2`, `msp`, `agilepm`, `itil4`) in tool input. Outputs carry
a `terminology` map (timebox, planning, review, retrospective, daily, artifact,
cadence) localized to the active profile. Defaults: `private_enterprise` +
`scrum`.

## Per-module SOPs

See `packages/skills/modules/module-XX-*/SKILL.md` — one per module — with
purpose, tools, input/output shapes, HITL flow, sector adaptation, and a
worked example.
