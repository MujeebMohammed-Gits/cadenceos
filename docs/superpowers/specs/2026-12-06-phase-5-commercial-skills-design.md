## Fact-Forcing Gate header

- User's verbatim instruction: pasted content id "625b" — "Proceed with Phase 5: Commercial, Governance & Financial Skill Modules (Modules 1, 2, and 3)" with the full 13-tool spec; execute on `master`, stop before Phase 6, verify `npm run build` + `npm test` at 100%, commit Phase 5 to `master`.
- Importers/callers: `packages/server/src/transports/stdio.ts` (imports handlers + deps from `@cadence-os/mcp-skills-commercial`, registers 13 stdio tools); vitest `packages/skills-commercial/tests/*.test.ts`; root `tsc -b` composite build.
- Affected API: 13 new tool names (`rfp_tender_deconstructor`, `compliance_and_bid_matrix_builder`, `wbs_and_effort_estimator`, `sow_and_contract_generator`, `change_request_impact_analyzer`, `project_and_team_charter_generator`, `governance_and_compliance_auditor`, `raid_and_decision_log_manager`, `stakeholder_and_comms_planner`, `ratecard_and_resource_cost_modeler`, `budget_and_evm_controller`, `funding_and_milestone_billing_planner`, `cost_of_delay_and_roi_calculator`), each with HITL guard + `AuditLogger` audit logging, returned as `ToolResponseSchema` envelopes.
- Data schemas: Module 1–3 input/output zod schemas already exist in `packages/core/src/schemas.ts` (adding optional `sector` to `SowContractGeneratorInputSchema`); `HitlGuardSchema`, `DeliveryProfileSchema`, `TraceMetaSchema` shared from core.

# Phase 5 Design: Commercial, Governance & Financial Skill Modules (Modules 1–3)

**Goal:** Add 13 deterministic skill-module tools (Commercial/Bidding/Pre-Sales, Governance/Public-Sector/Compliance, Financials/Costs/Margin/Funding) as a new monorepo package `@cadence-os/mcp-skills-commercial`, wired into `packages/server` stdio transport, with HITL `dry_run` + single-use confirmation token + idempotency key + hash-chained `AuditLogger` on mutating actions.

## Approach (settled — mirrors Phase 4 `@cadence-os/mcp-exporters`)

- One new package: `packages/skills-commercial` (`@cadence-os/mcp-skills-commercial`), composite TS project, ESM, `src/` + `tests/`, vitest include `packages/*/tests/**/*.test.ts`.
- Package deps: `@cadence-os/mcp-core` (zod schemas incl. Modules 1–3 — already present in `packages/core/src/schemas.ts`), `zod`. No runtime deps beyond core/zod — all formulas deterministic pure JS.
- `src/hitl.ts`: local `HitlEnforcer` + `AuditLoggerPort` mirroring `packages/exporters/src/hitl.ts` (self-contained package, like `packages/rag`).
- One handler file per tool, 13 total, flat `src/`: each exports `<Tool>Handler(input: unknown, guard: HitlGuard = { dryRun: true }, deps: SkillsCommercialDeps)` returning `ToolResponseSchema` envelope. `deps = { auditLogger: AuditLoggerPort; actorId: string }`.
- HITL on all 13 tools (`dryRun` default true): dry_run previews/returns token+key without mutating; confirmed write consumes token+key, rejects replay by throwing; audit logged on dry-run previews and confirmed writes.
- Read-only tools (RFP deconstructor, bid matrix, WBS estimator, change-request analyzer, charter generator, governance auditor, stakeholder planner, ratecard modeler, cost-of-delay ROI) still run under the same HITL guard for UI uniformity; audit records dry_run previews.
- Mutating tools (RAID writes, SOW contract generation, budget/EVM ledger, funding/milestone plan): audit log the confirmed mutation with `idempotencyKey`.
- `DeliveryProfile` awareness: sector-tailored output where `sector` is present on the input (RFP, charter); otherwise outputs carry the sector-neutral default and note the profile.
- `packages/server`: import 13 handlers + deps from `@cadence-os/mcp-skills-commercial`, register each tool with `<Schema>.shape` and `{ dryRun: true }` guard + shared `auditLogger`/`CLI_ACTOR` deps; add tool names to `cadenceos_capabilities` module list.
- Root `package.json` workspaces + root `tsconfig.json` references updated.

## Key formulas (tests pin these exactly)

- PERT: expected = (O + 4M + P)/6; stdDev = (P − O)/6; P50 = expected; P85 = expected + 1.0364×stdDev; P95 = expected + 1.645×stdDev.
- EVM: CV = EV − AC; SV = EV − PV; CPI = EV/AC; SPI = EV/PV; EAC = BAC/CPI; ETC = EAC − AC; VAC = BAC − EAC; TCPI = (BAC − EV) / (BAC − AC); guards on zero divisors (null outputs).
- WSJF = cost of delay / job size (unit job size → wsjf = valuePerPeriod); CD3 = valuePerPeriod / delayPeriods³; NPV = Σ cashflowₜ/(1+r)ᵀ − investment; payback = first period cumulative ≥ investment; ROI% = (undiscounted return − investment)/investment × 100.
- RAID score = probability × impact (1–25). GDS 14-point / PRINCE2 / MSP / ISO / SOC2 / WCAG rule packs: deterministic keyword matching on artifact content → PASS/FAIL/PARTIAL.

## Files

Create:
- `packages/skills-commercial/package.json`, `tsconfig.json`
- `packages/skills-commercial/src/hitl.ts`
- `packages/skills-commercial/src/index.ts`
- `packages/skills-commercial/src/rfp-tender-deconstructor.ts`, `compliance-bid-matrix.ts`, `wbs-effort-estimator.ts`, `sow-contract-generator.ts`, `change-request-impact-analyzer.ts`
- `packages/skills-commercial/src/project-team-charter.ts`, `governance-compliance-auditor.ts`, `raid-decision-log-manager.ts`, `stakeholder-comms-planner.ts`
- `packages/skills-commercial/src/ratecard-resource-cost-modeler.ts`, `budget-evm-controller.ts`, `funding-milestone-billing-planner.ts`, `cost-of-delay-roi-calculator.ts`
- `packages/skills-commercial/tests/*.test.ts` (13 files)
- `docs/superpowers/plans/2026-12-06-phase-5-commercial-skills.md`

Modify:
- `packages/core/src/schemas.ts` — add optional `sector` to `SowContractGeneratorInputSchema` (sector-tailored SOW); all other Module 1–3 schemas already present.
- `packages/server/src/transports/stdio.ts` — register 13 tools + capabilities list.
- `packages/server/package.json` — add `@cadence-os/mcp-skills-commercial: "*"`.
- `packages/server/tsconfig.json` — path mapping.
- Root `package.json` workspaces; root `tsconfig.json` references.

Verify: `npm run build` exit 0, `npm test` 100%, commit to `master`, stop before Phase 6.
