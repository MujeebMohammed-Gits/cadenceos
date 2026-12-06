// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — public API barrel.
//
// Re-exports all 13 tool handlers, deps types, HitlEnforcer and AuditLoggerPort
// so consumers (packages/server stdio transport, tests) import from one place.

export type { HitlGuard } from "@cadence-os/mcp-core";
export { HitlEnforcer, type AuditLoggerPort, type HitlWriteResult, type SkillsCommercialDeps } from "./hitl";

// Module 1 — Commercial, Bidding & Pre-Sales
export type { RfpToolData } from "./rfp-tender-deconstructor";
export { rfpTenderDeconstructorHandler } from "./rfp-tender-deconstructor";
export type { SkillsCommercialDeps as BidMatrixDeps } from "./compliance-bid-matrix";
export { complianceBidMatrixHandler } from "./compliance-bid-matrix";
export type { SkillsCommercialDeps as WbsDeps, pertExpected, pertStdDev, pertConfidenceIntervals } from "./wbs-effort-estimator";
export { wbsEffortEstimatorHandler } from "./wbs-effort-estimator";
export type { SkillsCommercialDeps as SowDeps } from "./sow-contract-generator";
export { sowContractGeneratorHandler } from "./sow-contract-generator";
export type { SkillsCommercialDeps as ChangeRequestDeps } from "./change-request-impact-analyzer";
export { changeRequestImpactAnalyzerHandler } from "./change-request-impact-analyzer";

// Module 2 — Governance, Public Sector, Compliance
export type { SkillsCommercialDeps as CharterDeps } from "./project-team-charter";
export { projectTeamCharterHandler } from "./project-team-charter";
export type { SkillsCommercialDeps as GovernanceDeps } from "./governance-compliance-auditor";
export { governanceComplianceAuditorHandler } from "./governance-compliance-auditor";
export type { SkillsCommercialDeps as RaidDeps } from "./raid-decision-log-manager";
export { raidDecisionLogManagerHandler } from "./raid-decision-log-manager";
export type { SkillsCommercialDeps as CommsDeps } from "./stakeholder-comms-planner";
export { stakeholderCommsPlannerHandler } from "./stakeholder-comms-planner";

// Module 3 — Financials, Costs, Margin & Funding
export type { SkillsCommercialDeps as RatecardDeps } from "./ratecard-resource-cost-modeler";
export { ratecardResourceCostModelerHandler } from "./ratecard-resource-cost-modeler";
export type { SkillsCommercialDeps as EvmDeps } from "./budget-evm-controller";
export { budgetEvmControllerHandler } from "./budget-evm-controller";
export type { SkillsCommercialDeps as FundingDeps } from "./funding-milestone-billing-planner";
export { fundingMilestoneBillingPlannerHandler } from "./funding-milestone-billing-planner";
export type { SkillsCommercialDeps as RoiDeps } from "./cost-of-delay-roi-calculator";
export { costOfDelayRoiCalculatorHandler } from "./cost-of-delay-roi-calculator";
