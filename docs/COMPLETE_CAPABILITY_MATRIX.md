# CadenceOS Complete Capability Matrix

**Repository:** `C:\AI Projects\cadenceos`  
**Package:** `@cadence-os/mcp` (v0.2.1)  
**MCP Name:** `io.github.MujeebMohammed-Gits/cadenceos`  
**Entry point:** `npx @cadence-os/mcp` (stdio) or `TRANSPORT=streamable-http node packages/server/dist/transports/streamable-http.js`  
**Node:** >=22.0.0, ESM, TypeScript, Zod, Vitest

---

## 1. Overview

CadenceOS is an open, agent-native Model Context Protocol (MCP) server for end-to-end Agile, Product, Program & Service Delivery Management. It exposes **50 deterministic delivery tools across 16 modules**, plus **1 core diagnostic tool** (`cadenceos_capabilities`) and **4 live tracker bridge tools** (`tracker_list_active_connectors`, `tracker_query_work_items`, `tracker_sync_work_items`, `tracker_post_status_comment`), registered in `packages/server/src/transports/stdio.ts`.

Every mutating tool follows a single shared contract:

| Contract element | Mechanism | File |
|---|---|---|
| HITL dry-run guard | `dryRun: true` issues a single-use `confirmationToken` + `idempotencyKey`; `dryRun: false` requires both and rejects replay by throwing | `packages/skills-commercial/src/hitl.ts` (and per-package mirrors) |
| Audit log | Append-only SHA-256 hash chain on every mutating call; `verifyChain()` proves integrity | `packages/server/src/security/audit-log.ts` |
| DeliveryProfile | Sector/methodology terminology localization + compliance rule packs | `packages/core/src/delivery-profile.ts` |
| Response envelope | `{ ok, data, error, meta }` via `ToolResponseSchema` | `packages/core/src/schemas.ts` |

---

## 2. Shared Contracts

### 2.1 HITL Guard (HitlEnforcer)

Every mutating tool accepts a `HitlGuard`:

```ts
export const HitlGuardSchema = z.object({
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});
```

Flow:
1. **Preview** — call with `dryRun: true` → returns `confirmationToken` + `idempotencyKey` (both `crypto.randomUUID()`) + `preview`. Nothing is committed.
2. **Confirm** — call with `dryRun: false`, `confirmationToken`, `idempotencyKey` → both are consumed (deleted). Replay of either throws `"fresh confirmation token required"` / `"fresh idempotency key required"`.
3. **Audit** — every mutating call (dry or confirmed) is logged to the `AuditLogger` with `timestamp|actor|tool|inputHash|previousHash` SHA-256 chaining.

### 2.2 DeliveryProfile

```ts
export const DeliveryProfileSchema = z.object({
  workspaceId: z.string().uuid(),
  sector: z.enum(["public_gds", "private_enterprise", "global_consulting", "custom"]),
  methodologies: z.array(z.enum(["scrum","kanban","xp","crystal","safe","less","prince2","msp","agilepm","itil4"])).default(["scrum"]),
  complianceFrameworks: z.array(z.enum(["gds_14_point","iso_27001","iso_9001","soc2_type_ii","wcag_2_2_aa"])).default([]),
  terminologyOverrides: z.record(z.string(), z.string()).default({}),
  customRules: z.record(z.string(), z.unknown()).default({}),
});
```

`DeliveryProfileEngine.resolveTerminology(concept)` maps generic concepts (timebox, planning, review, retrospective, daily, artifact, cadence) to sector/methodology-specific terms (e.g. scrum → "Sprint", safe → "Program Increment (PI)", prince2 → "Stage").

Built-in compliance rule packs: `gds_14_point` (14 rules), `iso_27001` (6 rules), `iso_9001` (6 rules), `soc2_type_ii` (8 rules), `wcag_2_2_aa` (8 rules).

### 2.3 ToolResponse Envelope

All handlers return:

```ts
{
  ok: boolean,
  data?: <tool-specific>,
  error?: { code: string; message: string },
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number }
}
```

---

## 3. Module-by-Module Tool Inventory

### Module 1 — Commercial, Bidding & Pre-Sales (5 tools)

**Package:** `packages/skills-commercial` (`@cadence-os/mcp-skills-commercial`)  
**HITL:** Yes, all 5 tools wrapped in `HitlEnforcer`

#### 1.1 `rfp_tender_deconstructor`
**Purpose:** Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text. Deterministic parse of sections, criteria, deadlines, effort estimate and confidence score.

