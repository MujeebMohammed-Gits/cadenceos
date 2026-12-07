// Fact-Forcing Gate header: see packages/skills-evals/package.json
// @cadence-os/mcp-skills-evals — public API barrel.
//
// Re-exports the 2 Module 16 tool handlers + HitlEnforcer / AuditLoggerPort /
// deps so consumers (packages/server stdio + streamable-http transports, tests)
// import from one place. Input/output types are re-exported from
// @cadence-os/mcp-core.
export type { HitlGuard } from "@cadence-os/mcp-core";

// Module 16 — Agent Evaluation, Guardrails & Self-Audit
export type {
  ArtifactQualityAndComplianceEvaluatorInput,
  ArtifactQualityAndComplianceEvaluatorOutput,
} from "@cadence-os/mcp-core";
export type {
  HallucinationAndCitationVerifierInput,
  HallucinationAndCitationVerifierOutput,
} from "@cadence-os/mcp-core";

export {
  HitlEnforcer,
  type AuditLoggerPort,
  type SkillsEvalsDeps,
} from "./hitl.js";

// Module 16 — Agent Evaluation, Guardrails & Self-Audit
export {
  artifactQualityAndComplianceEvaluatorHandler,
} from "./artifact-quality-and-compliance-evaluator.js";
export {
  hallucinationAndCitationVerifierHandler,
} from "./hallucination-and-citation-verifier.js";
