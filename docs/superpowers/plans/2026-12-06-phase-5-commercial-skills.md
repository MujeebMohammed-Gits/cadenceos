## Fact-Forcing Gate header

- User's verbatim instruction: pasted content id "625b" — "Proceed with Phase 5: Commercial, Governance & Financial Skill Modules (Modules 1, 2, and 3)" with the full 13-tool spec; execute on `master`, stop before Phase 6, verify `npm run build` + `npm test` at 100%, commit Phase 5 to `master`.
- Importers/callers: `packages/server/src/transports/stdio.ts` (imports handlers + deps from `@cadence-os/mcp-skills-commercial`, registers 13 stdio tools); vitest `packages/skills-commercial/tests/*.test.ts`; root `tsc -b` composite build.
- Affected API: 13 new tool names (`rfp_tender_deconstructor`, `compliance_and_bid_matrix_builder`, `wbs_and_effort_estimator`, `sow_and_contract_generator`, `change_request_impact_analyzer`, `project_and_team_charter_generator`, `governance_and_compliance_auditor`, `raid_and_decision_log_manager`, `stakeholder_and_comms_planner`, `ratecard_and_resource_cost_modeler`, `budget_and_evm_controller`, `funding_and_milestone_billing_planner`, `cost_of_delay_and_roi_calculator`), each with HITL guard + `AuditLogger` audit logging, returned as `ToolResponseSchema` envelopes.
- Data schemas: Module 1–3 input/output zod schemas already exist in `packages/core/src/schemas.ts` (adding optional `sector` to `SowContractGeneratorInputSchema`); `HitlGuardSchema`, `DeliveryProfileSchema`, `TraceMetaSchema` shared from core.

# Phase 5: Commercial, Governance & Financial Skill Modules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 13 deterministic skill-module tools (Modules 1–3) in a new `@cadence-os/mcp-skills-commercial` package, wired into `packages/server` stdio transport, with HITL + audit logging, 100% build + tests, committed to `master`, stopping before Phase 6.

**Architecture:** Mirrors Phase 4 `@cadence-os/mcp-exporters` exactly: composite TS package, ESM, `src/` handlers + `tests/`, zod schemas from `@cadence-os/mcp-core`, local `HitlEnforcer`/`AuditLoggerPort`, `ToolResponseSchema` envelopes, deterministic pure-JS formulas, no external deps beyond core/zod.

**Tech Stack:** TypeScript, Node 22+, ESM, zod, vitest, `@modelcontextprotocol/sdk` (server only).

**Spec:** `docs/superpowers/specs/2026-12-06-phase-5-commercial-skills-design.md`

## Global Constraints

- ESM `"type": "module"`; composite tsconfig project references; rootDir `./src`, outDir `./dist`.
- Tests in `packages/skills-commercial/tests/*.test.ts`, vitest describe/it/expect.
- HITL `dryRun` default true; single-use confirmationToken + idempotencyKey; replay rejected by throwing.
- Mutating actions (RAID writes, SOW baseline locks, budget/ledger, funding plans) audit-logged with `idempotencyKey`; hash-chained `verifyChain()` must return true.
- `deliveryProfile` sector-tailoring where `sector` present on input.
- Stop before Phase 6; commit Phase 5 to `master`.

## Review Focus

- PERT expected effort / std dev / P50-P85-P95 intervals computed correctly from O/M/P.
- EVM CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI with zero-divisor guards (null outputs).
- WSJF/CD3/NPV/payback/ROI formulas produce exact pinned numbers.
- GDS 14-point / PRINCE2 / MSP / ISO 27001/9001 / SOC2 / WCAG 2.2 AA rule packs return PASS/FAIL/PARTIAL with overall score and gate recommendation.
- HITL replay throws; dry_run writes no file/mutation; audit chain verifies after confirmed writes.
- All 13 tool names registered in stdio transport with correct schema `.shape`.

## Tasks

### Task 1: Scaffold packages/skills-commercial

**Files:**
- Create: `packages/skills-commercial/package.json`
- Create: `packages/skills-commercial/tsconfig.json`
- Create: `packages/skills-commercial/src/hitl.ts`
- Modify: root `package.json` workspaces (add `packages/skills-commercial`)
- Modify: root `tsconfig.json` references (add `{ "path": "./packages/skills-commercial" }`)

**Interfaces:**
- Consumes: none new.
- Produces: `@cadence-os/mcp-skills-commercial` package; `HitlEnforcer`, `AuditLoggerPort` exported from `src/hitl.ts`.

- [ ] **Step 1:** Write `package.json` (name `@cadence-os/mcp-skills-commercial`, deps `@cadence-os/mcp-core: *`, `zod: ^3.23.0`, build/test scripts).
- [ ] **Step 2:** Write `tsconfig.json` (composite, extends base, paths `@cadence-os/mcp-core`, include src, exclude tests).
- [ ] **Step 3:** Write `src/hitl.ts` mirroring `packages/exporters/src/hitl.ts`.
- [ ] **Step 4:** Edit root `package.json` + `tsconfig.json`.
- [ ] **Step 5:** `npm run build` at root to confirm project references resolve (exporters dist must exist — already built).