**Input schema** (`RfpTenderDeconstructorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `rfpText` | Yes | `string` (min 1) | Raw RFP/tender text to parse |
| `docId` | No | `string` (uuid) | Optional source document ID |
| `sector` | No | `Sector` | Sector hint for terminology |
| `pageRanges` | No | `array[tuple[number, number]]` | Optional page ranges to scan |

**Output** (`RfpTenderDeconstructorOutputSchema`):
- `sections[]` — `{ id, title, startPage?, endPage?, summary, requirements[] }`
- `mandatoryCriteria[]` — `string[]`
- `evaluationCriteria[]` — `string[]`
- `deadlines[]` — `{ label, date?, type: "submission\|clarification\|award\|other" }`
- `estimatedEffortHours` — `number` (>=0)
- `confidence` — `number` (0..1)
- `citations[]` — `{ docId, section, page }`

**Where to use:** Public Sector (GDS tenders), Private Enterprise (RFP responses), Global Consulting (bid qualification), Software/Audit Delivery (SOW scoping).

**Example prompt:**
> "Deconstruct this UK government RFP into structured requirement rows with deadlines using `rfp_tender_deconstructor` with sector `public_gds`."

---

#### 1.2 `compliance_and_bid_matrix_builder`
**Purpose:** Maps RFP deconstruction output to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation.

**Input schema** (`ComplianceBidMatrixInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `deconstruction` | Yes | `RfpTenderDeconstructorOutput` | Output from `rfp_tender_deconstructor` |
| `noGoCriteria` | Yes | `string[]` | Criteria that trigger NO-GO if unmet |
| `capabilityProfile` | Yes | `Record<string, unknown>` | Bidder capability self-assessment |

**Output** (`ComplianceBidMatrixOutputSchema`):
- `matrix[]` — `{ criterion, met: boolean, gap?, evidence?, weight: number (0..1) }`
- `score` — `number` (0..100)
- `goNoGoRecommendation` — `"GO" \| "NO-GO" \| "CONDITIONAL"`
- `rationale` — `string`

**Where to use:** Bid/no-go decision gates, compliance gap analysis, capability profiling.

**Example prompt:**
> "Build a bid compliance matrix and emit a GO/NO-GO callout using `compliance_and_bid_matrix_builder` with my capability profile and the deconstructed RFP."

---

#### 1.3 `wbs_and_effort_estimator`
**Purpose:** Bottom-up WBS with three-point PERT effort (optimistic/most-likely/pessimistic), standard deviation, and P50/P85/P95 confidence intervals.

**Input schema** (`WbsEffortEstimatorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `scopeItems[]` | Yes | `array[{ id, name, parentId?, complexity: "trivial\|small\|medium\|large\|xl" }]` | Hierarchical scope items |
| `methodology` | Yes | `Methodology` | Estimation methodology |
| `teamProfile` | Yes | `Record<string, unknown>` | Team capacity/skill profile |
| `confidenceFactors` | No | `string[]` | Optional risk/confidence factors |

**Output** (`WbsEffortEstimatorOutputSchema`):
- `wbs[]` — `{ id, parentId?, name, effortOptimistic, effortMostLikely, effortPessimistic, pertEffort, confidenceRange: [number, number] }`
- `totalEffortHours` — `number` (>=0)
- `criticalPath` — `string[]`

**Where to use:** Program planning, effort estimation, bid pricing, capacity planning.

**Example prompt:**
> "Produce a PERT WBS with effort ranges for a cloud migration program using `wbs_and_effort_estimator` with methodology `safe`."

---

#### 1.4 `sow_and_contract_generator`
**Purpose:** Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control.

**Input schema** (`SowContractGeneratorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `wbs` | Yes | `WbsEffortEstimatorOutput` | WBS from `wbs_and_effort_estimator` |
| `ratecard` | Yes | `Record<string, number>` | Role → daily rate |
| `client` | Yes | `string` | Client name |
| `parties` | Yes | `string[]` | Contracting parties |
| `terms` | Yes | `string` | Contract terms |
| `governingLaw` | Yes | `string` | Governing law jurisdiction |
| `sector` | No | `Sector` | Sector for terminology tailoring |

**Output** (`SowContractGeneratorOutputSchema`):
- `sowMarkdown` — `string` (full SOW markdown)
- `docxPath?` — `string` (optional exported path)
- `clauses[]` — `string[]`
- `changeControlProcedure` — `string`
- `acceptanceCriteria[]` — `string[]`

**Where to use:** Contract generation, SOW drafting, statement of work for client engagements.

**Example prompt:**
> "Generate a `public_gds`-tailored SOW for a digital service with milestones using `sow_and_contract_generator`."

---

#### 1.5 `change_request_impact_analyzer`
**Purpose:** Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost.

**Input schema** (`ChangeRequestImpactAnalyzerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `changeDescription` | Yes | `string` (min 1) | Description of the proposed change |
| `currentPlan` | Yes | `Record<string, unknown>` | Current plan baseline |
| `baseline` | No | `Record<string, unknown>` | Optional original baseline |

**Output** (`ChangeRequestImpactAnalyzerOutputSchema`):
- `impactOnEffortHours` — `number`
- `impactOnScheduleDays` — `number`
- `impactOnCost` — `number`
- `riskLevel` — `"LOW" \| "MEDIUM" \| "HIGH"`
- `recommendation` — `"ACCEPT" \| "REJECT" \| "ESCALATE"`

**Where to use:** Change control boards, scope change assessment, commercial variation analysis.

**Example prompt:**
> "Analyze a mid-build scope change's cost and schedule impact against the SOW baseline using `change_request_impact_analyzer`."

---

### Module 2 — Governance, Public Sector, Compliance (4 tools)

**Package:** `packages/skills-commercial`

#### 2.1 `project_and_team_charter_generator`
**Purpose:** Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix.

**Input schema** (`ProjectTeamCharterGeneratorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `project` | Yes | `{ id: uuid, name, description, sponsor }` | Project identification |
| `stakeholders[]` | Yes | `array[{ id: uuid, name, role, influence: 1-5, interest: 1-5 }]` | Stakeholder roster |
| `methodology` | Yes | `Methodology` | Delivery methodology |
| `sector` | Yes | `Sector` | Sector for terminology |
| `teamTopologyPreference` | No | `string` | Preferred team topology |

**Output** (`ProjectTeamCharterGeneratorOutputSchema`):
- `charter` — `string` (charter markdown)
- `pid?` — `string` (PRINCE2 PID)
- `raci[]` — `{ activity, roles: Record<string, "R"\|"A"\|"C"\|"I"> }`
- `teamTopology` — `string`
- `workingAgreements[]` — `string[]`

**Where to use:** Project initiation, PRINCE2 PID, team onboarding, governance setup.

**Example prompt:**
> "Draft a PRINCE2 PID with a RACI matrix for a new initiative using `project_and_team_charter_generator` with sector `public_gds`."

---

#### 2.2 `governance_and_compliance_auditor`
**Purpose:** Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA.

**Input schema** (`GovernanceComplianceAuditorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `artifacts[]` | Yes | `array[{ id: uuid, type, content, url? }]` | Artifacts to audit |
| `framework` | Yes | `ComplianceFramework` | `gds_14_point\|iso_27001\|iso_9001\|soc2_type_ii\|wcag_2_2_aa` |
| `gate` | No | `"alpha"\|"beta"\|"live"\|"stage_boundary"\|"tranche"` | Gate filter for applicable rules |

**Output** (`GovernanceComplianceAuditorOutputSchema`):
- `results[]` — `{ controlId, control, status: "PASS"\|"FAIL"\|"PARTIAL"\|"NOT_APPLICABLE", evidence, gap?, remediation? }`
- `overallScore` — `number` (0..100)
- `gateRecommendation` — `"PASS"\|"FAIL"\|"CONDITIONAL_PASS"`

**Where to use:** GDS service standard audits, ISO 27001 compliance, SOC 2 readiness, WCAG accessibility audits, gate reviews.

**Example prompt:**
> "Run a GDS 14-point service standard audit with sector `public_gds` using `governance_and_compliance_auditor` against `gds_14_point`, `iso_27001`, and `wcag_2_2_aa`."

---

#### 2.3 `raid_and_decision_log_manager`
**Purpose:** RAID log with probability × impact scoring, mitigation playbooks and ADR list.

**Input schema** (`RaidDecisionLogManagerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `raidEntries[]` | No | `array[{ type: "risk\|assumption\|issue\|dependency", title, description, owner, impact: 1-5, probability: 1-5, status: "open\|mitigating\|closed" }]` | RAID entries |
| `adrIds[]` | No | `string[]` | Linked Architecture Decision Record IDs |

**Output** (`RaidDecisionLogManagerOutputSchema`):
- `raidLog` — `string` (formatted RAID log)
- `decisions[]` — `{ id: uuid, decision, rationale, alternatives[], stakeholders[], date }`
- `openRisks[]` — `{ id: uuid, risk, score, mitigation }`
- `overdueActions[]` — `string[]`

**Where to use:** Risk registers, issue tracking, assumption logging, dependency management, decision records.

**Example prompt:**
> "Maintain a RAID log with scored risks, mitigations, and linked ADRs using `raid_and_decision_log_manager`."

---

#### 2.4 `stakeholder_and_comms_planner`
**Purpose:** Power/Interest matrix and communication cadence plan with RACI overlap flags.

**Input schema** (`StakeholderCommsPlannerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `stakeholders[]` | Yes | `array[{ id: uuid, name, role?, influence: 1-5, interest: 1-5 }]` | Stakeholder roster |
| `projectPhases[]` | Yes | `string[]` | Project phase names |
| `commsCadence` | Yes | `Record<string, string>` | Phase → cadence mapping |

**Output** (`StakeholderCommsPlannerOutputSchema`):
- `commsPlan[]` — `{ stakeholderId: uuid, channel, frequency, owner, template, nextDue? }`
- `raciOverlap[]` — `string[]`

**Where to use:** Stakeholder communication planning, executive comms, RACI overlap detection.

**Example prompt:**
> "Produce a comms cadence plan for executive and delivery stakeholders with RACI overlap flags using `stakeholder_and_comms_planner`."

---

### Module 3 — Financials, Project Costs, Margin & Funding (4 tools)

**Package:** `packages/skills-commercial`

#### 3.1 `ratecard_and_resource_cost_modeler`
**Purpose:** Blended rate, role cost model, monthly burn and gross-margin quote.

**Input schema** (`RatecardResourceCostModelerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `roles[]` | Yes | `array[{ role, rate: number >=0, allocationPct: number (0-100) }]` | Role rate cards |
| `onshoreOffshoreMix` | Yes | `number` (0-1) | Onshore/offshore blend ratio |
| `marginTargetPct` | Yes | `number` (0-100) | Target gross margin % |
| `overheadPct` | Yes | `number` (0-100) | Overhead % |

**Output** (`RatecardResourceCostModelerOutputSchema`):
- `blendedRate` — `number` (>=0)
- `costModel[]` — `{ role, monthlyCost: number >=0 }`
- `monthlyBurn` — `number` (>=0)
- `quote` — `{ revenue, cost, grossMarginPct }`

**Where to use:** Rate card modeling, burn rate calculation, commercial quotes, margin analysis.

**Example prompt:**
> "Model monthly burn and gross margin for a 6-squad delivery program using `ratecard_and_resource_cost_modeler`."

---

#### 3.2 `budget_and_evm_controller`
**Purpose:** Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status.

**Input schema** (`BudgetEvmControllerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `pv` | Yes | `number` | Planned Value |
| `ev` | Yes | `number` | Earned Value |
| `ac` | Yes | `number` | Actual Cost |
| `bac` | Yes | `number` | Budget at Completion |
| `periodLabel` | Yes | `string` | Reporting period label |

**Output** (`BudgetEvmControllerOutputSchema`):
- `cv` — `number\|null` (Cost Variance)
- `sv` — `number` (Schedule Variance)
- `cpi` — `number\|null` (Cost Performance Index)
- `spi` — `number` (Schedule Performance Index)
- `eac` — `number\|null` (Estimate at Completion)
- `etc` — `number\|null` (Estimate to Complete)
- `vac` — `number\|null` (Variance at Completion)
- `tcpi` — `number\|null` (To Complete Performance Index)
- `status` — `"ON_TRACK" \| "AT_RISK" \| "OFF_TRACK"`

**Where to use:** EVM health checks, cost/schedule variance analysis, forecast-at-completion, project financial controls.

**Example prompt:**
> "Compute EVM health (CPI/SPI) and forecast Estimate at Completion (EAC) using `budget_and_evm_controller`."

---

#### 3.3 `funding_and_milestone_billing_planner`
**Purpose:** CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls.

**Input schema** (`FundingMilestoneBillingPlannerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `totalBudget` | Yes | `number` (>=0) | Total program budget |
| `tranches[]` | Yes | `array[{ name, pct: number (0-100), gateCriteria[] }]` | Funding tranches |
| `milestones[]` | Yes | `array[{ name, date: datetime, deliverable }]` | Milestone schedule |
| `capexOpexSplit` | Yes | `tuple[number, number]` | CapEx/OpEx percentage split |

**Output** (`FundingMilestoneBillingPlannerOutputSchema`):
- `fundingPlan[]` — `{ tranche, amount: number >=0, gateCriteria[], status: "planned"\|"released"\|"withheld" }`
- `invoiceSchedule[]` — `{ milestone, amount: number >=0, dueDate: datetime, type: "CapEx"\|"OpEx" }`

**Where to use:** Funding tranche planning, milestone billing, CapEx/OpEx budgeting, spend controls.

**Example prompt:**
> "Lay out CapEx funding tranches tied to milestone gates with spend controls using `funding_and_milestone_billing_planner`."

---

#### 3.4 `cost_of_delay_and_roi_calculator`
**Purpose:** WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator.

**Input schema** (`CostOfDelayRoiCalculatorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `valuePerPeriod` | Yes | `number` | Value delivered per time period |
| `delayPeriods` | Yes | `number` (int, >=0) | Number of delay periods |
| `investment` | Yes | `number` (>=0) | Initial investment |
| `cashflows[]` | Yes | `array[{ period: int >=0, amount }]` | Cash flow series |
| `discountRate` | Yes | `number` | Discount rate for NPV |

**Output** (`CostOfDelayRoiCalculatorOutputSchema`):
- `wsjf` — `number` (Weighted Shortest Job First)
- `cd3` — `number` (Cost of Delay divided by Duration cubed)
- `npv` — `number` (Net Present Value)
- `paybackPeriod` — `number\|null`
- `roiPct` — `number`

**Where to use:** Initiative prioritization, ROI analysis, cost of delay, portfolio ranking.

**Example prompt:**
> "Rank a portfolio of initiatives by WSJF and cost of delay using `cost_of_delay_and_roi_calculator`."

---

### Module 4 — Product Strategy, Roadmaps & Master Project Planner (3 tools)

**Package:** `packages/skills-roadmaps-vsm` (`@cadence-os/mcp-skills-roadmaps-vsm`)

#### 4.1 `product_roadmap_builder`
**Purpose:** Outcome-based Now/Next/Later roadmaps aligned to strategic themes & OKRs.

**Input schema** (`ProductRoadmapBuilderInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `objectives[]` | Yes | `array[{ id: uuid, outcome, successMetric }]` | Strategic objectives |
| `initiatives[]` | Yes | `array[{ id, objectiveId?, effort, value }]` | Initiatives |
| `timeframe` | Yes | `"quarterly"\|"half"\|"year"` | Planning horizon |

**Output** (`ProductRoadmapBuilderOutputSchema`):
- `roadmap[]` — `{ horizon: "Now"\|"Next"\|"Later", items[]: { id, initiativeId, outcome, targetDate? }, metrics[] }`

**Where to use:** Product roadmap creation, OKR alignment, horizon planning.

**Example prompt:**
> "Build a Now/Next/Later roadmap for Q3 OKRs using `product_roadmap_builder`."

---

#### 4.2 `team_and_art_roadmap_planner`
**Purpose:** Multi-squad / SAFe ART Program Board swimlanes with cross-team dependencies and capacity bottleneck detection.

**Input schema** (`TeamArtRoadmapPlannerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `squads[]` | Yes | `array[{ id: uuid, name, capacity: number >=0 }]` | Squad roster |
| `dependencies[]` | Yes | `array[{ from: uuid, to: uuid, type }]` | Cross-squad dependencies |
| `piCadenceWeeks` | Yes | `number` (int, positive) | PI length in weeks |

**Output** (`TeamArtRoadmapPlannerOutputSchema`):
- `programBoard[]` — `{ squadId, piObjectives[], dependenciesOnOtherSquads[] }`
- `crossTeamDependencies[]` — `string[]`
- `syncCadence` — `string`

**Where to use:** SAFe PI planning, program board creation, dependency management, multi-squad coordination.

**Example prompt:**
> "Lay out an ART Program Board with dependency swimlanes for a PI using `team_and_art_roadmap_planner`."

---

#### 4.3 `master_project_planner`
**Purpose:** Deterministic CPM forward/backward pass (ES/EF/LS/LF, floats, critical path), cycle detection, baseline variance, and crashing/fast-tracking compression.

**Input schema** (`MasterProjectPlannerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `tasks[]` | Yes | `array[{ id, name, durationDays: int positive, dependencies[], resources[] }]` | Task network |
| `baseline` | No | `Record<string, number>` | Baseline duration by task |
| `resourceConstraints` | Yes | `Record<string, number>` | Resource limits |

**Output** (`MasterProjectPlannerOutputSchema`):
- `criticalPath` — `string[]`
- `totalFloat` — `Record<string, number>`
- `taskSchedule[]` — `{ taskId, es, ef, ls, lf, totalFloat, freeFloat, isCritical }`
- `resourceLeveledSchedule[]` — `{ task, start, end, resource }`
- `baselineVariance[]` — `{ task, baselineDays, actualDays, variance }`
- `compressionOptions[]` — `{ option, daysSaved, costIncrease }`

**Where to use:** CPM scheduling, critical path analysis, schedule compression, resource leveling.

**Example prompt:**
> "Run a CPM schedule showing the critical path and total float for each activity using `master_project_planner`."

---

### Module 5 — Value Stream Management & Lean Flow (3 tools)

**Package:** `packages/skills-roadmaps-vsm`

#### 5.1 `value_stream_mapper`
**Purpose:** Idea-to-production value stream map: total process/lead time, rolled %C&A, and flow efficiency PT/LT.

**Input schema** (`ValueStreamMapperInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `processSteps[]` | Yes | `array[{ id, name, processTimeHours, waitTimeHours, cAndAPercent: 0-100 }]` | Value stream steps |

**Output** (`ValueStreamMapperOutputSchema`):
- `totalLeadTimeHours` — `number` (>=0)
- `totalProcessTimeHours` — `number` (>=0)
- `pctCAndA` — `number` (0-100)
- `flowEfficiencyPct` — `number` (0-100)
- `valueAddedRatio` — `number` (0-100)
- `steps[]` — `{ id, leadTimeSharePct: 0-100 }`

**Where to use:** VSM mapping, lead time analysis, flow efficiency measurement, % complete & accurate.

**Example prompt:**
> "Map idea-to-production lead time and rolled % complete & accurate using `value_stream_mapper`."

---

#### 5.2 `bottleneck_and_waste_analyzer`
**Purpose:** Little's Law constraint analysis with queue/rework waste classification and recommended WIP limits.

**Input schema** (`BottleneckWasteAnalyzerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `queueLengths` | Yes | `Record<string, number >=0>` | Queue lengths by step |
| `cycleTimes` | Yes | `Record<string, number >=0>` | Cycle times by step |
| `wip` | Yes | `number` (>=0) | Current WIP |

**Output** (`BottleneckWasteAnalyzerOutputSchema`):
- `bottleneckStepId` — `string\|null`
- `wasteTypes[]` — `("WAITING"\|"REWORK"\|"OVERPRODUCTION"\|"HANDOFF")[]`
- `littleLawValidation` — `{ L, lambda, W, consistent: boolean }`
- `recommendedWipLimits` — `Record<string, int >=0>`

**Where to use:** Bottleneck identification, waste classification, WIP limit setting, Little's Law validation.

**Example prompt:**
> "Classify rework waste and set recommended WIP limits via Little's Law using `bottleneck_and_waste_analyzer`."

---

#### 5.3 `flow_efficiency_optimizer`
**Purpose:** Simulates queue reduction, rework elimination, and batch-size improvements to forecast lead-time savings.

**Input schema** (`FlowEfficiencyOptimizerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `currentVsm` | Yes | `ValueStreamMapperOutput` | Output from `value_stream_mapper` |
| `wipLimits` | No | `Record<string, number >=0>` | Proposed WIP limits |

**Output** (`FlowEfficiencyOptimizerOutputSchema`):
- `optimizedWipLimits` — `Record<string, number >=0>`
- `expectedFlowEfficiencyPct` — `number` (0-100)
- `experiments[]` — `{ hypothesis, change, successMetric }`

**Where to use:** Flow improvement experiments, batch size optimization, lead-time reduction forecasting.

**Example prompt:**
> "Forecast lead-time savings from halving the average batch size using `flow_efficiency_optimizer`."

---

### Module 6 — Backlog Engineering & Product Discovery (3 tools)

**Package:** `packages/skills-agile-delivery` (`@cadence-os/mcp-skills-agile-delivery`)

#### 6.1 `epic_and_story_decomposer`
**Purpose:** Breaks Initiatives/PRDs/SOW deliverables into Epics → Features → Vertical-Sliced User Stories → Subtasks (MoSCoW / XP).

**Input schema** (`EpicStoryDecomposerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `initiative` | Yes | `string` (min 1) | Initiative/PRD description |
| `methodology` | Yes | `Methodology` | Delivery methodology |
| `userPersonas[]` | Yes | `array[{ name, goal, pain }]` | User personas |
| `sizeCap` | No | `number` (int, positive) | Max story size cap |

**Output** (`EpicStoryDecomposerOutputSchema`):
- `epics[]` — `{ id: uuid, name, objective }`
- `features[]` — `{ id: uuid, epicId, name }`
- `stories[]` — `{ id: uuid, featureId, title, description, sizePoints: int positive, moscoW: "M"\|"S"\|"C"\|"W", persona }`
- `subtasks[]` — `{ id: uuid, storyId, name }`

**Where to use:** PRD decomposition, user story writing, MoSCoW prioritization, backlog creation.

**Example prompt:**
> "Decompose a PRD into vertical-sliced user stories with MoSCoW prioritization using `epic_and_story_decomposer`."

---

#### 6.2 `acceptance_criteria_and_bdd_writer`
**Purpose:** Generates strict Gherkin Given/When/Then scenarios, negative/edge cases, and NFRs for security, performance, and WCAG 2.2.

**Input schema** (`AcceptanceCriteriaBddWriterInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `story` | Yes | `{ id: uuid, title, description }` | User story |
| `nfrs[]` | Yes | `array[{ type: "performance"\|"security"\|"accessibility"\|"scalability", requirement }]` | Non-functional requirements |

**Output** (`AcceptanceCriteriaBddWriterOutputSchema`):
- `gherkin[]` — `{ scenario, given, when, then }`
- `nfrTestabilityScore` — `number` (0-100)
- `automatable` — `boolean`

**Where to use:** BDD scenario writing, acceptance criteria, test automation planning, NFR documentation.

**Example prompt:**
> "Write Gherkin scenarios plus negative and edge cases for a checkout user story using `acceptance_criteria_and_bdd_writer`."

---

#### 6.3 `backlog_hygiene_and_readiness_auditor`
**Purpose:** Enforces Definition of Ready, flags stale items, missing estimates, orphan tasks, and duplicates.

**Input schema** (`BacklogHygieneReadinessAuditorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `backlogItems[]` | Yes | `array[{ id: uuid, title, description, size: int positive, ac: boolean, priority: int positive, estimate: number >=0, owner }]` | Backlog items |
| `dorChecklist[]` | Yes | `string[]` | Definition of Ready checklist |

**Output** (`BacklogHygieneReadinessAuditorOutputSchema`):
- `dorResults[]` — `{ itemId: uuid, ready: boolean, missing[] }`
- `readinessPct` — `number` (0-100)
- `recommendations[]` — `string[]`

**Where to use:** Backlog grooming, DoR enforcement, stale item detection, orphan task cleanup.

**Example prompt:**
> "Audit the backlog for DoR compliance and surface stale or orphaned items using `backlog_hygiene_and_readiness_auditor`."

---

### Module 7 — Sprint / PI Planning & Estimation (4 tools)

**Package:** `packages/skills-agile-delivery`

#### 7.1 `team_capacity_and_roster_calculator`
**Purpose:** Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor, BAU tax, and onboarding ramp-up.

**Input schema** (`TeamCapacityRosterCalculatorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `teamMembers[]` | Yes | `array[{ id: uuid, name, role, focusFactorPct: 0-100 }]` | Team roster |
| `pto[]` | Yes | `array[{ memberId: uuid, days: int >=0 }]` | Planned time off |
| `holidays[]` | Yes | `datetime[]` | Bank holidays |
| `baUTaxPct` | Yes | `number` (0-100) | Business-as-usual tax % |
| `rampUpPct` | Yes | `number` (0-100) | Onboarding ramp-up % |
| `sprintLengthDays` | Yes | `number` (int, positive) | Sprint/PI length in days |

**Output** (`TeamCapacityRosterCalculatorOutputSchema`):
- `grossCapacityHours` — `number` (>=0)
- `effectiveCapacityHours` — `number` (>=0)
- `roster[]` — `{ memberId, availableDays, capacityHours }`

**Where to use:** Sprint capacity planning, PI capacity, roster planning, availability forecasting.

**Example prompt:**
> "Compute net PI capacity for an 8-person squad with PTO and BAU tax using `team_capacity_and_roster_calculator`."

---

#### 7.2 `velocity_and_predictability_analyzer`
**Purpose:** Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion reliability %, and forecast range.

**Input schema** (`VelocityPredictabilityAnalyzerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `historicalVelocities[]` | Yes | `array[number >=0]` | Historical sprint velocities |

**Output** (`VelocityPredictabilityAnalyzerOutputSchema`):
- `averageVelocity` — `number` (>=0)
- `stdDev` — `number` (>=0)
- `predictabilityPct` — `number` (0-100)
- `forecastRange` — `tuple[number >=0, number >=0]`

**Where to use:** Velocity tracking, predictability measurement, sprint forecasting.

**Example prompt:**
> "Analyze rolling velocity and produce a forecast range for the next sprint using `velocity_and_predictability_analyzer`."

---

#### 7.3 `story_point_and_complexity_calibrator`
**Purpose:** Anchors candidate stories against historical reference baselines to flag estimation drift.

**Input schema** (`StoryPointComplexityCalibratorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `stories[]` | Yes | `array[{ id: uuid, title, description }]` | Candidate stories |
| `referenceStoryId` | Yes | `string` (uuid) | Reference story ID |
| `referencePoints` | Yes | `number` (int, positive) | Reference story points |

**Output** (`StoryPointComplexityCalibratorOutputSchema`):
- `calibrated[]` — `{ id: uuid, points: "1"\|"2"\|"3"\|"5"\|"8"\|"13"\|"21", rationale }`
- `outliers[]` — `string[]`

**Where to use:** Story point calibration, estimation consistency, planning poker anchoring.

**Example prompt:**
> "Calibrate a candidate story's points against historical reference baselines using `story_point_and_complexity_calibrator`."

---

#### 7.4 `sprint_and_pi_plan_synthesizer`
**Purpose:** Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to milestone plans and net capacity.

**Input schema** (`SprintPiPlanSynthesizerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `backlog[]` | Yes | `array[{ id: uuid, sizePoints: int positive, priority: int positive, ready: boolean }]` | Backlog items |
| `capacityHours` | Yes | `number` (>=0) | Net capacity hours |
| `sprintGoal` | No | `string` | Draft sprint goal |
| `piObjectives[]` | No | `string[]` | PI objectives |

**Output** (`SprintPiPlanSynthesizerOutputSchema`):
- `sprintGoal` — `string`
- `committedStories[]` — `{ id: uuid, sizePoints: int positive }`
- `committedPoints` — `number` (>=0)
- `capacityUtilizationPct` — `number` (0-100)
- `carryOver[]` — `string[]`
- `piObjectivesMapping` — `Record<string, string[]>`

**Where to use:** Sprint planning, PI objective setting, capacity-based commitment, carry-over management.

**Example prompt:**
> "Draft PI Objectives for the upcoming PI aligned to milestone plans using `sprint_and_pi_plan_synthesizer`."

---

### Module 8 — Agile Execution & Daily Flow Operations (4 tools)

**Package:** `packages/skills-agile-delivery`

#### 8.1 `daily_standup_and_async_check_in_synthesizer`
**Purpose:** Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into blocker-first standup updates.

**Input schema** (`DailyStandupAndAsyncCheckInSynthesizerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `prs[]` | Yes | `array[{ id: uuid, number: int positive, title, author: uuid, status: "open\|merged\|draft", linkedWorkItemId?, ciStatus: "passing\|failing\|pending" }]` | Pull requests |
| `ciRuns[]` | Yes | `array[{ id: uuid, pipeline, status: "passing\|failing\|running", durationMinutes }]` | CI/CD runs |
| `ticketTransitions[]` | Yes | `array[{ ticketId: uuid, fromStatus, toStatus, transitionedAt, transitionedBy }]` | Ticket state changes |
| `teamMembers[]` | Yes | `array[{ id: uuid, name, role, focusFactorPct }]` | Team roster |

**Output** (`DailyStandupAndAsyncCheckInSynthesizerOutputSchema`):
- `standupUpdates[]` — `{ memberId, memberName, yesterday, today, blockers[] }`
- `blockers[]` — `{ id: uuid, description, ownerId, severity: "low\|medium\|high", acknowledged }`
- `ciFailures[]` — `{ pipeline, durationMinutes, relatedWorkItemId? }`
- `prStatus[]` — `{ prNumber, title, author, status, ciStatus, linkedWorkItemId? }`

**Where to use:** Daily standup synthesis, blocker identification, CI failure correlation, PR status aggregation.

**Example prompt:**
> "Synthesize a blocker-first standup update from open PRs and ticket transitions using `daily_standup_and_async_check_in_synthesizer`."

---

#### 8.2 `aging_wip_and_blocker_detector`
**Purpose:** Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers.

**Input schema** (`AgingWipAndBlockerDetectorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `workItems[]` | Yes | `array[{ id: uuid, title, status, cycleTimeHours, enteredStatusAt, assigneeId? }]` | Work items |
| `cycleTimeSlaHours` | Yes | `number` (positive) | SLA threshold in hours |
| `blockers[]` | Yes | `array[{ id, workItemId, description, acknowledged, acknowledgedAt? }]` | Blocker records |

**Output** (`AgingWipAndBlockerDetectorOutputSchema`):
- `agingItems[]` — `{ itemId, title, cycleTimeHours, slaHours, overByHours, assigneeId? }`
- `unacknowledgedBlockers[]` — `{ blockerId, workItemId, description, ageHours }`
- `escalations[]` — `string[]`

**Where to use:** Aging WIP identification, blocker escalation, SLA breach detection, flow governance.

**Example prompt:**
> "Flag WIP items past their cycle-time SLA and unacknowledged blockers using `aging_wip_and_blocker_detector`."

---

#### 8.3 `scope_creep_and_churn_guard`
**Purpose:** Tracks mid-sprint scope additions, removals, and point re-estimates against sprint commitment baselines.

**Input schema** (`ScopeCreepAndChurnGuardInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `initialCommitmentPoints` | Yes | `number` (int, >=0) | Sprint commitment baseline |
| `additions[]` | Yes | `array[{ id, title, sizePoints, addedAt }]` | Mid-sprint additions |
| `removals[]` | Yes | `array[{ id, title, sizePoints, removedAt }]` | Mid-sprint removals |
| `reEstimates[]` | Yes | `array[{ id, title, oldPoints, newPoints, reEstimatedAt }]` | Point re-estimates |

**Output** (`ScopeCreepAndChurnGuardOutputSchema`):
- `scopeCreepPct` — `number` (0-100)
- `churnPct` — `number` (0-100)
- `netPointChange` — `number` (int)
- `withinBaseline` — `boolean`
- `additionsPoints` — `number` (int, >=0)
- `removalsPoints` — `number` (int, >=0)
- `reEstimateDelta` — `number` (int)

**Where to use:** Scope creep detection, sprint churn monitoring, commitment protection.

**Example prompt:**
> "Detect mid-sprint scope creep and point churn versus the sprint commitment baseline using `scope_creep_and_churn_guard`."

---

#### 8.4 `pr_to_workitem_traceability_auditor`
**Purpose:** Verifies commits/PRs link to valid work items and approved Epic/SOW scope.

**Input schema** (`PrToWorkitemTraceabilityAuditorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `prs[]` | Yes | `array[{ id: uuid, number: int positive, title, author: uuid, linkedWorkItemId?, linkedEpicId?, linkedSowId? }]` | PRs |
| `workItems[]` | Yes | `array[{ id: uuid, title, status }]` | Work items |
| `epics[]` | Yes | `array[{ id: uuid, name, approved: boolean }]` | Epics |
| `sows[]` | Yes | `array[{ id: uuid, title, approved: boolean }]` | SOWs |

**Output** (`PrToWorkitemTraceabilityAuditorOutputSchema`):
- `traceabilityResults[]` — `{ prNumber, linkedWorkItem, linkedEpic, linkedSow, traceable }`
- `unlinkedPRs[]` — `{ prNumber, title }`
- `untrackedWorkItems[]` — `{ itemId, title }`
- `traceabilityPct` — `number` (0-100)

**Where to use:** PR traceability audits, commit-to-work-item linking, scope compliance verification.

**Example prompt:**
> "Audit that every merged PR in the sprint traces to an approved work item using `pr_to_workitem_traceability_auditor`."

---

### Module 9 — Quality, Security, Compliance & Release Readiness (3 tools)

**Package:** `packages/skills-agile-delivery`

#### 9.1 `dod_and_gate_compliance_verifier`
**Purpose:** Verifies Definition of Done: automated tests, peer review approvals, SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation.

**Input schema** (`DodAndGateComplianceVerifierInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `workItem` | Yes | `{ id: uuid, title, type }` | Work item to verify |
| `automatedTestsPassed` | Yes | `boolean` | Test suite result |
| `testCoveragePct` | Yes | `number` (0-100) | Code coverage % |
| `peerReviewApproved` | Yes | `boolean` | Peer review status |
| `sastScanPassed` | Yes | `boolean` | SAST scan result |
| `dastScanPassed` | Yes | `boolean` | DAST scan result |
| `complianceEvidence[]` | Yes | `array[{ framework, evidenceId, valid }]` | Compliance evidence items |
| `documentationComplete` | Yes | `boolean` | Documentation status |

**Output** (`DodAndGateComplianceVerifierOutputSchema`):
- `dodPassed` — `boolean`
- `gateResults[]` — `{ gate, passed: boolean, evidence }`
- `missingEvidence[]` — `string[]`
- `complianceScore` — `number` (0-100)

**Where to use:** DoD gate checks, release readiness verification, compliance evidence validation.

**Example prompt:**
> "Verify the DoD gate (tests, reviews, SAST/DAST, evidence) before a release using `dod_and_gate_compliance_verifier`."

---

#### 9.2 `release_notes_and_changelog_generator`
**Purpose:** Synthesizes merged PRs and completed tickets into technical changelogs, ops notes, and customer/citizen-facing release notes.

**Input schema** (`ReleaseNotesAndChangelogGeneratorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `mergedPRs[]` | Yes | `array[{ id, number: int positive, title, author, mergedAt, labels[] }]` | Merged PRs |
| `completedTickets[]` | Yes | `array[{ id, title, type: "feature"\|"bug"\|"chore", sizePoints }]` | Completed tickets |
| `version` | Yes | `string` (min 1) | Release version |
| `releaseDate` | Yes | `datetime` | Release date |

**Output** (`ReleaseNotesAndChangelogGeneratorOutputSchema`):
- `changelog` — `string` (technical changelog)
- `opsNotes` — `string` (operations notes)
- `customerReleaseNotes` — `string` (customer-facing notes)
- `breakingChanges[]` — `string[]`
- `featureCount` — `number` (int, >=0)
- `bugFixCount` — `number` (int, >=0)

**Where to use:** Release notes generation, changelog creation, customer communications, ops handoff.

**Example prompt:**
> "Generate citizen-facing release notes from the last two weeks of merged PRs using `release_notes_and_changelog_generator`."

---

#### 9.3 `deployment_risk_and_readiness_scorer`
**Purpose:** Scores release risk by diff size, critical module churn, test coverage delta, and rollback readiness.

**Input schema** (`DeploymentRiskAndReadinessScorerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `diffSizeLines` | Yes | `number` (int, >=0) | Lines changed |
| `criticalModuleCount` | Yes | `number` (int, >=0) | Critical modules touched |
| `testCoverageDeltaPct` | Yes | `number` (-100 to 100) | Coverage change |
| `rollbackPlanExists` | Yes | `boolean` | Rollback plan status |
| `featureFlagsCount` | Yes | `number` (int, >=0) | Feature flag count |

**Output** (`DeploymentRiskAndReadinessScorerOutputSchema`):
- `riskScore` — `number` (0-100)
- `riskLevel` — `"LOW"\|"MEDIUM"\|"HIGH"\|"CRITICAL"`
- `riskFactors[]` — `string[]`
- `readinessChecklist[]` — `{ item, passed: boolean }`

**Where to use:** Release risk scoring, go/no-go decisions, deployment readiness, rollback planning.

**Example prompt:**
> "Score release risk ahead of a production deploy and recommend go/no-go using `deployment_risk_and_readiness_scorer`."

---

### Module 10 — ITIL 4 & ServiceOps Bridge (2 tools)

**Package:** `packages/skills-agile-delivery`

#### 10.1 `change_enablement_and_cab_assessor`
**Purpose:** Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness, blast radius, and backout plans.

**Input schema** (`ChangeEnablementAndCabAssessorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `changeType` | Yes | `"standard"\|"normal"\|"emergency"` | ITIL change category |
| `affectedServices[]` | Yes | `string[]` (min 1) | Services impacted |
| `blastRadius` | Yes | `"localized"\|"regional"\|"global"` | Blast radius |
| `backoutPlanExists` | Yes | `boolean` | Backout plan status |
| `cabApproval[]` | Yes | `array[{ approverId: uuid, name, role, approved }]` | CAB approvers |
| `changeWindow` | Yes | `string` (min 1) | Scheduled change window |

**Output** (`ChangeEnablementAndCabAssessorOutputSchema`):
- `changeCategory` — `string`
- `cabReady` — `boolean`
- `blastRadiusAssessment` — `string`
- `backoutPlanValid` — `boolean`
- `recommendedApprovers[]` — `string[]`
- `riskLevel` — `"LOW"\|"MEDIUM"\|"HIGH"`

**Where to use:** ITIL change management, CAB readiness assessment, change classification, backout planning.

**Example prompt:**
> "Classify a proposed change as Standard / Normal / Emergency for CAB review using `change_enablement_and_cab_assessor`."

---

#### 10.2 `incident_and_problem_flow_correlator`
**Purpose:** Correlates production incidents/problems back to backlog technical debt items, root-cause trends, and DORA MTTR/CFR impact.

**Input schema** (`IncidentAndProblemFlowCorrelatorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `incidents[]` | Yes | `array[{ id: uuid, title, severity: "P1"\|"P2"\|"P3"\|"P4", resolvedAt, createdAt }]` | Incidents |
| `problems[]` | Yes | `array[{ id: uuid, title, rootCause, status }]` | Problems |
| `techDebtItems[]` | Yes | `array[{ id, title, severity, linkedProblemId? }]` | Technical debt items |
| `mttrMinutes` | Yes | `number` (>=0) | Mean time to resolve |
| `cfrPct` | Yes | `number` (0-100) | Change failure rate % |

**Output** (`IncidentAndProblemFlowCorrelatorOutputSchema`):
- `correlations[]` — `{ incidentId, linkedProblemId?, linkedTechDebtId?, correlationType }`
- `rootCauseTrends[]` — `string[]`
- `doraImpact` — `{ mttrMinutes, cfrPct }`
- `recommendedActions[]` — `string[]`

**Where to use:** Incident-to-tech-debt correlation, problem management, root cause analysis, DORA impact tracking.

**Example prompt:**
> "Correlate a P1 incident to related tech-debt items and MTTR impact using `incident_and_problem_flow_correlator`."

---

### Module 11 — Metrics, Monte Carlo Forecasting & DORA (3 tools)

**Package:** `packages/skills-metrics-reporting` (`@cadence-os/mcp-skills-metrics-reporting`)

#### 11.1 `flow_metrics_engine`
**Purpose:** Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP count, Flow Efficiency, and Aging WIP.

**Input schema** (`FlowMetricsEngineInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `workItems[]` | Yes | `array[{ id, title, status, createdAt, startedAt?, completedAt?, enteredStatusAt, cycleTimeHours?, leadTimeHours? }]` | Work items |
| `timeWindowStart` | Yes | `datetime` | Window start |
| `timeWindowEnd` | Yes | `datetime` | Window end |
| `workflowStates[]` | No | `string[]` | Workflow state names |
| `wipLimit` | No | `number` (int, >=0) | WIP limit |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |

**Output** (`FlowMetricsEngineOutputSchema`):
- `cycleTime` — `{ p50, p85, p95, mean }`
- `leadTime` — `{ p50, p85, p95, mean }`
- `throughput` — `number` (int, >=0)
- `wipCount` — `number` (int, >=0)
- `flowEfficiencyPct` — `number` (0-100)
- `agingWip[]` — `{ itemId, title, cycleTimeHours, overByHours }`
- `terminology` — `Record<string, string>`

**Where to use:** Cycle time analysis, flow efficiency, WIP monitoring, aging work identification.

**Example prompt:**
> "Compute cycle-time percentiles and aging WIP for the current board using `flow_metrics_engine`."

---

#### 11.2 `monte_carlo_delivery_forecaster`
**Purpose:** Runs seeded 10,000-trial throughput simulations for completion-date and throughput forecasting with cold-start fallback.

**Input schema** (`MonteCarloDeliveryForecasterInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `historicalThroughput[]` | Yes | `array[number >=0]` | Historical throughput data |
| `mode` | Yes | `"forecast-completion-date"\|"forecast-throughput"` | Forecast mode |
| `itemsRemaining` | No | `number` (int, >=0) | Items left to deliver |
| `targetDate` | No | `datetime` | Target completion date |
| `trials` | No | `number` (int, positive, default 10000) | Simulation trials |
| `seed` | No | `number` (int, >=0) | Random seed |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |

**Output** (`MonteCarloDeliveryForecasterOutputSchema`):
- `trials` — `number` (int, positive)
- `seed?` — `number` (int, >=0)
- `p50/p70/p85/p95` — `{ completionDate?, itemCount? }`
- `coldStart` — `boolean`
- `fallbackUsed` — `boolean`
- `forecastSummary` — `string`
- `confidenceInterval` — `tuple[datetime?, datetime?]`
- `terminology` — `Record<string, string>`

**Where to use:** Delivery date forecasting, throughput simulation, probabilistic planning, commitment setting.

**Example prompt:**
> "Run a seeded 10,000-trial completion-date forecast for the current backlog using `monte_carlo_delivery_forecaster`."

---

#### 11.3 `dora_and_devops_metrics_aggregator`
**Purpose:** Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR and DORA Elite/High/Medium/Low tier.

**Input schema** (`DoraAndDevopsMetricsAggregatorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `deployments[]` | Yes | `array[{ id, environment, deployedAt, success, changeFailure? }]` | Deployment records |
| `leadTimes[]` | Yes | `array[{ id, minutes }]` | Lead time samples |
| `mttrMinutes` | Yes | `number` (>=0) | Mean time to recover |
| `deploymentFrequencyPerWeek` | Yes | `number` (>=0) | Deployments per week |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |

**Output** (`DoraAndDevopsMetricsAggregatorOutputSchema`):
- `deploymentFrequencyPerWeek` — `number` (>=0)
- `leadTimeForChanges` — `{ p50, p85, p95, mean }`
- `changeFailureRatePct` — `number` (0-100)
- `mttrMinutes` — `number` (>=0)
- `doraTier` — `"ELITE"\|"HIGH"\|"MEDIUM"\|"LOW"`
- `recommendations[]` — `string[]`
- `terminology` — `Record<string, string>`

**Where to use:** DORA metrics calculation, DevOps performance assessment, tier classification, improvement recommendations.

**Example prompt:**
> "Compute the team's DORA tier and Change Failure Rate using `dora_and_devops_metrics_aggregator`."

---

### Module 12 — Executive Delivery Reporting & Portfolio Governance (2 tools)

**Package:** `packages/skills-metrics-reporting`

#### 12.1 `executive_steering_report_generator`
**Purpose:** Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status, PRINCE2 Highlight Report, milestone burnup, EVM health, Top RAIDs and Decisions Needed.

**Input schema** (`ExecutiveSteeringReportGeneratorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `reportType` | Yes | `"weekly"\|"monthly"\|"board"\|"client"` | Report type |
| `periodStart` | Yes | `datetime` | Period start |
| `periodEnd` | Yes | `datetime` | Period end |
| `squadName` | Yes | `string` (min 1) | Squad/program name |
| `milestones[]` | Yes | `array[{ id, name, targetDate, completed, actualDate? }]` | Milestones |
| `raids[]` | Yes | `array[{ id, type: "risk\|assumption\|issue\|dependency", title, impact: 1-5, probability: 1-5, status }]` | RAID items |
| `budget` | Yes | `{ total, spent, bac, ev, pv, ac }` | Budget/EVM data |
| `decisionsNeeded[]` | Yes | `array[{ id, title, description, dueDate }]` | Decisions required |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`ExecutiveSteeringReportGeneratorOutputSchema`):
- `reportId` — `string` (uuid)
- `reportType` — `"weekly"\|"monthly"\|"board"\|"client"`
- `period` — `{ start, end }`
- `ragStatus` — `"RED"\|"AMBER"\|"GREEN"`
- `ragRationale` — `string`
- `highlightReport` — `{ projectStatus, milestoneSummary, topRisks[], decisionsRequired[] }`
- `milestoneBurnup[]` — `{ milestone, plannedPct, actualPct }`
- `evmHealth` — `{ cpi?, spi?, status }`
- `topRaids[]` — `string[]`
- `decisionsNeeded[]` — `string[]`
- `nextSteps[]` — `string[]`
- `terminology` — `Record<string, string>`

**Where to use:** Board reporting, executive dashboards, PRINCE2 highlight reports, stakeholder updates.

**Example prompt:**
> "Compile a board steering report with RAG status and top RAIDs using `executive_steering_report_generator`."

---

#### 12.2 `qbr_and_portfolio_rollup_synthesizer`
**Purpose:** Aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn into QBR / Portfolio rollups.

**Input schema** (`QbrAndPortfolioRollupSynthesizerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `quarter` | Yes | `string` (min 1) | Quarter label |
| `squads[]` | Yes | `array[{ id: uuid, name, kpis: Record<string, number> }]` | Squad KPIs |
| `okrs[]` | Yes | `array[{ id, objective, keyResults[]: { id, target, current, confidence: 0-100 } }]` | OKRs |
| `dependencies[]` | Yes | `array[{ id, from, to, type, risk: "LOW"\|"MEDIUM"\|"HIGH" }]` | Cross-team dependencies |
| `budgetBurn[]` | Yes | `array[{ project, planned: number >=0, actual: number >=0 }]` | Budget burn |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`QbrAndPortfolioRollupSynthesizerOutputSchema`):
- `rollupId` — `string` (uuid)
- `quarter` — `string`
- `portfolioKpis` — `Record<string, number>`
- `okrProgress[]` — `{ objective, progressPct, status }`
- `dependencyRisks[]` — `string[]`
- `budgetBurn[]` — `{ project, variancePct, status }`
- `squadRollups[]` — `{ squadId, squadName, kpiSummary }`
- `executiveSummary` — `string`
- `recommendations[]` — `string[]`
- `terminology` — `Record<string, string>`

**Where to use:** QBR preparation, portfolio rollup, OKR tracking, budget variance analysis.

**Example prompt:**
> "Synthesize a quarterly business review portfolio rollup across squads using `qbr_and_portfolio_rollup_synthesizer`."

---

### Module 13 — Retrospectives & Continuous Improvement (2 tools)

**Package:** `packages/skills-metrics-reporting`

#### 13.1 `retro_evidence_and_sentiment_gatherer`
**Purpose:** Synthesizes objective sprint evidence into structured prompts for 4Ls, Sailboat, Starfish and Mad/Sad/Glad retrospectives.

**Input schema** (`RetroEvidenceAndSentimentGathererInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `sprintId` | Yes | `string` (min 1) | Sprint identifier |
| `sprintGoal` | Yes | `string` (min 1) | Sprint goal |
| `carryoverRatePct` | Yes | `number` (0-100) | Carry-over rate % |
| `prReviewLatencyHours` | Yes | `number` (>=0) | PR review latency |
| `incidentCount` | Yes | `number` (int, >=0) | Incident count |
| `scopeChurnPct` | Yes | `number` (0-100) | Scope churn % |
| `teamSentiment[]` | Yes | `array[{ memberId: uuid, sentiment: "positive\|neutral\|negative", note? }]` | Team sentiment |
| `format` | Yes | `"4Ls"\|"sailboat"\|"starfish"\|"mad-sad-glad"` | Retro format |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`RetroEvidenceAndSentimentGathererOutputSchema`):
- `evidenceId` — `string` (uuid)
- `sprintId` — `string`
- `format` — `"4Ls"\|"sailboat"\|"starfish"\|"mad-sad-glad"`
- `evidenceSummary` — `{ carryoverRatePct, prReviewLatencyHours, incidentCount, scopeChurnPct }`
- `structuredPrompt` — `string`
- `categories[]` — `{ category, items[] }`
- `suggestedActions[]` — `string[]`
- `sentimentSummary` — `{ positive, neutral, negative }`
- `terminology` — `Record<string, string>`

**Where to use:** Retrospective preparation, sprint evidence gathering, sentiment analysis, retro facilitation.

**Example prompt:**
> "Gather objective sprint evidence to seed a 4Ls retrospective using `retro_evidence_and_sentiment_gatherer`."

---

#### 13.2 `retro_action_accountability_tracker`
**Purpose:** Tracks retrospective improvement commitments across sprints and measures subsequent flow/DORA improvement.

**Input schema** (`RetroActionAccountabilityTrackerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `retroId` | Yes | `string` (min 1) | Retrospective ID |
| `actions[]` | Yes | `array[{ id: uuid, title, owner, status: "open\|in-progress\|completed", dueDate, completedAt?, linkedMetric?, baselineValue?, currentValue? }]` | Action items |
| `previousFlowMetrics` | Yes | `{ flowEfficiencyPct, cycleTimeP95Hours, throughput }` | Prior metrics |
| `currentFlowMetrics` | Yes | `{ flowEfficiencyPct, cycleTimeP95Hours, throughput }` | Current metrics |
| `previousDora` | Yes | `{ deploymentFrequencyPerWeek, leadTimeForChangesHours, changeFailureRatePct, mttrMinutes }` | Prior DORA |
| `currentDora` | Yes | `{ deploymentFrequencyPerWeek, leadTimeForChangesHours, changeFailureRatePct, mttrMinutes }` | Current DORA |
| `sector` | No | `Sector` | Sector for terminology |
| `methodologies[]` | No | `Methodology[]` | Methodologies |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`RetroActionAccountabilityTrackerOutputSchema`):
- `trackerId` — `string` (uuid)
- `retroId` — `string`
- `actionStatus[]` — `{ id, status, completed, improvedMetric?, improvementPct? }`
- `overallImprovement` — `{ flowEfficiencyDeltaPct, doraTierChange, mttrDeltaMinutes }`
- `atRiskActions[]` — `string[]`
- `recommendations[]` — `string[]`
- `terminology` — `Record<string, string>`

**Where to use:** Retro action tracking, improvement measurement, DORA impact tracking, action accountability.

**Example prompt:**
> "Track retro action items and measure resulting DORA improvement across sprints using `retro_action_accountability_tracker`."

---

### Module 14 — Document Exporters & Diagrams (2 tools)

**Package:** `packages/exporters` (`@cadence-os/mcp-exporters`)

#### 14.1 `diagram_and_whiteboard_generator`
**Purpose:** Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.

**Input schema** (`DiagramAndWhiteboardGeneratorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `diagramType` | Yes | `"roadmap"\|"vsm"\|"wbs"\|"safe-pi"\|"workflow"` | Diagram type |
| `sourceData` | Yes | `Record<string, unknown>` | Source data (nodes, edges) |
| `format` | Yes | `"miro"\|"mural"\|"lucidchart"\|"drawio"\|"vsdx"\|"mermaid"\|"plantuml"` | Output format |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`DiagramAndWhiteboardGeneratorOutputSchema`):
- `artifactType` — `string`
- `content` — `string` (diagram content: XML, JSON, CSV, Mermaid, PlantUML)
- `bytes?` — `Uint8Array`
- `fileName` — `string` (e.g. `vsm.drawio`, `roadmap.mermaid`)
- `validation` — `{ valid: boolean, errors: string[] }`

**Supported formats:**
| Format | File extension | Content type | Notes |
|---|---|---|---|
| `mermaid` | `.mmd` | Mermaid.js `graph TD` | Validated for balanced brackets |
| `plantuml` | `.iuml` | PlantUML `@startuml...@enduml` | Validated for start/end markers |
| `drawio` | `.drawio` | Draw.io MXGraph XML | Valid mxfile root + diagram |
| `vsdx` | `.vsdx` | Visio XML skeleton | VisioDocument root + Pages (no OPC ZIP) |
| `miro` | `.miro.json` | Miro board JSON | Board + widgets + connections |
| `mural` | `.mural.json` | Mural board JSON | Title + nodes + edges |
| `lucidchart` | `.lucidchart.csv` | Lucidchart CSV import | id,label,x,y,status,from,to |

**Where to use:** Architecture diagrams, value stream maps, WBS trees, PI program boards, workflow visualization, whiteboard exports.

**Example prompt:**
> "Generate a Draw.io value-stream map from the current backlog flow using `diagram_and_whiteboard_generator` with format `drawio`."

---

#### 14.2 `document_exporter`
**Purpose:** Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.

**Input schema** (`DocumentExporterInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `format` | Yes | `"docx"\|"xlsx"\|"pdf"\|"markdown"\|"json"\|"csv"` | Export format |
| `content` | Yes | `Record<string, unknown>` | Format-specific content |
| `fileName` | No | `string` | Output file name |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (dry run): `{ dryRun: true, confirmationToken, idempotencyKey, preview: { wouldExport, format, fileName } }`  
**Output** (confirmed): `{ dryRun: false, confirmationToken, idempotencyKey, filePath, size, format }`

**Format-specific content schemas:**
- **docx** — `{ title?, sections: [{ heading?, body? }] }` → `.docx` via `docx` library (ZIP with `word/document.xml`)
- **xlsx** — `{ title?, sheets: [{ name, rows: any[][] }] }` → `.xlsx` via `exceljs` (ZIP with `workbook.xml` + sheet XML, live formulas)
- **pdf** — `{ title?, lines: string[] }` → `.pdf` via `pdf-lib` (`%PDF-` header + `%%EOF` trailer)
- **markdown** — plain markdown text → `.md`
- **json** — JSON object → `.json`
- **csv** — CSV text → `.csv`

**Where to use:** SOW/charter export (.docx), EVM/bid packs (.xlsx), status reports (.pdf), data interchange (.json/.csv/.md).

**Example prompt:**
> "Export the EVM pack to `.xlsx` after confirming with `dryRun: false` using `document_exporter`."

---

### Module 15 — Knowledge Base & RAG (3 tools)

**Package:** `packages/rag` (`@cadence-os/mcp-rag`)

#### 15.1 `knowledge_base_ingestor`
**Purpose:** Ingests delivery knowledge documents into the RAG index with citation preservation.

**Input schema** (`KnowledgeBaseIngestorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `documents[]` | Yes | `array[{ id, title, content: string (min 1), metadata?: { sector?, client?, projectId?, artifactType?, confidentiality? } }]` | Documents to ingest |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |

**Output** (`KnowledgeBaseIngestorOutputSchema`):
- `indexedCount` — `number` (int, >=0)
- `docIds[]` — `string[]`
- `chunksIndexed` — `number` (int, >=0)
- `citationsMap` — `Record<string, { section, page }[]>`

**Where to use:** Document ingestion, knowledge base building, citation-enabled retrieval.

**Example prompt:**
> "Ingest a past SOW and its compliance review so later queries can cite it by source using `knowledge_base_ingestor`."

---

#### 15.2 `precedent_and_clause_retriever`
**Purpose:** Retrieves precedents and clauses via hybrid BM25+vector search with citations.

**Input schema** (`PrecedentAndClauseRetrieverInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `query` | Yes | `string` (min 1) | Search query |
| `sector` | No | `Sector` | Sector filter |
| `artifactType` | No | `string` | Artifact type filter |
| `confidentiality` | No | `string` | Confidentiality filter |
| `topK` | No | `number` (int, positive, default 5) | Max results |

**Output** (`PrecedentAndClauseRetrieverOutputSchema`):
- `precedents[]` — `{ docId, section, page, snippet, confidence, citation }`
- `clauses[]` — `{ clauseId, text, sourceDoc, reuseCount }`

**Where to use:** Clause retrieval, precedent search, contract template discovery, legal research.

**Example prompt:**
> "Find the 'termination for convenience' clause across previous SOWs with source citations using `precedent_and_clause_retriever`."

---

#### 15.3 `project_memory_manager`
**Purpose:** Stores cross-sprint project memory decisions with recency-weighted retrieval.

**Input schema** (`ProjectMemoryManagerInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `decision` | Yes | `{ title: string (min 1), rationale: string (min 1), stakeholders: string[], sprint?, projectId }` | Decision record |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |

**Output** (`ProjectMemoryManagerOutputSchema`):
- `memoryId` — `string`
- `stored` — `boolean`
- `retrievableQuery` — `string`
- `crossSprintLinks[]` — `string[]`

**Where to use:** Architecture decision recording, cross-sprint memory, institutional knowledge retention.

**Example prompt:**
> "Record a key architecture decision and retrieve it again next sprint with recency weighting using `project_memory_manager`."

---

### Module 16 — Agent Evaluation, Guardrails & Self-Audit (2 tools)

**Package:** `packages/skills-evals` (`@cadence-os/mcp-skills-evals`)

#### 16.1 `artifact_quality_and_compliance_evaluator`
**Purpose:** Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists.

**Input schema** (`ArtifactQualityAndComplianceEvaluatorInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `artifactId` | Yes | `string` (uuid) | Artifact ID |
| `artifactType` | Yes | `"sow"\|"user_story"\|"charter"\|"steering_report"\|"other"` | Artifact type |
| `content` | Yes | `string` (min 1) | Artifact content |
| `sector` | No | `Sector` | Sector for rubric |
| `methodologies[]` | No | `Methodology[]` | Methodologies |
| `complianceFrameworks[]` | No | `ComplianceFramework[]` | Frameworks to check |
| `rubricId` | No | `string` | Custom rubric ID |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`ArtifactQualityAndComplianceEvaluatorOutputSchema`):
- `evaluationId` — `string` (uuid)
- `artifactId` — `string` (uuid)
- `artifactType` — `"sow"\|"user_story"\|"charter"\|"steering_report"\|"other"`
- `overallScore` — `number` (int, 0-100)
- `grade` — `"A"\|"B"\|"C"\|"D"\|"F"`
- `passed` — `boolean`
- `completenessChecklist[]` — `{ id, checked: boolean, detail }`
- `complianceResults[]` — `{ framework, ruleId, passed: boolean, detail }`
- `recommendations[]` — `string[]`
- `terminology` — `Record<string, string>`

**Where to use:** Artifact quality grading, compliance checking, SOW review, document quality assurance.

**Example prompt:**
> "Grade a generated SOW against the `gds_14_point` rubric and completeness checklist using `artifact_quality_and_compliance_evaluator`."

---

#### 16.2 `hallucination_and_citation_verifier`
**Purpose:** Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims.

**Input schema** (`HallucinationAndCitationVerifierInputSchema`):
| Field | Required | Type | Description |
|---|---|---|---|
| `claimText` | Yes | `string` (min 1) | Text to verify |
| `sourceOutputs[]` | No | `array[Record<string, unknown>]` (default []) | Source tool outputs to check against |
| `entities[]` | No | `array["financial_figure"\|"ticket_id"\|"date"\|"citation"]` | Entity types to extract |
| `sector` | No | `Sector` | Sector context |
| `methodologies[]` | No | `Methodology[]` | Methodologies |
| `workspaceId` | Yes | `string` (uuid) | Workspace ID |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output** (`HallucinationAndCitationVerifierOutputSchema`):
- `verificationId` — `string` (uuid)
- `claimText` — `string`
- `overallVerdict` — `"verified"\|"unverified"\|"unsupported"\|"contradicted"`
- `citationFidelity` — `number` (0-1)
- `unsupportedCount` — `number` (int, >=0)
- `flaggedClaims[]` — `{ claim, status, reason, sourceMatch? }`
- `recommendations[]` — `string[]`
- `terminology` — `Record<string, string>`

**Where to use:** Fact-checking generated documents, citation verification, hallucination detection, audit trail validation.

**Example prompt:**
> "Verify financial figures and citations in a steering report against source tool outputs using `hallucination_and_citation_verifier`."

---

### Core Diagnostic Tool

#### `cadenceos_capabilities`
**Purpose:** Returns CadenceOS server capabilities, transport mode, and supported modules.

**Input:** None (`{}`)  
**Output:** `{ ok: true, data: { transport, server, version, modules[], hitlDefault, features[] }, meta }`  
**HITL:** No (read-only)  
**Where to use:** Server discovery, capability enumeration, transport detection.  
**Example prompt:** "Discover server metadata and the full list of supported modules before calling other tools."

---

## 4. Tracker Bridge Tools (Live Integrations)

**Package:** `packages/adapters` (`@cadence-os/mcp-adapters`)

These 4 tools are registered directly in `stdio.ts` (not via skill packages) and wrap `WorkTrackerPort` adapters for Jira, Azure DevOps, GitHub, Asana, and custom REST/GraphQL connectors. When no credentials are configured, a `MockSandbox` fallback is used so local dry-runs always work.

### 4.1 `tracker_list_active_connectors`
**Purpose:** Lists which tracker adapters are configured and ready. Read-only.  
**Input:** `{}`  
**Output:** `{ ok: true, connectors: [{ name, type, configured }] }`  
**HITL:** No  
**Example:** "Which trackers are connected?" → `tracker_list_active_connectors`

### 4.2 `tracker_query_work_items`
**Purpose:** Queries live issues/PRs/work items from Jira (JQL), Azure DevOps (WIQL), GitHub (issues), Asana (tasks), or custom endpoints. Read-only: no state changes.  
**Input:**
| Field | Required | Type | Description |
|---|---|---|---|
| `tracker` | Yes | `string` | `jira`, `azure-devops`, `github`, `asana`, or `custom:<spec>` |
| `query` | No | `string` | JQL / WIQL / search term / custom endpoint id |
| `maxResults` | No | `number` | Max results |

**Output:** `{ ok: true, result }` where result is tracker-specific.  
**HITL:** No  
**Example:** "Query all open Jira issues in my project using `tracker_query_work_items` with tracker `jira` and JQL `project = CAD AND status = Open`."

### 4.3 `tracker_sync_work_items`
**Purpose:** Creates/updates/transitions/deletes live tickets across Jira, Azure DevOps, GitHub, Asana, or custom connectors. HITL-guarded.  
**Input:**
| Field | Required | Type | Description |
|---|---|---|---|
| `tracker` | Yes | `string` | Tracker name |
| `operation` | Yes | `"create"\|"update"\|"transition"\|"delete"` | Mutation type |
| `itemId` | No | `string` | Target item id (for update/transition/delete) |
| `payload` | Yes | `Record<string, unknown>` | Create/update payload |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output:** `{ ok: true, result: { dryRun, confirmationToken, idempotencyKey, preview\|result } }`  
**HITL:** Yes  
**Example:** "Create a Jira ticket for the standup blocker using `tracker_sync_work_items` with tracker `jira`, operation `create`, and the payload."

### 4.4 `tracker_post_status_comment`
**Purpose:** Posts a comment back to a ticket/PR (standup summary, CAB readiness, DoD audit). HITL-guarded.  
**Input:**
| Field | Required | Type | Description |
|---|---|---|---|
| `tracker` | Yes | `string` | Tracker name |
| `itemId` | Yes | `string` | Ticket/PR id to comment on |
| `comment` | Yes | `string` | Comment body |
| `dryRun` | No | `boolean` (default true) | HITL dry run |
| `confirmationToken` | No | `string` | HITL confirmation token |
| `idempotencyKey` | No | `string` | HITL idempotency key |

**Output:** `{ ok: true, result: { dryRun, confirmationToken, idempotencyKey, preview\|result } }`  
**HITL:** Yes  
**Example:** "Post a standup summary comment to Jira ticket PROJ-123 using `tracker_post_status_comment`."

---

## 5. Platform Integrations & Environment Variables

### 5.1 Tracker Adapters

| Adapter | Env vars (required) | Env vars (optional) | Fallback |
|---|---|---|---|
| **Jira** | `JIRA_BASE_URL`, `JIRA_API_TOKEN` (or `JIRA_TOKEN`) | `JIRA_EMAIL` (with API token), `CADENCE_WORKSPACE_ID` | `MockSandbox` |
| **Azure DevOps** | `AZDO_ORG_URL`, `AZDO_PAT` | `AZDO_PROJECT` (default `default`) | `MockSandbox` |
| **GitHub** | `GITHUB_TOKEN` | `GITHUB_OWNER` (default `owner`), `GITHUB_BASE_URL` (default `https://api.github.com`) | `MockSandbox` |
| **Asana** | `ASANA_TOKEN` | `ASANA_WORKSPACE_GID`, `ASANA_BASE_URL` (default `https://app.asana.com/api/1.0`) | `MockSandbox` |
| **Custom** | `CADENCEOS_CUSTOM_CONNECTORS` (comma-separated ConnectorSpec JSON paths) | — | N/A |

### 5.2 Exporters

| Exporter | Format | Library | Output | Validation |
|---|---|---|---|---|
| `document_exporter` | `.docx` | `docx` | ZIP + `word/document.xml` | Parsable document.xml |
| `document_exporter` | `.xlsx` | `exceljs` | ZIP + `workbook.xml` + sheet XML | Valid XLSX structure |
| `document_exporter` | `.pdf` | `pdf-lib` | `%PDF-` header + `%%EOF` trailer | Valid PDF bytes |
| `document_exporter` | `.markdown` | Pure JS | `.md` text | Well-formed markdown |
| `document_exporter` | `.json` | Pure JS | `.json` text | Valid JSON |
| `document_exporter` | `.csv` | Pure JS | `.csv` text | Well-formed CSV |
| `diagram_and_whiteboard_generator` | `.drawio` | Pure JS | Draw.io `mxfile` XML | Valid mxfile root |
| `diagram_and_whiteboard_generator` | `.vsdx` | Pure JS | Visio XML skeleton | VisioDocument root |
| `diagram_and_whiteboard_generator` | `.mermaid` | Pure JS | Mermaid `graph TD` | Balanced brackets |
| `diagram_and_whiteboard_generator` | `.plantuml` | Pure JS | PlantUML `@startuml...@enduml` | Start/end markers |
| `diagram_and_whiteboard_generator` | `.miro.json` | Pure JS | Miro board JSON | Board + widgets |
| `diagram_and_whiteboard_generator` | `.mural.json` | Pure JS | Mural board JSON | Title + nodes |
| `diagram_and_whiteboard_generator` | `.lucidchart.csv` | Pure JS | Lucidchart CSV | Header row |

All exports write to `./dist/exports/` by default.

---

## 6. Enterprise Guardrails & Governance Architecture

### 6.1 HITL (Human-in-the-Loop) Confirmation Tokens

Every mutating tool is wrapped in `HitlEnforcer.enforce(guard)`:

1. **`dryRun: true`** (default) → Issues a single-use `confirmationToken` and `idempotencyKey` (both `crypto.randomUUID()`), stores them in-memory, returns a preview. Nothing is committed. The `AuditLogger` logs the dry-run call.
2. **`dryRun: false`** → Requires both a valid pending token and an unconsumed key. Consumes (deletes) them on success. Replay of either throws `"fresh confirmation token required"` / `"fresh idempotency key required"`.
3. **Token/key scope** — Per-enforcer instance (in-memory). Each skill package and the exporters package maintain their own `HitlEnforcer` instance.

This guarantees single-use confirmation and idempotency for every mutating action across all 16 modules plus the tracker bridges and document exporter.

### 6.2 DeliveryProfile — Sector Terminology Localization

`DeliveryProfileEngine` (in `packages/core/src/delivery-profile.ts`) resolves sector/methodology terminology:

- **Sectors:** `public_gds` (UK Government Digital Service), `private_enterprise`, `global_consulting`, `custom`
- **Methodologies:** `scrum`, `kanban`, `xp`, `crystal`, `safe`, `less`, `prince2`, `msp`, `agilepm`, `itil4`
- **Default:** `private_enterprise` + `scrum`

Terminology map (per methodology): `timebox`, `planning`, `review`, `retrospective`, `daily`, `artifact`, `cadence`.  
Example: scrum → `timebox: "Sprint"`, safe → `timebox: "Program Increment (PI)"`, prince2 → `timebox: "Stage"`, itil4 → `timebox: "Change Cycle"`.

Compliance rule packs built-in: `gds_14_point` (14 rules), `iso_27001` (6), `iso_9001` (6), `soc2_type_ii` (8), `wcag_2_2_aa` (8). Rules can be filtered by gate (`alpha`, `beta`, `live`, `stage_boundary`, `tranche`).

### 6.3 SHA-256 AuditLogger

`AuditLogger` (in `packages/server/src/security/audit-log.ts`) maintains an append-only, immutable log:

- Each entry: `{ id, timestamp, actor, tool, inputHash, outputHash?, idempotencyKey?, dryRun, workspaceId, previousHash? }`
- Hash chain: `SHA-256(timestamp \| actor \| tool \| inputHash \| previousHash)`
- `verifyChain()` walks all entries recomputing the chain; returns `false` on any tampering
- Used on all mutating tools in every module, plus `document_exporter` and tracker sync/comment tools
- `CLI_ACTOR = "cli-local"` for stdio mode

### 6.4 Where Each Guardrail Applies

| Guardrail | Applies to | Enforced by |
|---|---|---|
| HITL dry_run + confirmation token | All 50 delivery tools + 4 tracker bridges (sync, comment) + `document_exporter` | `HitlEnforcer` per package |
| AuditLogger hash chain | All mutating calls (dry + confirmed) | `AuditLogger.log()` + `verifyChain()` |
| DeliveryProfile terminology | All tools accepting `sector`/`methodologies` | `DeliveryProfileEngine.resolveTerminology()` |
| Compliance rule packs | `governance_and_compliance_auditor`, `artifact_quality_and_compliance_evaluator` | `COMPLIANCE_RULE_PACKS` in delivery-profile.ts |
| MockSandbox fallback | Tracker adapters when no credentials set | `createAdaptersFromEnv()` |

---

## 7. Summary Counts

| Category | Count |
|---|---|
| Delivery modules | 16 |
| Delivery tools (skill modules) | 50 |
| Core diagnostic tools | 1 (`cadenceos_capabilities`) |
| Tracker bridge tools | 4 |
| **Total registered in stdio.ts** | **55** |
| Exporter formats (document_exporter) | 6 (docx, xlsx, pdf, markdown, json, csv) |
| Diagram/whiteboard formats | 7 (mermaid, plantuml, drawio, vsdx, miro, mural, lucidchart) |
| Tracker adapters | 5 (Jira, Azure DevOps, GitHub, Asana, custom) + MockSandbox fallback |
| Compliance frameworks | 5 (gds_14_point, iso_27001, iso_9001, soc2_type_ii, wcag_2_2_aa) |
| Sectors | 4 (public_gds, private_enterprise, global_consulting, custom) |
| Methodologies | 10 (scrum, kanban, xp, crystal, safe, less, prince2, msp, agilepm, itil4) |
---

## 8. Quantitative ML & Mental Models Intelligence Layer

Every tool response carries an optional, backwards-compatible `intelligence`
explainability envelope built from zero-dependency, deterministic,
seeded-PRNG primitives in `@cadence-os/mcp-core`:

| Primitive | Capabilities |
|---|---|
| `bayesian-kalman.ts` | Bayesian Normal-Normal conjugate update, 1D Kalman Filter, seeded Cholesky-correlated Latin Hypercube Monte Carlo |
| `graph-topology.ts` | PageRank/eigenvector centrality, Tarjan SCC cycle detection, Betweenness Centrality, Critical Chain buffer sizing |
| `anomaly-drift.ts` | Seeded Isolation Forest, Modified MAD Z-score, CUSUM drift, EWMA drift |
| `attention-retrieval.ts` | Scaled dot-product attention, Ebbinghaus temporal decay, Maximal Marginal Relevance (MMR) |
| `mental-models.ts` | TOPSIS MCDA, FMEA RPN (S×O×D), Cynefin domain classifier, Second-Order Consequence scoring |
| `explainability.ts` | `IntelligenceEnvelope` type + `buildIntelligenceEnvelope` factory |

The `ToolResponseSchema` gains an optional `intelligence` field
(`modelsApplied`, `mentalModels`, `confidenceScore`, `confidenceInterval`,
`featureAttributions`, `anomalyAlerts`, `calibratedRecommendation`) — all
existing responses remain 100% backwards compatible.

A Universal Intelligence Wrapper in `packages/server/src/lib/register-tool.ts`
enriches every registered tool response (100% coverage). Deep ML wiring into
quantitative/flow/RAG/adapter handlers: Monte Carlo, Flow Metrics, DORA, EVM,
WBS, Master Project Planner, VSM, Bottleneck, RAG retriever, and tracker
`queryWorkItems` (PageRank × FMEA risk prioritization).

Counts (tools, modules, capabilities) are derived dynamically from the live
`stdio.ts`/`register-*.ts` registry via `scripts/build-docs-data.js` — never
hardcoded.
