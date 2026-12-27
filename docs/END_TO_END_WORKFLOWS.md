# CadenceOS End-to-End Workflows

**Repository:** `C:\AI Projects\cadenceos`  
**Package:** `@cadence-os/mcp` (v0.2.1)  
**Scope:** 6 complete, chained end-to-end workflows spanning all 16 modules, tracker bridges, and exporters.

Every workflow follows the shared CadenceOS HITL contract:

1. **Preview** — call tool with `dryRun: true` → receive `confirmationToken` + `idempotencyKey` + `preview`
2. **Confirm** — call again with `dryRun: false`, `confirmationToken`, `idempotencyKey` → committed `result`
3. **Export** — `document_exporter` or `diagram_and_whiteboard_generator` (may themselves require HITL confirm)
4. **Verify** — `verifyChain()` on AuditLogger returns `true`; `hallucination_and_citation_verifier` flags unsupported claims

---

## Workflow 1 — Commercial Bid & RFP-to-Contract Pipeline

**Goal:** Take a raw RFP/tender document through deconstruction, compliance matrix, PERT WBS, EVM baseline, SOW generation, and export to an `.xlsx` bid pack.

### Exact tool sequence

```
Step 1: rfp_tender_deconstructor        (sector: public_gds, rfpText)
Step 2: compliance_and_bid_matrix_builder (deconstruction output, noGoCriteria, capabilityProfile)
Step 3: wbs_and_effort_estimator        (scopeItems, methodology: safe, teamProfile)
Step 4: budget_and_evm_controller       (pv, ev, ac, bac, periodLabel)
Step 5: sow_and_contract_generator      (wbs output, ratecard, client, parties, terms, governingLaw, sector)
Step 6: document_exporter               (format: xlsx, content: bid pack sheets, dryRun: true → confirm)
```

### Copy-pasteable prompt

```
Deconstruct this RFP tender with `rfp_tender_deconstructor` using sector `public_gds`. Then build a compliance matrix with `compliance_and_bid_matrix_builder` against our capability profile, emitting a GO/NO-GO recommendation. If GO, produce a three-point PERT WBS with `wbs_and_effort_estimator` (methodology: safe). Run full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with `budget_and_evm_controller`. Generate a sector-tailored SOW with `sow_and_contract_generator`. Finally export the complete bid pack (WBS, EVM, SOW) to `.xlsx` via `document_exporter` — preview with `dryRun: true`, capture the confirmationToken + idempotencyKey, then confirm with `dryRun: false`.
```

### Verification checklist

- [ ] `rfp_tender_deconstructor` returns `sections[]`, `mandatoryCriteria[]`, `evaluationCriteria[]`, `deadlines[]`, `estimatedEffortHours`, `confidence`
- [ ] `compliance_and_bid_matrix_builder` returns `goNoGoRecommendation` of `"GO"` or `"CONDITIONAL"`, `score` 0-100, `matrix[]` with `met`/`gap`/`weight`
- [ ] `wbs_and_effort_estimator` returns `wbs[]` with `pertEffort`, `confidenceRange`, `totalEffortHours`, `criticalPath[]`
- [ ] `budget_and_evm_controller` returns `cpi`, `spi`, `eac`, `status` (`"ON_TRACK"\|"AT_RISK"\|"OFF_TRACK"`)
- [ ] `sow_and_contract_generator` returns `sowMarkdown`, `clauses[]`, `acceptanceCriteria[]`, `changeControlProcedure`
- [ ] `document_exporter` dry-run returns `confirmationToken` + `idempotencyKey`; confirmed run returns `filePath`, `size`, `format: "xlsx"`; `.xlsx` is valid ZIP with `workbook.xml`
- [ ] `AuditLogger.verifyChain()` returns `true` after all mutating calls

---

## Workflow 2 — UK Public Sector GDS & Regulatory Assurance Pipeline

**Goal:** Run a GDS 14-point service standard audit (plus ISO 27001 / SOC 2 / WCAG 2.2), log non-compliant criteria as RAID items, get HITL confirmation, and export a `.docx` assurance pack.

### Exact tool sequence

