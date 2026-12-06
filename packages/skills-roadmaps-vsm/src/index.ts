// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — public API barrel.
//
// Re-exports all 6 tool handlers + HitlEnforcer / AuditLoggerPort / deps so
// consumers (packages/server stdio transport, tests) import from one place.
// Input/output types are re-exported from @cadence-os/mcp-core (they are not
// re-exported by the individual tool modules).
export type { HitlGuard } from "@cadence-os/mcp-core";
export type {
  ProductRoadmapBuilderInput,
  ProductRoadmapBuilderOutput,
} from "@cadence-os/mcp-core";
export type {
  TeamArtRoadmapPlannerInput,
  TeamArtRoadmapPlannerOutput,
} from "@cadence-os/mcp-core";
export type {
  MasterProjectPlannerInput,
  MasterProjectPlannerOutput,
} from "@cadence-os/mcp-core";
export type {
  ValueStreamMapperInput,
  ValueStreamMapperOutput,
} from "@cadence-os/mcp-core";
export type {
  BottleneckWasteAnalyzerInput,
  BottleneckWasteAnalyzerOutput,
} from "@cadence-os/mcp-core";
export type {
  FlowEfficiencyOptimizerInput,
  FlowEfficiencyOptimizerOutput,
} from "@cadence-os/mcp-core";

export {
  HitlEnforcer,
  type AuditLoggerPort,
  type SkillsRoadmapsVsmDeps,
} from "./hitl";

// Module 4 — Product Strategy, Roadmaps & Master Project Planner
export { productRoadmapBuilderHandler } from "./product-roadmap-builder";
export { teamArtRoadmapPlannerHandler } from "./team-art-roadmap-planner";
export { masterProjectPlannerHandler } from "./master-project-planner";

// Module 5 — Value Stream Management & Lean Flow
export { valueStreamMapperHandler } from "./value-stream-mapper";
export { bottleneckAndWasteAnalyzerHandler } from "./bottleneck-and-waste-analyzer";
export { flowEfficiencyOptimizerHandler } from "./flow-efficiency-optimizer";
