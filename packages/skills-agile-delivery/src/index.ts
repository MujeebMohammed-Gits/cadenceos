// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — public API barrel.
//
// Re-exports all 16 tool handlers + HitlEnforcer / AuditLoggerPort / deps so
// consumers (packages/server stdio transport, tests) import from one place.
// Input/output types are re-exported from @cadence-os/mcp-core (they are not
// re-exported by the individual tool modules).
export type { HitlGuard } from "@cadence-os/mcp-core";

// Module 6 — Backlog Engineering & Product Discovery
export type {
  EpicStoryDecomposerInput,
  EpicStoryDecomposerOutput,
} from "@cadence-os/mcp-core";
export type {
  AcceptanceCriteriaBddWriterInput,
  AcceptanceCriteriaBddWriterOutput,
} from "@cadence-os/mcp-core";
export type {
  BacklogHygieneReadinessAuditorInput,
  BacklogHygieneReadinessAuditorOutput,
} from "@cadence-os/mcp-core";

// Module 7 — Sprint / PI Planning & Estimation
export type {
  TeamCapacityRosterCalculatorInput,
  TeamCapacityRosterCalculatorOutput,
} from "@cadence-os/mcp-core";
export type {
  VelocityPredictabilityAnalyzerInput,
  VelocityPredictabilityAnalyzerOutput,
} from "@cadence-os/mcp-core";
export type {
  StoryPointComplexityCalibratorInput,
  StoryPointComplexityCalibratorOutput,
} from "@cadence-os/mcp-core";
export type {
  SprintPiPlanSynthesizerInput,
  SprintPiPlanSynthesizerOutput,
} from "@cadence-os/mcp-core";

// Module 8 — Agile Execution & Daily Flow Operations
export type {
  DailyStandupAndAsyncCheckInSynthesizerInput,
  DailyStandupAndAsyncCheckInSynthesizerOutput,
} from "@cadence-os/mcp-core";
export type {
  AgingWipAndBlockerDetectorInput,
  AgingWipAndBlockerDetectorOutput,
} from "@cadence-os/mcp-core";
export type {
  ScopeCreepAndChurnGuardInput,
  ScopeCreepAndChurnGuardOutput,
} from "@cadence-os/mcp-core";
export type {
  PrToWorkitemTraceabilityAuditorInput,
  PrToWorkitemTraceabilityAuditorOutput,
} from "@cadence-os/mcp-core";

// Module 9 — Quality, Security, Compliance & Release Readiness
export type {
  DodAndGateComplianceVerifierInput,
  DodAndGateComplianceVerifierOutput,
} from "@cadence-os/mcp-core";
export type {
  ReleaseNotesAndChangelogGeneratorInput,
  ReleaseNotesAndChangelogGeneratorOutput,
} from "@cadence-os/mcp-core";
export type {
  DeploymentRiskAndReadinessScorerInput,
  DeploymentRiskAndReadinessScorerOutput,
} from "@cadence-os/mcp-core";

// Module 10 — ITIL 4 & ServiceOps Bridge
export type {
  ChangeEnablementAndCabAssessorInput,
  ChangeEnablementAndCabAssessorOutput,
} from "@cadence-os/mcp-core";
export type {
  IncidentAndProblemFlowCorrelatorInput,
  IncidentAndProblemFlowCorrelatorOutput,
} from "@cadence-os/mcp-core";

export {
  HitlEnforcer,
  type AuditLoggerPort,
  type SkillsAgileDeliveryDeps,
} from "./hitl";

// Module 6 — Backlog Engineering & Product Discovery
export { epicStoryDecomposerHandler } from "./epic-and-story-decomposer";
export { acceptanceCriteriaBddWriterHandler } from "./acceptance-criteria-and-bdd-writer";
export { backlogHygieneAndReadinessAuditorHandler } from "./backlog-hygiene-and-readiness-auditor";

// Module 7 — Sprint / PI Planning & Estimation
export { teamCapacityAndRosterCalculatorHandler } from "./team-capacity-and-roster-calculator";
export { velocityAndPredictabilityAnalyzerHandler } from "./velocity-and-predictability-analyzer";
export { storyPointAndComplexityCalibratorHandler } from "./story-point-and-complexity-calibrator";
export { sprintAndPiPlanSynthesizerHandler } from "./sprint-and-pi-plan-synthesizer";

// Module 8 — Agile Execution & Daily Flow Operations
export { dailyStandupAndAsyncCheckInSynthesizerHandler } from "./daily-standup-and-async-check-in-synthesizer";
export { agingWipAndBlockerDetectorHandler } from "./aging-wip-and-blocker-detector";
export { scopeCreepAndChurnGuardHandler } from "./scope-creep-and-churn-guard";
export { prToWorkitemTraceabilityAuditorHandler } from "./pr-to-workitem-traceability-auditor";

// Module 9 — Quality, Security, Compliance & Release Readiness
export { dodAndGateComplianceVerifierHandler } from "./dod-and-gate-compliance-verifier";
export { releaseNotesAndChangelogGeneratorHandler } from "./release-notes-and-changelog-generator";
export { deploymentRiskAndReadinessScorerHandler } from "./deployment-risk-and-readiness-scorer";

// Module 10 — ITIL 4 & ServiceOps Bridge
export { changeEnablementAndCabAssessorHandler } from "./change-enablement-and-cab-assessor";
export { incidentAndProblemFlowCorrelatorHandler } from "./incident-and-problem-flow-correlator";