```
Step 1: governance_and_compliance_auditor   (artifacts[], framework: gds_14_point, gate: alpha|beta|live)
Step 2: governance_and_compliance_auditor   (artifacts[], framework: iso_27001)
Step 3: governance_and_compliance_auditor   (artifacts[], framework: soc2_type_ii)
Step 4: governance_and_compliance_auditor   (artifacts[], framework: wcag_2_2_aa)
Step 5: raid_and_decision_log_manager       (raidEntries from FAIL/PARTIAL results, adrIds)
Step 6: artifact_quality_and_compliance_evaluator (assurance pack content, complianceFrameworks: [gds_14_point, iso_27001, soc2_type_ii, wcag_2_2_aa])
Step 7: document_exporter                   (format: docx, content: assurance pack, dryRun: true → confirm)
```

### Copy-pasteable prompt

```
Run a GDS 14-point service standard audit on my delivery using `governance_and_compliance_auditor` with sector `public_gds`. Check compliance against `gds_14_point`, `iso_27001`, `soc2_type_ii`, and `wcag_2_2_aa`. For every FAIL or PARTIAL criterion, create a RAID entry with `raid_and_decision_log_manager` (type: "risk", impact × probability scored). Grade the assurance pack with `artifact_quality_and_compliance_evaluator` against all four frameworks. Then export the full remediation roadmap to `.docx` via `document_exporter` — preview with `dryRun: true`, capture confirmationToken + idempotencyKey, then confirm with `dryRun: false`.
```

### Verification checklist

- [ ] `governance_and_compliance_auditor` returns `results[]` with `status: "PASS"\|"FAIL"\|"PARTIAL"\|"NOT_APPLICABLE"`, `overallScore` 0-100, `gateRecommendation`
- [ ] `raid_and_decision_log_manager` returns `raidLog`, `openRisks[]` with `score` (impact × probability), `decisions[]`
- [ ] `artifact_quality_and_compliance_evaluator` returns `overallScore` 0-100, `grade: "A"\|"B"\|"C"\|"D"\|"F"`, `complianceResults[]` per framework
- [ ] `document_exporter` dry-run returns tokens; confirmed run returns `filePath`, `size`, `format: "docx"`; `.docx` is valid ZIP with `word/document.xml`
- [ ] `AuditLogger.verifyChain()` returns `true`

---

## Workflow 3 — Live Engineering & Tracker Execution Pipeline

**Goal:** Break down a PRD into stories, query live work items from Jira/Azure DevOps/GitHub/Asana, sync status changes, and post standup comments back to the tracker.

### Exact tool sequence

```
Step 1: epic_and_story_decomposer         (initiative, methodology, userPersonas)
Step 2: acceptance_criteria_and_bdd_writer (story, nfrs)
Step 3: tracker_list_active_connectors     (read-only: which trackers configured)
Step 4: tracker_query_work_items           (tracker: jira|azure-devops|github|asana, query, maxResults)
Step 5: tracker_sync_work_items            (tracker, operation: create|update|transition, itemId?, payload, dryRun: true → confirm)
Step 6: tracker_post_status_comment        (tracker, itemId, comment, dryRun: true → confirm)
```

### Copy-pasteable prompt

```
Decompose this PRD into Epics → Features → Vertical-Sliced User Stories with `epic_and_story_decomposer` (methodology: scrum). Write Gherkin acceptance criteria with `acceptance_criteria_and_bdd_writer`. List active tracker connectors with `tracker_list_active_connectors`. Query live work items from Jira with `tracker_query_work_items` (tracker: jira, query: JQL). Sync status changes with `tracker_sync_work_items` (operation: transition, itemId, payload) — preview with dryRun: true, then confirm with dryRun: false. Post a standup summary comment with `tracker_post_status_comment` — preview, then confirm.
```

### Verification checklist

