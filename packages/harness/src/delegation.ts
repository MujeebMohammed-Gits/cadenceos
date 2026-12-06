// @cadence-os/mcp-harness — Sub-agent role delegation with context isolation
import { z } from "zod";

export const DeliveryPersonaSchema = z.enum([
  "bid-manager",
  "gds-assessor",
  "delivery-director",
  "scrum-master",
  "release-manager",
  "finops-controller",
]);
export type DeliveryPersona = z.infer<typeof DeliveryPersonaSchema>;

const PERSONA_DEFAULTS: Record<DeliveryPersona, string[]> = {
  "bid-manager": [
    "rfp_tender_deconstructor",
    "compliance_and_bid_matrix_builder",
    "wbs_and_effort_estimator",
    "sow_and_contract_generator",
    "change_request_impact_analyzer",
  ],
  "gds-assessor": [
    "project_and_team_charter_generator",
    "governance_and_compliance_auditor",
    "raid_and_decision_log_manager",
    "stakeholder_and_comms_planner",
  ],
  "delivery-director": [
    "project_and_team_charter_generator",
    "governance_and_compliance_auditor",
    "raid_and_decision_log_manager",
    "executive_steering_report_generator",
    "qbr_and_portfolio_rollup_synthesizer",
  ],
  "scrum-master": [
    "team_capacity_and_roster_calculator",
    "velocity_and_predictability_analyzer",
    "story_point_and_complexity_calibrator",
    "sprint_and_pi_plan_synthesizer",
    "daily_standup_and_async_check_in_synthesizer",
    "aging_wip_and_blocker_detector",
    "scope_creep_and_churn_guard",
    "retro_evidence_and_sentiment_gatherer",
    "retro_action_accountability_tracker",
  ],
  "release-manager": [
    "dod_and_gate_compliance_verifier",
    "release_notes_and_changelog_generator",
    "deployment_risk_and_readiness_scorer",
    "change_enablement_and_cab_assessor",
  ],
  "finops-controller": [
    "ratecard_and_resource_cost_modeler",
    "budget_and_evm_controller",
    "funding_and_milestone_billing_planner",
    "cost_of_delay_and_roi_calculator",
    "flow_metrics_engine",
    "dora_and_devops_metrics_aggregator",
  ],
};

export interface DelegationContext {
  workspaceId: string;
  actorId: string;
  persona: DeliveryPersona;
  allowedTools: string[];
}

export class DeliveryPersonaDelegator {
  private permissions: Map<DeliveryPersona, Set<string>> = new Map();

  constructor() {
    for (const [persona, tools] of Object.entries(PERSONA_DEFAULTS)) {
      this.permissions.set(persona as DeliveryPersona, new Set(tools));
    }
  }

  delegate(persona: DeliveryPersona, context: {
    workspaceId: string;
    actorId: string;
  }): DelegationContext {
    const allowedTools = this.permissions.get(persona) ?? new Set();
    return {
      workspaceId: context.workspaceId,
      actorId: context.actorId,
      persona,
      allowedTools: Array.from(allowedTools),
    };
  }

  canUseTool(delegation: DelegationContext, toolName: string): boolean {
    return this.permissions.get(delegation.persona)?.has(toolName) ?? false;
  }

  addToolPermission(persona: DeliveryPersona, toolName: string): void {
    const set = this.permissions.get(persona);
    if (set) set.add(toolName);
  }

  removeToolPermission(persona: DeliveryPersona, toolName: string): void {
    const set = this.permissions.get(persona);
    if (set) set.delete(toolName);
  }
}
