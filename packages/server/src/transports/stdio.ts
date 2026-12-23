// @cadence-os/mcp-server — stdio transport (CLI mode)
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  ToolResponseSchema,
  TraceMetaSchema,
  type HitlGuard,
  KnowledgeBaseIngestorInputSchema,
  PrecedentAndClauseRetrieverInputSchema,
  ProjectMemoryManagerInputSchema,
  DiagramAndWhiteboardGeneratorInputSchema,
  DocumentExporterInputSchema,
} from "@cadence-os/mcp-core";
import {
  JsonVectorStore,
  HashEmbedder,
  HybridRetriever,
  EpisodicMemoryStore,
} from "@cadence-os/mcp-rag";
import {
  DiagramAndWhiteboardGeneratorDeps,
  DiagramAndWhiteboardGeneratorInput,
  DocumentExporterDeps,
} from "@cadence-os/mcp-exporters";
import { type SkillsCommercialDeps } from "@cadence-os/mcp-skills-commercial";
import { type SkillsRoadmapsVsmDeps } from "@cadence-os/mcp-skills-roadmaps-vsm";
import { type SkillsAgileDeliveryDeps } from "@cadence-os/mcp-skills-agile-delivery";
import { type SkillsMetricsReportingDeps } from "@cadence-os/mcp-skills-metrics-reporting";
import { type SkillsEvalsDeps } from "@cadence-os/mcp-skills-evals";
import { createAdaptersFromEnv, type WorkTrackerPort } from "@cadence-os/mcp-adapters";
import { AuditLogger } from "../security/audit-log.js";
import { registerTool } from "../lib/register-tool.js";
import { registerCommercialTools } from "../tools/register-commercial.js";
import { registerGovernanceTools } from "../tools/register-governance.js";
import { registerAgileTools } from "../tools/register-agile.js";
import { registerMetricsTools } from "../tools/register-metrics.js";
import { registerAdapterTools } from "../tools/register-adapters.js";
import { registerExporterTools } from "../tools/register-exporters.js";

// Shared deps interface passed to each domain registration helper.
interface ServerDeps {
  server: McpServer;
  auditLogger: AuditLogger;
  actorId: string;
  ragStore: JsonVectorStore;
  ragEmbedder: HashEmbedder;
  ragRetriever: HybridRetriever;
  ragMemory: EpisodicMemoryStore;
  trackerAdapters: Map<string, WorkTrackerPort>;
  skillsCommercialDeps: SkillsCommercialDeps;
  roadmapsVsmDeps: SkillsRoadmapsVsmDeps;
  agileDeliveryDeps: SkillsAgileDeliveryDeps;
  metricsReportingDeps: SkillsMetricsReportingDeps;
  evalsDeps: SkillsEvalsDeps;
  diagramDeps: DiagramAndWhiteboardGeneratorDeps;
  docExporterDeps: DocumentExporterDeps;
}

export async function createStdioServer() {
  const server = new McpServer({
    name: "@cadence-os/mcp-server",
    version: "0.1.0",
  });

  // Register a base "capabilities" tool so hosts can discover server metadata
  registerTool(server,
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
                    "tracker_list_active_connectors",
                    "tracker_query_work_items",
                    "tracker_sync_work_items",
                    "tracker_post_status_comment",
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
    },
    {
      annotations: {
        title: "CadenceOS Capabilities",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Shared stores for Module 15 RAG tools (CLI mode: zero-dependency local).
  const ragStore = new JsonVectorStore();
  const ragEmbedder = new HashEmbedder();
  const ragRetriever = new HybridRetriever(ragStore, ragEmbedder);
  const ragMemory = new EpisodicMemoryStore();
  const auditLogger = new AuditLogger();
  const CLI_ACTOR = "cli-local";

  const skillsCommercialDeps: SkillsCommercialDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

  const roadmapsVsmDeps: SkillsRoadmapsVsmDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

  const agileDeliveryDeps: SkillsAgileDeliveryDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

  // Environment-driven tracker adapters (live when credentials are set,
  // MockSandbox fallback otherwise). Instantiated once per server process.
  const trackerAdapters = createAdaptersFromEnv(process.env, {
    workspaceId: process.env.CADENCE_WORKSPACE_ID ?? "local-dev",
    actorId: CLI_ACTOR,
    auditLogger,
  });

  const metricsReportingDeps: SkillsMetricsReportingDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

  const evalsDeps: SkillsEvalsDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

  // Delegate domain tool registration to focused helper modules.
  registerCommercialTools({ server, skillsCommercialDeps, actorId: CLI_ACTOR });
  registerGovernanceTools({ server, skillsCommercialDeps, actorId: CLI_ACTOR });
  registerAgileTools({ server, roadmapsVsmDeps, agileDeliveryDeps, actorId: CLI_ACTOR });
  registerMetricsTools({ server, metricsReportingDeps, actorId: CLI_ACTOR });
  registerAdapterTools({ server, trackerAdapters, actorId: CLI_ACTOR });
  registerExporterTools({
    server,
    ragStore,
    ragEmbedder,
    ragRetriever,
    ragMemory,
    auditLogger,
    actorId: CLI_ACTOR,
    diagramDeps: {} as DiagramAndWhiteboardGeneratorDeps,
    docExporterDeps: { auditLogger, actorId: CLI_ACTOR } as DocumentExporterDeps,
    evalsDeps,
  });

  // Keep stdin flowing so Node.js 24 does not exit the event loop before
  // mcp-proxy (or any non-TTY stdin source) sends the MCP initialize message.
  // Without this, stdin starts paused and the process can exit with code 1
  // before the handshake completes.
  process.stdin.resume();

  const transport = new StdioServerTransport();
  await server.connect(transport);
  return { server, transport };
}