- [ ] `epic_and_story_decomposer` returns `epics[]`, `features[]`, `stories[]` (with `sizePoints`, `moscoW`), `subtasks[]`
- [ ] `acceptance_criteria_and_bdd_writer` returns `gherkin[]` (given/when/then), `nfrTestabilityScore` 0-100, `automatable`
- [ ] `tracker_list_active_connectors` returns `connectors[]` with `name`, `type`, `configured`
- [ ] `tracker_query_work_items` returns tracker-specific items (Jira issues, ADO work items, GitHub issues, Asana tasks)
- [ ] `tracker_sync_work_items` dry-run returns `confirmationToken` + `idempotencyKey`; confirmed run mutates the live tracker
- [ ] `tracker_post_status_comment` dry-run returns tokens; confirmed run posts comment to ticket
- [ ] `AuditLogger.verifyChain()` returns `true` after all sync/comment calls

---

## Workflow 4 — Portfolio Forecasting & Flow Optimization Pipeline

**Goal:** Run Value Stream Management, bottleneck analysis, flow metrics, Monte Carlo forecasting, DORA metrics, and produce an executive dashboard.

### Exact tool sequence

```
Step 1: value_stream_mapper              (processSteps[])
Step 2: bottleneck_and_waste_analyzer    (queueLengths, cycleTimes, wip)
Step 3: flow_metrics_engine              (workItems[], timeWindowStart, timeWindowEnd)
Step 4: monte_carlo_delivery_forecaster  (historicalThroughput, mode, itemsRemaining, trials: 10000)
Step 5: dora_and_devops_metrics_aggregator (deployments[], leadTimes[], mttrMinutes, deploymentFrequencyPerWeek)
Step 6: executive_steering_report_generator (reportType: board, periodStart, periodEnd, squadName, milestones, raids, budget, decisionsNeeded)
Step 7: diagram_and_whiteboard_generator   (diagramType: vsm, format: drawio, sourceData: VSM output)
Step 8: document_exporter                  (format: docx or xlsx, executive dashboard, dryRun: true → confirm)
```

### Copy-pasteable prompt

```
Map our idea-to-production value stream with `value_stream_mapper`. Run Little's Law bottleneck analysis with `bottleneck_and_waste_analyzer`. Compute flow metrics (cycle time P50/P85/P95, throughput, WIP, flow efficiency) with `flow_metrics_engine`. Run a seeded 10,000-trial Monte Carlo completion-date forecast with `monte_carlo_delivery_forecaster`. Compute DORA metrics (deployment frequency, lead time, change failure rate, MTTR, tier) with `dora_and_devops_metrics_aggregator`. Compile a board steering report with RAG status, milestone burnup, EVM health, and top RAIDs with `executive_steering_report_generator`. Generate a Draw.io VSM diagram with `diagram_and_whiteboard_generator` (format: drawio). Export the executive dashboard to `.docx` via `document_exporter` — preview with dryRun: true, then confirm with dryRun: false.
```

### Verification checklist

- [ ] `value_stream_mapper` returns `totalLeadTimeHours`, `totalProcessTimeHours`, `pctCAndA`, `flowEfficiencyPct`, `steps[]`
- [ ] `bottleneck_and_waste_analyzer` returns `bottleneckStepId`, `wasteTypes[]`, `littleLawValidation.consistent`, `recommendedWipLimits`
- [ ] `flow_metrics_engine` returns `cycleTime.{p50,p85,p95,mean}`, `leadTime.{p50,p85,p95,mean}`, `throughput`, `wipCount`, `flowEfficiencyPct`, `agingWip[]`
- [ ] `monte_carlo_delivery_forecaster` returns `p50/p70/p85/p95.{completionDate,itemCount}`, `coldStart`, `fallbackUsed`, `forecastSummary`
- [ ] `dora_and_devops_metrics_aggregator` returns `doraTier: "ELITE"\|"HIGH"\|"MEDIUM"\|"LOW"`, `changeFailureRatePct`, `mttrMinutes`
- [ ] `executive_steering_report_generator` returns `ragStatus: "RED"\|"AMBER"\|"GREEN"`, `highlightReport`, `milestoneBurnup[]`, `evmHealth`
- [ ] `diagram_and_whiteboard_generator` returns `validation.valid === true`, `content` (Draw.io XML), `fileName` ending in `.drawio`
- [ ] `document_exporter` confirmed run returns `filePath`, `size`, `format`
- [ ] `AuditLogger.verifyChain()` returns `true`

---