### Task 2: Module 1 tools (Commercial, Bidding & Pre-Sales)

**Files:**
- Create: `packages/skills-commercial/src/rfp-tender-deconstructor.ts`
- Create: `packages/skills-commercial/src/compliance-bid-matrix.ts`
- Create: `packages/skills-commercial/src/wbs-effort-estimator.ts`
- Create: `packages/skills-commercial/src/sow-contract-generator.ts`
- Create: `packages/skills-commercial/src/change-request-impact-analyzer.ts`
- Modify: `packages/core/src/schemas.ts` (add optional `sector` to `SowContractGeneratorInputSchema`)

**Interfaces:**
- Consumes: `RfpTenderDeconstructorInputSchema`, `ComplianceBidMatrixInputSchema`, `WbsEffortEstimatorInputSchema`, `SowContractGeneratorInputSchema`, `ChangeRequestImpactAnalyzerInputSchema` from `@cadence-os/mcp-core`; `HitlEnforcer`, `AuditLoggerPort` from `./hitl`.
- Produces: 5 handlers with `ToolResponseSchema` envelopes; pure exported formula functions (`pertExpected`, `pertStdDev`, `confidenceIntervals` where applicable).

- [ ] **Step 1:** `rfp_tender_deconstructor` — deterministic section/mandatory/evaluation/deadline/citation extraction; estimatedEffortHours heuristic; confidence.
- [ ] **Step 2:** `compliance_and_bid_matrix_builder` — Full/Partial/Non-Compliant mapping vs capabilityProfile; score 0–100; GO/NO-GO/CONDITIONAL.
- [ ] **Step 3:** `wbs_and_effort_estimator` — PERT per node, confidenceRange [P50, P85], critical path via longest effort chain, totalEffortHours.
- [ ] **Step 4:** `sow_and_contract_generator` — sector-tailored SOW markdown, clauses, change control, acceptance criteria (docxPath omitted).
- [ ] **Step 5:** `change_request_impact_analyzer` — effort/schedule/cost impact, riskLevel, ACCEPT/REJECT/ESCALATE.
- [ ] **Step 6:** Add optional `sector` to `SowContractGeneratorInputSchema` in schemas.ts.
- [ ] **Step 7:** Run build + module-1 tests.

### Task 3: Module 2 tools (Governance, Public Sector, Compliance)

**Files:**
- Create: `packages/skills-commercial/src/project-team-charter.ts`
- Create: `packages/skills-commercial/src/governance-compliance-auditor.ts`
- Create: `packages/skills-commercial/src/raid-decision-log-manager.ts`
- Create: `packages/skills-commercial/src/stakeholder-comms-planner.ts`

**Interfaces:**
- Consumes: Module 2 schemas from `@cadence-os/mcp-core`; `HitlEnforcer`, `AuditLoggerPort` from `./hitl`.
- Produces: 4 handlers; governance rule packs (GDS 14-point, PRINCE2 stage boundaries, MSP tranches, ISO 27001/9001, SOC2 Type II, WCAG 2.2 AA); RAID probability×impact scoring; power/interest matrix.

- [ ] **Step 1:** `project_and_team_charter_generator` — charter markdown, PRINCE2 PID when methodology=prince2, RACI, team topology, working agreements (+ escalation).
- [ ] **Step 2:** `governance_and_compliance_auditor` — per-framework deterministic rule packs; results with PASS/FAIL/PARTIAL; overallScore; gateRecommendation.
- [ ] **Step 3:** `raid_and_decision_log_manager` — score = probability×impact, mitigation playbooks, openRisks sorted, overdueActions, ADR list.
- [ ] **Step 4:** `stakeholder_and_comms_planner` — power/interest quadrants, comms cadence plan, raciOverlap.
- [ ] **Step 5:** Run build + module-2 tests.

### Task 4: Module 3 tools (Financials, Costs, Margin & Funding)

**Files:**
- Create: `packages/skills-commercial/src/ratecard-resource-cost-modeler.ts`
- Create: `packages/skills-commercial/src/budget-evm-controller.ts`
- Create: `packages/skills-commercial/src/funding-milestone-billing-planner.ts`
- Create: `packages/skills-commercial/src/cost-of-delay-roi-calculator.ts`

**Interfaces:**
- Consumes: Module 3 schemas from `@cadence-os/mcp-core`; `HitlEnforcer`, `AuditLoggerPort` from `./hitl`.
- Produces: 4 handlers; EVM formula set with zero-divisor guards; blended rate/cost model; funding tranches + invoice schedule; CoD/ROI formulas.

