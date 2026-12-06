// @cadence-os/mcp-server — stdio transport (CLI mode)
import { McpServer } from "@modelcontextprotocol/sdk";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";
import { z } from "zod";
import { ToolResponseSchema, TraceMetaSchema } from "@cadence-os/mcp-core";

export async function createStdioServer() {
  const server = new McpServer({
    name: "@cadence-os/mcp-server",
    version: "0.1.0",
  });

  // Register a base "capabilities" tool so hosts can discover server metadata
  server.tool(
    "cadenceos_capabilities",
    "Returns CadenceOS server capabilities, transport mode, and supported modules.",
    {},
    async () => {
      const meta: z.infer<typeof TraceMetaSchema> = {
        tool: "cadenceos_capabilities",
        version: "0.1.0",
        traceId: crypto.randomUUID(),
        dryRun: true,
        tokensUsed: 0,
      };
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                data: {
                  transport: "stdio",
                  server: "@cadence-os/mcp-server",
                  version: "0.1.0",
                  modules: [
                    "rfp_tender_deconstructor",
                    "compliance_and_bid_matrix_builder",
                    "wbs_and_effort_estimator",
                    "sow_and_contract_generator",
                    "change_request_impact_analyzer",
                    "project_and_team_charter_generator",
                    "governance_and_compliance_auditor",
                    "raid_and_decision_log_manager",
                    "stakeholder_and_comms_planner",
                    "ratecard_and_resource_cost_modeler",
                    "budget_and_evm_controller",
                    "funding_and_milestone_billing_planner",
                    "cost_of_delay_and_roi_calculator",
                    "product_roadmap_builder",
                    "team_and_art_roadmap_planner",
                    "master_project_planner",
                    "value_stream_mapper",
                    "bottleneck_and_waste_analyzer",
                    "flow_efficiency_optimizer",
                    "epic_and_story_decomposer",
                    "acceptance_criteria_and_bdd_writer",
                    "backlog_hygiene_and_readiness_auditor",
                    "team_capacity_and_roster_calculator",
                    "velocity_and_predictability_analyzer",
                    "story_point_and_complexity_calibrator",
                    "sprint_and_pi_plan_synthesizer",
                    "daily_standup_and_async_check_in_synthesizer",
                    "aging_wip_and_blocker_detector",
                    "scope_creep_and_churn_guard",
                    "pr_to_workitem_traceability_auditor",
                    "dod_and_gate_compliance_verifier",
                    "release_notes_and_changelog_generator",
                    "deployment_risk_and_readiness_scorer",
                    "change_enablement_and_cab_assessor",
                    "incident_and_problem_flow_correlator",
                    "flow_metrics_engine",
                    "monte_carlo_delivery_forecaster",
                    "dora_and_devops_metrics_aggregator",
                    "executive_steering_report_generator",
                    "qbr_and_portfolio_rollup_synthesizer",
                    "retro_evidence_and_sentiment_gatherer",
                    "retro_action_accountability_tracker",
                    "diagram_and_whiteboard_generator",
                    "knowledge_base_ingestor",
                    "precedent_and_clause_retriever",
                    "project_memory_manager",
                    "artifact_quality_and_compliance_evaluator",
                    "hallucination_and_citation_verifier",
                  ],
                  hitlDefault: "dry_run=true",
                  features: ["delivery-profile", "hitl-guard", "audit-log", "tenant-isolation"],
                },
                meta,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  return { server, transport };
}