## Workflow 5 — Architecture & Visual Whiteboard Blueprinting Pipeline

**Goal:** Discover system architecture, generate diagrams in multiple whiteboard formats, and export as a shareable artifact.

### Exact tool sequence

```
Step 1: master_project_planner          (tasks[], resourceConstraints, baseline?)
Step 2: team_and_art_roadmap_planner    (squads[], dependencies[], piCadenceWeeks)
Step 3: diagram_and_whiteboard_generator (diagramType: roadmap, format: mermaid|drawio|miro|mural|lucidchart|plantuml|vsdx, sourceData)
Step 4: diagram_and_whiteboard_generator (diagramType: vsm, format: drawio, sourceData)
Step 5: diagram_and_whiteboard_generator (diagramType: wbs, format: mermaid, sourceData)
Step 6: document_exporter                 (format: docx or pdf, architecture brief, dryRun: true → confirm)
```

### Copy-pasteable prompt

```
Run CPM scheduling with `master_project_planner` to identify the critical path. Lay out a SAFe ART Program Board with `team_and_art_roadmap_planner`. Generate architecture diagrams in multiple formats with `diagram_and_whiteboard_generator`: Mermaid roadmap, Draw.io VSM, Miro board JSON, Lucidchart CSV. Export the complete blueprint pack (CPM schedule, program board, diagrams) to `.docx` via `document_exporter` — preview with dryRun: true, capture confirmationToken + idempotencyKey, then confirm with dryRun: false.
```

### Verification checklist

- [ ] `master_project_planner` returns `criticalPath[]`, `taskSchedule[]` (with `es/ef/ls/lf`, `totalFloat`, `isCritical`), `compressionOptions[]`
- [ ] `team_and_art_roadmap_planner` returns `programBoard[]`, `crossTeamDependencies[]`, `syncCadence`
- [ ] `diagram_and_whiteboard_generator` returns `validation.valid === true` for each format; `content` matches format (Mermaid `graph TD`, Draw.io `mxfile` XML, Miro JSON, Lucidchart CSV, PlantUML `@startuml...@enduml`, Visio `VisioDocument` XML)
- [ ] `document_exporter` confirmed run returns `filePath`, `size`, `format`
- [ ] `AuditLogger.verifyChain()` returns `true`

---

## Workflow 6 — ITIL 4 ServiceOps & Incident/Change Governance Pipeline

**Goal:** Assess a proposed change through ITIL 4 CAB gate, correlate incidents to tech debt, get HITL dry-run confirmation, and maintain SHA-256 audit trail.

### Exact tool sequence

```
Step 1: incident_and_problem_flow_correlator  (incidents[], problems[], techDebtItems[], mttrMinutes, cfrPct)
Step 2: change_enablement_and_cab_assessor    (changeType, affectedServices[], blastRadius, backoutPlanExists, cabApproval[], changeWindow)
Step 3: raid_and_decision_log_manager          (raidEntries from change risk, adrIds)
Step 4: change_enablement_and_cab_assessor     (confirm with dryRun: false, confirmationToken, idempotencyKey)
Step 5: artifact_quality_and_compliance_evaluator (change assessment content, complianceFrameworks: [iso_27001, soc2_type_ii])
Step 6: document_exporter                      (format: docx, CAB pack, dryRun: true → confirm)
```

### Copy-pasteable prompt

```
Correlate production incidents to backlog tech-debt items and DORA MTTR/CFR impact with `incident_and_problem_flow_correlator`. Classify the proposed change as ITIL 4 Standard / Normal / Emergency with `change_enablement_and_cab_assessor` (changeType, affectedServices, blastRadius, backoutPlanExists, cabApproval, changeWindow) — preview with dryRun: true. Log change risks as RAID entries with `raid_and_decision_log_manager`. Confirm the change assessment with `change_enablement_and_cab_assessor` using dryRun: false, confirmationToken, idempotencyKey. Grade the CAB pack with `artifact_quality_and_compliance_evaluator` against ISO 27001 and SOC 2. Export the CAB decision pack to `.docx` via `document_exporter` — preview with dryRun: true, then confirm with dryRun: false.
```