- [ ] **Step 1:** `ratecard_and_resource_cost_modeler` — blended rate, monthly cost per role, monthly burn (+overhead), quote revenue/cost/gross margin.
- [ ] **Step 2:** `budget_and_evm_controller` — CV/SV/CPI/SPI/EAC/ETC/VAC/TCPI, status thresholds, variance-threshold alerts.
- [ ] **Step 3:** `funding_and_milestone_billing_planner` — tranche amounts from pct splits, CapEx/OpEx invoice schedule, gate criteria.
- [ ] **Step 4:** `cost_of_delay_and_roi_calculator` — WSJF, CD3, NPV, payback period, ROI%.
- [ ] **Step 5:** Run build + module-3 tests.

### Task 5: Barrel + package index

**Files:**
- Create: `packages/skills-commercial/src/index.ts`

- [ ] **Step 1:** Write barrel re-exporting all 13 handlers, deps types, HitlEnforcer/AuditLoggerPort.

### Task 6: Tests (Vitest, 13 files)

**Files:**
- Create: `packages/skills-commercial/tests/rfp-tender-deconstructor.test.ts`
- Create: `packages/skills-commercial/tests/compliance-bid-matrix.test.ts`
- Create: `packages/skills-commercial/tests/wbs-effort-estimator.test.ts`
- Create: `packages/skills-commercial/tests/sow-contract-generator.test.ts`
- Create: `packages/skills-commercial/tests/change-request-impact-analyzer.test.ts`
- Create: `packages/skills-commercial/tests/project-team-charter.test.ts`
- Create: `packages/skills-commercial/tests/governance-compliance-auditor.test.ts`
- Create: `packages/skills-commercial/tests/raid-decision-log-manager.test.ts`
- Create: `packages/skills-commercial/tests/stakeholder-comms-planner.test.ts`
- Create: `packages/skills-commercial/tests/ratecard-resource-cost-modeler.test.ts`
- Create: `packages/skills-commercial/tests/budget-evm-controller.test.ts`
- Create: `packages/skills-commercial/tests/funding-milestone-billing-planner.test.ts`
- Create: `packages/skills-commercial/tests/cost-of-delay-roi-calculator.test.ts`

Each test file covers: happy-path deterministic output, HITL dry_run (token+key, no mutation), confirmed write + audit chain verify, replay throws, validation-error on bad input. Formula tests pin exact PERT/EVM/WSJF/CD3/NPV numbers.

- [ ] **Step 1–13:** Write one test file per tool; run `npx vitest run` on `packages/skills-commercial` until all pass.

### Task 7: Wire into packages/server stdio transport

**Files:**
- Modify: `packages/server/src/transports/stdio.ts` (import 13 handlers + deps types, register 13 tools, extend capabilities module list)
- Modify: `packages/server/package.json` (deps `@cadence-os/mcp-skills-commercial: "*"`)
- Modify: `packages/server/tsconfig.json` (path mapping to `../skills-commercial/dist/index.d.ts`)

**Interfaces:**
- Consumes: handlers + `SkillsCommercialDeps` from `@cadence-os/mcp-skills-commercial`; input schemas from `@cadence-os/mcp-core`.
- Produces: 13 registered stdio tools under exact names from spec.

- [ ] **Step 1:** Edit stdio.ts imports + deps instantiation (`skillsCommercialDeps = { auditLogger, actorId: CLI_ACTOR }`).
- [ ] **Step 2:** Register 13 `server.tool(...)` calls with `{ dryRun: true }` guard.
- [ ] **Step 3:** Add 13 names to `cadenceos_capabilities` modules array.
- [ ] **Step 4:** Edit server package.json + tsconfig.json.
- [ ] **Step 5:** Root `npm run build`.

### Task 8: Verify build + tests at 100%

- [ ] **Step 1:** `npm run build` (root) — exit 0.
- [ ] **Step 2:** `npm test` (root) — all tests pass, including pre-existing 125 from Phase 4 plus new Phase 5 tests.

### Task 9: Commit Phase 5 to master; stop before Phase 6

- [ ] **Step 1:** `git add` all Phase 5 files; `git commit` on `master` with attribution.
- [ ] **Step 2:** Confirm clean tree; do not start Phase 6.

## Self-Review

- Spec coverage: all 13 named tools map to Tasks 2–4 handlers and Task 7 registrations. HITL/audit per spec. DeliveryProfile via sector field. Formulas pinned in tests.
- Step scan: each step writes one checkable thing; no TBD lines.
- Type consistency: handler signatures match schemas.ts exports; deps type shared via index.ts barrel.
- Review Focus: each failure mode above has an owning task with a test.
- Proportion: plan is ~1:1 with spec; no code bodies beyond signatures.

**Execution method already supplied:** Native mode (per Phase 4). Plan complete and saved to `docs/superpowers/plans/2026-12-06-phase-5-commercial-skills.md`.
