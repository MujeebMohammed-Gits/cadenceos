// @cadence-os/mcp-server — register-agile
//
// Domain-grouped tool registration for Modules 4–5 (Roadmaps & VSM) and
// Modules 6–10 (Agile Delivery).
//
// Registers:
//   product_roadmap_builder, team_and_art_roadmap_planner, master_project_planner,
//   value_stream_mapper, bottleneck_and_waste_analyzer, flow_efficiency_optimizer,
//   epic_and_story_decomposer, acceptance_criteria_and_bdd_writer,
//   backlog_hygiene_and_readiness_auditor, team_capacity_and_roster_calculator,
//   velocity_and_predictability_analyzer, story_point_and_complexity_calibrator,
//   sprint_and_pi_plan_synthesizer, daily_standup_and_async_check_in_synthesizer,
//   aging_wip_and_blocker_detector, scope_creep_and_churn_guard,
//   pr_to_workitem_traceability_auditor, dod_and_gate_compliance_verifier,
//   release_notes_and_changelog_generator, deployment_risk_and_readiness_scorer,
//   change_enablement_and_cab_assessor, incident_and_problem_flow_correlator
//
// Each tool follows the shared HITL dry_run + AuditLogger contract and is
// registered via the project's `registerTool` helper so `tsc -b` heap usage
// stays bounded across the ~100-tool server.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  ProductRoadmapBuilderInputSchema,
  TeamArtRoadmapPlannerInputSchema,
  MasterProjectPlannerInputSchema,
  ValueStreamMapperInputSchema,
  BottleneckWasteAnalyzerInputSchema,
  FlowEfficiencyOptimizerInputSchema,
  EpicStoryDecomposerInputSchema,
  AcceptanceCriteriaBddWriterInputSchema,
  BacklogHygieneReadinessAuditorInputSchema,
  TeamCapacityRosterCalculatorInputSchema,
  VelocityPredictabilityAnalyzerInputSchema,
  StoryPointComplexityCalibratorInputSchema,
  SprintPiPlanSynthesizerInputSchema,
  DailyStandupAndAsyncCheckInSynthesizerInputSchema,
  AgingWipAndBlockerDetectorInputSchema,
  ScopeCreepAndChurnGuardInputSchema,
  PrToWorkitemTraceabilityAuditorInputSchema,
  DodAndGateComplianceVerifierInputSchema,
  ReleaseNotesAndChangelogGeneratorInputSchema,
  DeploymentRiskAndReadinessScorerInputSchema,
  ChangeEnablementAndCabAssessorInputSchema,
  IncidentAndProblemFlowCorrelatorInputSchema,
} from "@cadence-os/mcp-core";
import {
  epicStoryDecomposerHandler,
  acceptanceCriteriaBddWriterHandler,
  backlogHygieneAndReadinessAuditorHandler,
  teamCapacityAndRosterCalculatorHandler,
  velocityAndPredictabilityAnalyzerHandler,
  storyPointAndComplexityCalibratorHandler,
  sprintAndPiPlanSynthesizerHandler,
  dailyStandupAndAsyncCheckInSynthesizerHandler,
  agingWipAndBlockerDetectorHandler,
  scopeCreepAndChurnGuardHandler,
  prToWorkitemTraceabilityAuditorHandler,
  dodAndGateComplianceVerifierHandler,
  releaseNotesAndChangelogGeneratorHandler,
  deploymentRiskAndReadinessScorerHandler,
  changeEnablementAndCabAssessorHandler,
  incidentAndProblemFlowCorrelatorHandler,
  type SkillsAgileDeliveryDeps,
} from "@cadence-os/mcp-skills-agile-delivery";
import {
  productRoadmapBuilderHandler,
  teamArtRoadmapPlannerHandler,
  masterProjectPlannerHandler,
  valueStreamMapperHandler,
  bottleneckAndWasteAnalyzerHandler,
  flowEfficiencyOptimizerHandler,
  type SkillsRoadmapsVsmDeps,
} from "@cadence-os/mcp-skills-roadmaps-vsm";
import { registerTool } from "../lib/register-tool.js";