### Verification checklist

- [ ] `incident_and_problem_flow_correlator` returns `correlations[]`, `rootCauseTrends[]`, `doraImpact.{mttrMinutes, cfrPct}`, `recommendedActions[]`
- [ ] `change_enablement_and_cab_assessor` dry-run returns `confirmationToken` + `idempotencyKey`; confirmed run returns `changeCategory`, `cabReady`, `blastRadiusAssessment`, `backoutPlanValid`, `riskLevel`
- [ ] `raid_and_decision_log_manager` returns `raidLog`, `openRisks[]` with `score`, `decisions[]`
- [ ] `artifact_quality_and_compliance_evaluator` returns `overallScore` 0-100, `grade`, `complianceResults[]` per framework
- [ ] `document_exporter` confirmed run returns `filePath`, `size`, `format: "docx"`
- [ ] `AuditLogger.verifyChain()` returns `true` after all mutating calls (change assessment, RAID, export)

---

## Cross-Workflow Verification Patterns

### HITL confirmation flow (applies to all mutating tools)

```
1. Call tool with { ..., dryRun: true }
2. Capture: confirmationToken, idempotencyKey from response.data
3. Call tool with { ..., dryRun: false, confirmationToken, idempotencyKey }
4. Confirm response.data.dryRun === false and result committed
5. Replay attempt with same token/key → throws "fresh confirmation token required" / "fresh idempotency key required"
```

### Audit chain verification

```
After any sequence of mutating calls:
AuditLogger.verifyChain() === true
```

### Hallucination check (for generated deliverables)

```
hallucination_and_citation_verifier({
  claimText: "<generated content claims>",
  sourceOutputs: [<tool outputs to verify against>],
  entities: ["financial_figure", "ticket_id", "date", "citation"]
})
→ overallVerdict: "verified" | "unverified" | "unsupported" | "contradicted"
```

### DeliveryProfile localization (optional, any workflow step)

```
Pass sector ("public_gds"|"private_enterprise"|"global_consulting"|"custom")
and methodologies (["scrum"]|["safe"]|["prince2"]|...) in tool input
→ Output includes terminology map: { timebox, planning, review, retrospective, daily, artifact, cadence }
```
---

## 7. ML-Enhanced Delivery Forecasting Workflow

This workflow chains quantitative ML primitives across multiple tools to
produce a board-ready delivery forecast with audit-grade explainability.

Tools: `monte_carlo_delivery_forecaster` → `flow_metrics_engine` →
`dora_and_devops_metrics_aggregator` → `executive_steering_report_generator`

> "Run a seeded Monte Carlo delivery forecast with `monte_carlo_delivery_forecaster`
> for our current backlog, compute flow metrics with `flow_metrics_engine`,
> assess DORA drift with `dora_and_devops_metrics_aggregator`, and compile a
> board-ready steering report with `executive_steering_report_generator` — each
> response carrying an `intelligence` explainability envelope."

Flow:
1. **Monte Carlo forecast** — seeded Cholesky-correlated Latin Hypercube
   simulation over historical throughput; returns P50/P70/P85/P95 completion
   dates with `intelligence.confidenceScore` and `intelligence.confidenceInterval`.
2. **Flow metrics** — Kalman-smoothed cycle time percentiles with CUSUM/EWMA
   drift detection; flags anomalies via `intelligence.anomalyAlerts`.
3. **DORA aggregation** — CUSUM/EWMA drift on deployment frequency and lead
   time; classifies DORA tier with `intelligence.mentalModels` (Cynefin domain).
4. **Executive steering report** — RAG status, milestone burnup, EVM health,
   top RAIDs; every tool response in the chain carries the `intelligence`
   envelope for end-to-end auditability.

Verification checklist:
- [ ] All tool responses include `intelligence.modelsApplied` (non-empty array)
- [ ] `intelligence.confidenceScore` is within [0, 1]
- [ ] Monte Carlo output is deterministic: same seed ⇒ same P50/P85/P95
- [ ] CUSUM/EWMA drift detectors do not alarm on stable series
- [ ] No hardcoded tool/module counts — regenerate via
  `node scripts/build-docs-data.js`
