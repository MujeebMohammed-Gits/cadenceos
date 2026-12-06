// @cadence-os/mcp-server — Role-Based Access Control
import { z } from "zod";

export const RBACContextSchema = z.object({
  actorId: z.string().uuid(),
  role: z.enum(["viewer", "editor", "admin", "owner"]),
  workspaceId: z.string().uuid(),
});

export type RBACContext = z.infer<typeof RBACContextSchema>;

const ROLE_RANK: Record<string, number> = {
  viewer: 0,
  editor: 1,
  admin: 2,
  owner: 3,
};

const TOOL_ROLE_REQUIREMENTS: Record<string, string> = {
  cadenceos_capabilities: "viewer",
  rfp_tender_deconstructor: "viewer",
  compliance_and_bid_matrix_builder: "viewer",
  wbs_and_effort_estimator: "viewer",
  change_request_impact_analyzer: "viewer",
  project_and_team_charter_generator: "viewer",
  governance_and_compliance_auditor: "viewer",
  raid_and_decision_log_manager: "viewer",
  stakeholder_and_comms_planner: "viewer",
  ratecard_and_resource_cost_modeler: "viewer",
  budget_and_evm_controller: "viewer",
  cost_of_delay_and_roi_calculator: "viewer",
  product_roadmap_builder: "viewer",
  team_and_art_roadmap_planner: "viewer",
  master_project_planner: "viewer",
  value_stream_mapper: "viewer",
  bottleneck_and_waste_analyzer: "viewer",
  flow_efficiency_optimizer: "viewer",
  epic_and_story_decomposer: "viewer",
  acceptance_criteria_and_bdd_writer: "viewer",
  backlog_hygiene_and_readiness_auditor: "viewer",
  team_capacity_and_roster_calculator: "viewer",
  velocity_and_predictability_analyzer: "viewer",
  story_point_and_complexity_calibrator: "viewer",
  sprint_and_pi_plan_synthesizer: "viewer",
  daily_standup_and_async_check_in_synthesizer: "viewer",
  aging_wip_and_blocker_detector: "viewer",
  scope_creep_and_churn_guard: "viewer",
  pr_to_workitem_traceability_auditor: "viewer",
  dod_and_gate_compliance_verifier: "viewer",
  release_notes_and_changelog_generator: "viewer",
  deployment_risk_and_readiness_scorer: "viewer",
  change_enablement_and_cab_assessor: "viewer",
  incident_and_problem_flow_correlator: "viewer",
  flow_metrics_engine: "viewer",
  monte_carlo_delivery_forecaster: "viewer",
  dora_and_devops_metrics_aggregator: "viewer",
  executive_steering_report_generator: "viewer",
  qbr_and_portfolio_rollup_synthesizer: "viewer",
  retro_evidence_and_sentiment_gatherer: "viewer",
  retro_action_accountability_tracker: "viewer",
  diagram_and_whiteboard_generator: "viewer",
  knowledge_base_ingestor: "viewer",
  precedent_and_clause_retriever: "viewer",
  project_memory_manager: "viewer",
  artifact_quality_and_compliance_evaluator: "viewer",
  hallucination_and_citation_verifier: "viewer",
  sow_and_contract_generator: "admin",
  funding_and_milestone_billing_planner: "admin",
};

export function authorize(
  toolName: string,
  context: RBACContext
): { allowed: boolean; requiredRole: string; reason?: string } {
  const required = TOOL_ROLE_REQUIREMENTS[toolName] ?? "viewer";
  const userRank = ROLE_RANK[context.role] ?? 0;
  const requiredRank = ROLE_RANK[required] ?? 0;

  if (userRank < requiredRank) {
    return {
      allowed: false,
      requiredRole: required,
      reason: `Role "${context.role}" insufficient for "${toolName}" (requires "${required}")`,
    };
  }

  return { allowed: true, requiredRole: required };
}
