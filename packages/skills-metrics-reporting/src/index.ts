// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — public API barrel.
//
// Re-exports all 7 tool handlers + HitlEnforcer / AuditLoggerPort / deps so
// consumers (packages/server stdio transport, tests) import from one place.
// Input/output types are re-exported from @cadence-os/mcp-core (they are not
// re-exported by the individual tool modules).
export type { HitlGuard } from "@cadence-os/mcp-core";

// Module 11 — Metrics, Monte Carlo Forecasting & DORA
export type {
  FlowMetricsEngineInput,
  FlowMetricsEngineOutput,
} from "@cadence-os/mcp-core";
export type {
  MonteCarloDeliveryForecasterInput,
  MonteCarloDeliveryForecasterOutput,
} from "@cadence-os/mcp-core";
export type {
  DoraAndDevopsMetricsAggregatorInput,
  DoraAndDevopsMetricsAggregatorOutput,
} from "@cadence-os/mcp-core";

// Module 12 — Executive Delivery Reporting & Portfolio Governance
export type {
  ExecutiveSteeringReportGeneratorInput,
  ExecutiveSteeringReportGeneratorOutput,
} from "@cadence-os/mcp-core";
export type {
  QbrAndPortfolioRollupSynthesizerInput,
  QbrAndPortfolioRollupSynthesizerOutput,
} from "@cadence-os/mcp-core";

// Module 13 — Retrospectives & Continuous Improvement
export type {
  RetroEvidenceAndSentimentGathererInput,
  RetroEvidenceAndSentimentGathererOutput,
} from "@cadence-os/mcp-core";
export type {
  RetroActionAccountabilityTrackerInput,
  RetroActionAccountabilityTrackerOutput,
} from "@cadence-os/mcp-core";

export {
  HitlEnforcer,
  type AuditLoggerPort,
  type SkillsMetricsReportingDeps,
} from "./hitl.js";

// Module 11 — Metrics, Monte Carlo Forecasting & DORA
export { flowMetricsEngineHandler } from "./flow-metrics-engine.js";
export { monteCarloDeliveryForecasterHandler } from "./monte-carlo-delivery-forecaster.js";
export { doraAndDevopsMetricsAggregatorHandler } from "./dora-and-devops-metrics-aggregator.js";

// Module 12 — Executive Delivery Reporting & Portfolio Governance
export { executiveSteeringReportGeneratorHandler } from "./executive-steering-report-generator.js";
export { qbrAndPortfolioRollupSynthesizerHandler } from "./qbr-and-portfolio-rollup-synthesizer.js";

// Module 13 — Retrospectives & Continuous Improvement
export { retroEvidenceAndSentimentGathererHandler } from "./retro-evidence-and-sentiment-gatherer.js";
export { retroActionAccountabilityTrackerHandler } from "./retro-action-accountability-tracker.js";