export interface AgileDeps {
  server: McpServer;
  roadmapsVsmDeps: SkillsRoadmapsVsmDeps;
  agileDeliveryDeps: SkillsAgileDeliveryDeps;
  actorId: string;
}

export function registerAgileTools(deps: AgileDeps): void {
  const { server, roadmapsVsmDeps, agileDeliveryDeps, actorId } = deps;

  // Module 4: Product Strategy, Roadmaps & Master Project Planner
  // Module 5: Value Stream Management & Lean Flow
  registerTool(server,
    "product_roadmap_builder",
    "Outcome-based Now/Next/Later roadmaps aligned to strategic themes & OKRs (HITL dry_run).",
    ProductRoadmapBuilderInputSchema.shape,
    async (input) => {
      const result = await productRoadmapBuilderHandler(input, { dryRun: true }, roadmapsVsmDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Product Roadmap Builder",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "team_and_art_roadmap_planner",
    "Multi-squad / SAFe ART Program Board swimlanes with cross-team dependencies and capacity bottleneck detection (HITL dry_run).",
    TeamArtRoadmapPlannerInputSchema.shape,
    async (input) => {
      const result = await teamArtRoadmapPlannerHandler(input, { dryRun: true }, roadmapsVsmDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Team and ART Roadmap Planner",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "master_project_planner",
    "Deterministic CPM forward/backward pass (ES/EF/LS/LF, floats, critical path), cycle detection, baseline variance, and crashing/fast-tracking compression (HITL dry_run).",
    MasterProjectPlannerInputSchema.shape,
    async (input) => {
      const result = await masterProjectPlannerHandler(input, { dryRun: true }, roadmapsVsmDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Master Project Planner",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "value_stream_mapper",
    "Idea-to-production value stream map: total process/lead time, rolled %C&A, and flow efficiency PT/LT (HITL dry_run).",
    ValueStreamMapperInputSchema.shape,
    async (input) => {
      const result = await valueStreamMapperHandler(input, { dryRun: true }, roadmapsVsmDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Value Stream Mapper",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "bottleneck_and_waste_analyzer",
    "Little's Law constraint analysis with queue/rework waste classification and recommended WIP limits (HITL dry_run).",
    BottleneckWasteAnalyzerInputSchema.shape,
    async (input) => {
      const result = await bottleneckAndWasteAnalyzerHandler(input, { dryRun: true }, roadmapsVsmDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Bottleneck and Waste Analyzer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "flow_efficiency_optimizer",
    "Simulates queue reduction, rework elimination, and batch-size improvements to forecast lead-time savings (HITL dry_run).",
    FlowEfficiencyOptimizerInputSchema.shape,
    async (input) => {
      const result = await flowEfficiencyOptimizerHandler(input, { dryRun: true }, roadmapsVsmDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Flow Efficiency Optimizer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 6–10: Backlog Engineering, Sprint/PI, Agile Execution, Quality/Release, ITIL
  registerTool(server,
    "epic_and_story_decomposer",
    "Breaks Initiatives/PRDs/SOW deliverables into Epics -> Features -> Vertical-Sliced User Stories -> Subtasks (MoSCoW / XP) (HITL dry_run).",
    EpicStoryDecomposerInputSchema.shape,
    async (input) => {
      const result = await epicStoryDecomposerHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Epic and Story Decomposer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "acceptance_criteria_and_bdd_writer",
    "Generates strict Gherkin Given/When/Then scenarios, negative/edge cases, and NFRs for security, performance, and WCAG 2.2 (HITL dry_run).",
    AcceptanceCriteriaBddWriterInputSchema.shape,
    async (input) => {
      const result = await acceptanceCriteriaBddWriterHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Acceptance Criteria and BDD Writer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "backlog_hygiene_and_readiness_auditor",
    "Enforces Definition of Ready, flags stale items, missing estimates, orphan tasks, and duplicates (HITL dry_run).",
    BacklogHygieneReadinessAuditorInputSchema.shape,
    async (input) => {
      const result = await backlogHygieneAndReadinessAuditorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Backlog Hygiene and Readiness Auditor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "team_capacity_and_roster_calculator",
    "Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor, BAU tax, and onboarding ramp-up (HITL dry_run).",
    TeamCapacityRosterCalculatorInputSchema.shape,
    async (input) => {
      const result = await teamCapacityAndRosterCalculatorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Team Capacity and Roster Calculator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "velocity_and_predictability_analyzer",
    "Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion reliability %, and forecast range (HITL dry_run).",
    VelocityPredictabilityAnalyzerInputSchema.shape,
    async (input) => {
      const result = await velocityAndPredictabilityAnalyzerHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Velocity and Predictability Analyzer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "story_point_and_complexity_calibrator",
    "Anchors candidate stories against historical reference baselines to flag estimation drift (HITL dry_run).",
    StoryPointComplexityCalibratorInputSchema.shape,
    async (input) => {
      const result = await storyPointAndComplexityCalibratorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Story Point and Complexity Calibrator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "sprint_and_pi_plan_synthesizer",
    "Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to milestone plans and net capacity (HITL dry_run).",
    SprintPiPlanSynthesizerInputSchema.shape,
    async (input) => {
      const result = await sprintAndPiPlanSynthesizerHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Sprint and PI Plan Synthesizer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "daily_standup_and_async_check_in_synthesizer",
    "Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into blocker-first standup updates (HITL dry_run).",
    DailyStandupAndAsyncCheckInSynthesizerInputSchema.shape,
    async (input) => {
      const result = await dailyStandupAndAsyncCheckInSynthesizerHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Daily Standup and Async Check-in Synthesizer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "aging_wip_and_blocker_detector",
    "Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers (HITL dry_run).",
    AgingWipAndBlockerDetectorInputSchema.shape,
    async (input) => {
      const result = await agingWipAndBlockerDetectorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Aging WIP and Blocker Detector",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "scope_creep_and_churn_guard",
    "Tracks mid-sprint scope additions, removals, and point re-estimates against sprint commitment baselines (HITL dry_run).",
    ScopeCreepAndChurnGuardInputSchema.shape,
    async (input) => {
      const result = await scopeCreepAndChurnGuardHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Scope Creep and Churn Guard",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "pr_to_workitem_traceability_auditor",
    "Verifies commits/PRs link to valid work items and approved Epic/SOW scope (HITL dry_run).",
    PrToWorkitemTraceabilityAuditorInputSchema.shape,
    async (input) => {
      const result = await prToWorkitemTraceabilityAuditorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "PR to Workitem Traceability Auditor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "dod_and_gate_compliance_verifier",
    "Verifies Definition of Done: automated tests, peer review approvals, SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation (HITL dry_run).",
    DodAndGateComplianceVerifierInputSchema.shape,
    async (input) => {
      const result = await dodAndGateComplianceVerifierHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "DoD and Gate Compliance Verifier",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "release_notes_and_changelog_generator",
    "Synthesizes merged PRs and completed tickets into technical changelogs, ops notes, and customer/citizen-facing release notes (HITL dry_run).",
    ReleaseNotesAndChangelogGeneratorInputSchema.shape,
    async (input) => {
      const result = await releaseNotesAndChangelogGeneratorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Release Notes and Changelog Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "deployment_risk_and_readiness_scorer",
    "Scores release risk by diff size, critical module churn, test coverage delta, and rollback readiness (HITL dry_run).",
    DeploymentRiskAndReadinessScorerInputSchema.shape,
    async (input) => {
      const result = await deploymentRiskAndReadinessScorerHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Deployment Risk and Readiness Scorer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "change_enablement_and_cab_assessor",
    "Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness, blast radius, and backout plans (HITL dry_run).",
    ChangeEnablementAndCabAssessorInputSchema.shape,
    async (input) => {
      const result = await changeEnablementAndCabAssessorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Change Enablement and CAB Assessor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "incident_and_problem_flow_correlator",
    "Correlates production incidents/problems back to backlog technical debt items, root-cause trends, and DORA MTTR/CFR impact (HITL dry_run).",
    IncidentAndProblemFlowCorrelatorInputSchema.shape,
    async (input) => {
      const result = await incidentAndProblemFlowCorrelatorHandler(input, { dryRun: true }, agileDeliveryDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Incident and Problem Flow Correlator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
}
