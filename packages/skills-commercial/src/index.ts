// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — public API barrel.
//
// Re-exports all 13 tool handlers, deps types, HitlEnforcer and AuditLoggerPort
// so consumers (packages/server stdio transport, tests) import from one place.

export type { HitlGuard } from "@cadence-os/mcp-core";
export { HitlEnforcer, type AuditLoggerPort, type HitlWriteResult, type SkillsCommercialDeps } from "./hitl.js";

// Module 1 — Commercial, Bidding & Pre-Sales
export type { RfpToolData } from "./rfp-tender-deconstructor.js";
export { rfpTenderDeconstructorHandler } from "./rfp-tender-deconstructor.js";
export type { SkillsCommercialDeps as BidMatrixDeps } from "./compliance-bid-matrix.js";
export { complianceBidMatrixHandler } from "./compliance-bid-matrix.js";
export type { SkillsCommercialDeps as WbsDeps, pertExpected, pertStdDev, pertConfidenceIntervals } from "./wbs-effort-estimator.js";
export { wbsEffortEstimatorHandler } from "./wbs-effort-estimator.js";
export type { SkillsCommercialDeps as SowDeps } from "./sow-contract-generator.js";
export { sowContractGeneratorHandler } from "./sow-contract-generator.js";
export type { SkillsCommercialDeps as ChangeRequestDeps } from "./change-request-impact-analyzer.js";
export { changeRequestImpactAnalyzerHandler } from "./change-request-impact-analyzer.js";

// Module 2 — Governance, Public Sector, Compliance
export type { SkillsCommercialDeps as CharterDeps } from "./project-team-charter.js";
export { projectTeamCharterHandler } from "./project-team-charter.js";
export type { SkillsCommercialDeps as GovernanceDeps } from "./governance-compliance-auditor.js";
export { governanceComplianceAuditorHandler } from "./governance-compliance-auditor.js";
export type { SkillsCommercialDeps as RaidDeps } from "./raid-decision-log-manager.js";
export { raidDecisionLogManagerHandler } from "./raid-decision-log-manager.js";
export type { SkillsCommercialDeps as CommsDeps } from "./stakeholder-comms-planner.js";
export { stakeholderCommsPlannerHandler } from "./stakeholder-comms-planner.js";

// Module 3 — Financials, Costs, Margin & Funding
export type { SkillsCommercialDeps as RatecardDeps } from "./ratecard-resource-cost-modeler.js";
export { ratecardResourceCostModelerHandler } from "./ratecard-resource-cost-modeler.js";
export type { SkillsCommercialDeps as EvmDeps } from "./budget-evm-controller.js";
export { budgetEvmControllerHandler } from "./budget-evm-controller.js";
export type { SkillsCommercialDeps as FundingDeps } from "./funding-milestone-billing-planner.js";
export { fundingMilestoneBillingPlannerHandler } from "./funding-milestone-billing-planner.js";
export type { SkillsCommercialDeps as RoiDeps } from "./cost-of-delay-roi-calculator.js";
export { costOfDelayRoiCalculatorHandler } from "./cost-of-delay-roi-calculator.js";
