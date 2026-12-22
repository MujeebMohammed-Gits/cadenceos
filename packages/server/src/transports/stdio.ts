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
  RfpTenderDeconstructorInputSchema,
  ComplianceBidMatrixInputSchema,
  WbsEffortEstimatorInputSchema,
  SowContractGeneratorInputSchema,
  ChangeRequestImpactAnalyzerInputSchema,
  ProjectTeamCharterGeneratorInputSchema,
  GovernanceComplianceAuditorInputSchema,
  RaidDecisionLogManagerInputSchema,
  StakeholderCommsPlannerInputSchema,
  RatecardResourceCostModelerInputSchema,
  BudgetEvmControllerInputSchema,
  FundingMilestoneBillingPlannerInputSchema,
  CostOfDelayRoiCalculatorInputSchema,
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
  FlowMetricsEngineInputSchema,
  MonteCarloDeliveryForecasterInputSchema,
  DoraAndDevopsMetricsAggregatorInputSchema,
  ExecutiveSteeringReportGeneratorInputSchema,
  QbrAndPortfolioRollupSynthesizerInputSchema,
  RetroEvidenceAndSentimentGathererInputSchema,
  RetroActionAccountabilityTrackerInputSchema,
  ArtifactQualityAndComplianceEvaluatorInputSchema,
  HallucinationAndCitationVerifierInputSchema,
} from "@cadence-os/mcp-core";
import {
  JsonVectorStore,
  HashEmbedder,
  HybridRetriever,
  EpisodicMemoryStore,
  knowledgeBaseIngestorHandler,
  type KnowledgeBaseIngestorDeps,
  precedentAndClauseRetrieverHandler,
  type PrecedentAndClauseRetrieverDeps,
  projectMemoryManagerHandler,
  type ProjectMemoryManagerDeps,
} from "@cadence-os/mcp-rag";
import {
  generateDiagram,
  type DiagramAndWhiteboardGeneratorDeps,
  type DiagramAndWhiteboardGeneratorInput,
  documentExporterHandler,
  type DocumentExporterDeps,
} from "@cadence-os/mcp-exporters";
import {
  rfpTenderDeconstructorHandler,
  complianceBidMatrixHandler,
  wbsEffortEstimatorHandler,
  sowContractGeneratorHandler,
  changeRequestImpactAnalyzerHandler,
  projectTeamCharterHandler,
  governanceComplianceAuditorHandler,
  raidDecisionLogManagerHandler,
  stakeholderCommsPlannerHandler,
  ratecardResourceCostModelerHandler,
  budgetEvmControllerHandler,
  fundingMilestoneBillingPlannerHandler,
  costOfDelayRoiCalculatorHandler,
  type SkillsCommercialDeps,
} from "@cadence-os/mcp-skills-commercial";
import {
  productRoadmapBuilderHandler,
  teamArtRoadmapPlannerHandler,
  masterProjectPlannerHandler,
  valueStreamMapperHandler,
  bottleneckAndWasteAnalyzerHandler,
  flowEfficiencyOptimizerHandler,
  type SkillsRoadmapsVsmDeps,
} from "@cadence-os/mcp-skills-roadmaps-vsm";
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
  flowMetricsEngineHandler,
  monteCarloDeliveryForecasterHandler,
  doraAndDevopsMetricsAggregatorHandler,
  executiveSteeringReportGeneratorHandler,
  qbrAndPortfolioRollupSynthesizerHandler,
  retroEvidenceAndSentimentGathererHandler,
  retroActionAccountabilityTrackerHandler,
  type SkillsMetricsReportingDeps,
} from "@cadence-os/mcp-skills-metrics-reporting";
import {
  artifactQualityAndComplianceEvaluatorHandler,
  hallucinationAndCitationVerifierHandler,
  type SkillsEvalsDeps,
} from "@cadence-os/mcp-skills-evals";
import {
  createAdaptersFromEnv,
  listActiveConnectors,
  type WorkTrackerPort,
} from "@cadence-os/mcp-adapters";
import { AuditLogger } from "../security/audit-log.js";
import { registerTool } from "../lib/register-tool.js";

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

  const ragIngestorDeps: KnowledgeBaseIngestorDeps = {
    store: ragStore,
    embedder: ragEmbedder,
    auditLogger,
    actorId: CLI_ACTOR,
  };
  const ragRetrieverDeps: PrecedentAndClauseRetrieverDeps = {
    retriever: ragRetriever,
  };
  const ragMemoryDeps: ProjectMemoryManagerDeps = {
    memoryStore: ragMemory,
    auditLogger,
    actorId: CLI_ACTOR,
  };

  // Module 14 & 16 deps (CLI mode: zero-dependency local exporters).
  const diagramDeps: DiagramAndWhiteboardGeneratorDeps = {};
  const docExporterDeps: DocumentExporterDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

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

  // Module 15: knowledge_base_ingestor
  registerTool(server,
    "knowledge_base_ingestor",
    "Ingests delivery knowledge documents into the RAG index with citation preservation (HITL dry_run).",
    KnowledgeBaseIngestorInputSchema.shape,
    async (input) => {
      const result = await knowledgeBaseIngestorHandler(
        input,
        { dryRun: true },
        ragIngestorDeps,
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Knowledge Base Ingestor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 15: precedent_and_clause_retriever (read-only)
  registerTool(server,
    "precedent_and_clause_retriever",
    "Retrieves precedents and clauses via hybrid BM25+vector search with citations.",
    PrecedentAndClauseRetrieverInputSchema.shape,
    async (input) => {
      const result = await precedentAndClauseRetrieverHandler(input, {
        retriever: ragRetriever,
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Precedent and Clause Retriever",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 15: project_memory_manager
  registerTool(server,
    "project_memory_manager",
    "Stores cross-sprint project memory decisions with recency-weighted retrieval (HITL dry_run).",
    ProjectMemoryManagerInputSchema.shape,
    async (input) => {
      const result = await projectMemoryManagerHandler(
        input,
        { dryRun: true },
        ragMemoryDeps,
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Project Memory Manager",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 14: diagram_and_whiteboard_generator (read-only)
  registerTool(server,
    "diagram_and_whiteboard_generator",
    "Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.",
    DiagramAndWhiteboardGeneratorInputSchema.shape,
    async (input) => {
      const result = await generateDiagram(input as DiagramAndWhiteboardGeneratorInput);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Diagram and Whiteboard Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 16: document_exporter (HITL dry_run + audit logging for local file writes)
  registerTool(server,
    "document_exporter",
    "Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.",
    DocumentExporterInputSchema.shape,
    async (input) => {
      const result = await documentExporterHandler(input, { dryRun: true }, docExporterDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Document Exporter",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 1: Commercial, Bidding & Pre-Sales
  registerTool(server,
    "rfp_tender_deconstructor",
    "Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text (HITL dry_run).",
    RfpTenderDeconstructorInputSchema.shape,
    async (input) => {
      const result = await rfpTenderDeconstructorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "RFP Tender Deconstructor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "compliance_and_bid_matrix_builder",
    "Maps RFP requirements to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation (HITL dry_run).",
    ComplianceBidMatrixInputSchema.shape,
    async (input) => {
      const result = await complianceBidMatrixHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Compliance and Bid Matrix Builder",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "wbs_and_effort_estimator",
    "Bottom-up WBS with three-point PERT effort, standard deviation and P50/P85/P95 confidence intervals (HITL dry_run).",
    WbsEffortEstimatorInputSchema.shape,
    async (input) => {
      const result = await wbsEffortEstimatorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "WBS and Effort Estimator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "sow_and_contract_generator",
    "Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control (HITL dry_run).",
    SowContractGeneratorInputSchema.shape,
    async (input) => {
      const result = await sowContractGeneratorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "SOW and Contract Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "change_request_impact_analyzer",
    "Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost (HITL dry_run).",
    ChangeRequestImpactAnalyzerInputSchema.shape,
    async (input) => {
      const result = await changeRequestImpactAnalyzerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Change Request Impact Analyzer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 2: Governance, Public Sector, Compliance
  registerTool(server,
    "project_and_team_charter_generator",
    "Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix (HITL dry_run).",
    ProjectTeamCharterGeneratorInputSchema.shape,
    async (input) => {
      const result = await projectTeamCharterHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Project and Team Charter Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "governance_and_compliance_auditor",
    "Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA (HITL dry_run).",
    GovernanceComplianceAuditorInputSchema.shape,
    async (input) => {
      const result = await governanceComplianceAuditorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Governance and Compliance Auditor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "raid_and_decision_log_manager",
    "RAID log with probability × impact scoring, mitigation playbooks and ADR list (HITL dry_run).",
    RaidDecisionLogManagerInputSchema.shape,
    async (input) => {
      const result = await raidDecisionLogManagerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "RAID and Decision Log Manager",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "stakeholder_and_comms_planner",
    "Power/Interest matrix and communication cadence plan with RACI overlap flags (HITL dry_run).",
    StakeholderCommsPlannerInputSchema.shape,
    async (input) => {
      const result = await stakeholderCommsPlannerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Stakeholder and Comms Planner",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 3: Financials, Project Costs, Margin & Funding
  registerTool(server,
    "ratecard_and_resource_cost_modeler",
    "Blended rate, role cost model, monthly burn and gross-margin quote (HITL dry_run).",
    RatecardResourceCostModelerInputSchema.shape,
    async (input) => {
      const result = await ratecardResourceCostModelerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Ratecard and Resource Cost Modeler",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "budget_and_evm_controller",
    "Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status (HITL dry_run).",
    BudgetEvmControllerInputSchema.shape,
    async (input) => {
      const result = await budgetEvmControllerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Budget and EVM Controller",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "funding_and_milestone_billing_planner",
    "CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls (HITL dry_run).",
    FundingMilestoneBillingPlannerInputSchema.shape,
    async (input) => {
      const result = await fundingMilestoneBillingPlannerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Funding and Milestone Billing Planner",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "cost_of_delay_and_roi_calculator",
    "WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator (HITL dry_run).",
    CostOfDelayRoiCalculatorInputSchema.shape,
    async (input) => {
      const result = await costOfDelayRoiCalculatorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Cost of Delay and ROI Calculator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 4: Product Strategy, Roadmaps & Master Project Planner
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

  // Module 5: Value Stream Management & Lean Flow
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

  // Module 6: Backlog Engineering & Product Discovery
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

  // Module 7: Sprint / PI Planning & Estimation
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

  // Module 8: Agile Execution & Daily Flow Operations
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

  // Module 9: Quality, Security, Compliance & Release Readiness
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

  // Module 10: ITIL 4 & ServiceOps Bridge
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

  // Module 11: Metrics, Monte Carlo Forecasting & DORA
  registerTool(server,
    "flow_metrics_engine",
    "Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP count, Flow Efficiency, and Aging WIP (HITL dry_run).",
    FlowMetricsEngineInputSchema.shape,
    async (input) => {
      const result = await flowMetricsEngineHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Flow Metrics Engine",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "monte_carlo_delivery_forecaster",
    "Runs seeded 10,000-trial throughput simulations for completion-date and throughput forecasting with cold-start fallback (HITL dry_run).",
    MonteCarloDeliveryForecasterInputSchema.shape,
    async (input) => {
      const result = await monteCarloDeliveryForecasterHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Monte Carlo Delivery Forecaster",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "dora_and_devops_metrics_aggregator",
    "Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR and DORA Elite/High/Medium/Low tier (HITL dry_run).",
    DoraAndDevopsMetricsAggregatorInputSchema.shape,
    async (input) => {
      const result = await doraAndDevopsMetricsAggregatorHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "DORA and DevOps Metrics Aggregator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 12: Executive Delivery Reporting & Portfolio Governance
  registerTool(server,
    "executive_steering_report_generator",
    "Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status, PRINCE2 Highlight Report, milestone burnup, EVM health, Top RAIDs and Decisions Needed (HITL dry_run).",
    ExecutiveSteeringReportGeneratorInputSchema.shape,
    async (input) => {
      const result = await executiveSteeringReportGeneratorHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Executive Steering Report Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "qbr_and_portfolio_rollup_synthesizer",
    "Aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn into QBR / Portfolio rollups (HITL dry_run).",
    QbrAndPortfolioRollupSynthesizerInputSchema.shape,
    async (input) => {
      const result = await qbrAndPortfolioRollupSynthesizerHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "QBR and Portfolio Rollup Synthesizer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 13: Retrospectives & Continuous Improvement
  registerTool(server,
    "retro_evidence_and_sentiment_gatherer",
    "Synthesizes objective sprint evidence into structured prompts for 4Ls, Sailboat, Starfish and Mad/Sad/Glad retrospectives (HITL dry_run).",
    RetroEvidenceAndSentimentGathererInputSchema.shape,
    async (input) => {
      const result = await retroEvidenceAndSentimentGathererHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Retro Evidence and Sentiment Gatherer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "retro_action_accountability_tracker",
    "Tracks retrospective improvement commitments across sprints and measures subsequent flow/DORA improvement (HITL dry_run).",
    RetroActionAccountabilityTrackerInputSchema.shape,
    async (input) => {
      const result = await retroActionAccountabilityTrackerHandler(input, { dryRun: true }, metricsReportingDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Retro Action Accountability Tracker",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 16: Agent Evaluation, Guardrails & Self-Audit
  registerTool(server,
    "artifact_quality_and_compliance_evaluator",
    "Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists (HITL dry_run).",
    ArtifactQualityAndComplianceEvaluatorInputSchema.shape,
    async (input) => {
      const result = await artifactQualityAndComplianceEvaluatorHandler(input, { dryRun: true }, evalsDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Artifact Quality and Compliance Evaluator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "hallucination_and_citation_verifier",
    "Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims (HITL dry_run).",
    HallucinationAndCitationVerifierInputSchema.shape,
    async (input) => {
      const result = await hallucinationAndCitationVerifierHandler(input, { dryRun: true }, evalsDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Hallucination and Citation Verifier",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // --- Tracker bridge tools (Jira / Azure DevOps / GitHub / Asana / Custom) ---
  registerTool(server,
    "tracker_list_active_connectors",
    "Lists which tracker adapters are configured and ready (Jira, Azure DevOps, GitHub, Asana, custom connectors, or MockSandbox fallback). Read-only.",
    {},
    async () => {
      const info = listActiveConnectors(trackerAdapters);
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, connectors: info }, null, 2) }],
      };
    },
    {
      annotations: {
        title: "List Active Tracker Connectors",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  registerTool(server,
    "tracker_query_work_items",
    "Queries live issues/PRs/work items from Jira (JQL), Azure DevOps (WIQL), GitHub (issues), Asana (tasks), or custom endpoints. Read-only: no state changes.",
    z.object({
      tracker: z.string().describe("Tracker name (jira, azure-devops, github, asana, or custom:<spec>)"),
      query: z.string().optional().describe("JQL / WIQL / search term / custom endpoint id"),
      maxResults: z.number().optional().describe("Max results to return"),
    }).shape,
    async (input) => {
      const params = input as { tracker?: string; query?: string; maxResults?: number };
      const tracker = trackerAdapters.get(params.tracker!);
      if (!tracker) {
        return {
          content: [{ type: "text", text: JSON.stringify({ ok: false, error: `Tracker not configured: ${params.tracker}` }) }],
        };
      }
      const result = await tracker.queryWorkItems({
        tracker: params.tracker!,
        query: params.query,
        maxResults: params.maxResults,
      });
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, result }, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Query Tracker Work Items",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      }
    }
  );

  registerTool(server,
    "tracker_sync_work_items",
    "Creates/updates/transitions/deletes live tickets across Jira, Azure DevOps, GitHub, Asana, or custom connectors. HITL-guarded: dryRun: true default issues a single-use confirmationToken + idempotencyKey; confirmed writes require both and are logged to AuditLogger (SHA-256 hash chain).",
    z.object({
      tracker: z.string().describe("Tracker name"),
      operation: z.enum(["create", "update", "transition", "delete"]).describe("Mutation type"),
      itemId: z.string().optional().describe("Target item id (for update/transition/delete)"),
      payload: z.record(z.string(), z.unknown()).describe("Create/update payload"),
      dryRun: z.boolean().optional().describe("Dry run preview (default true)"),
      confirmationToken: z.string().optional().describe("Confirmation token from dry-run preview"),
      idempotencyKey: z.string().optional().describe("Idempotency key from dry-run preview"),
    }).shape,
    async (input) => {
      const params = input as { tracker?: string; operation?: string; itemId?: string; payload?: Record<string, unknown>; dryRun?: boolean; confirmationToken?: string; idempotencyKey?: string };
      const tracker = trackerAdapters.get(params.tracker!);
      if (!tracker) {
        return {
          content: [{ type: "text", text: JSON.stringify({ ok: false, error: `Tracker not configured: ${params.tracker}` }) }],
        };
      }
      const guard: { dryRun: boolean; confirmationToken?: string; idempotencyKey?: string } = {
        dryRun: params.dryRun ?? true,
        confirmationToken: params.confirmationToken,
        idempotencyKey: params.idempotencyKey,
      };
      const result = await tracker.syncWorkItems(
        { tracker: params.tracker!, operation: params.operation as any, itemId: params.itemId, payload: params.payload ?? {} },
        guard,
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, result }, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Sync Tracker Work Items",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      }
    }
  );

  registerTool(server,
    "tracker_post_status_comment",
    "Posts a comment back to a ticket/PR (standup summary, CAB readiness, DoD audit). HITL-guarded: dryRun: true default.",
    z.object({
      tracker: z.string().describe("Tracker name"),
      itemId: z.string().describe("Ticket/PR id to comment on"),
      comment: z.string().describe("Comment body to post"),
      dryRun: z.boolean().optional().describe("Dry run preview (default true)"),
      confirmationToken: z.string().optional().describe("Confirmation token from dry-run preview"),
      idempotencyKey: z.string().optional().describe("Idempotency key from dry-run preview"),
    }).shape,
    async (input) => {
      const params = input as { tracker?: string; itemId?: string; comment?: string; dryRun?: boolean; confirmationToken?: string; idempotencyKey?: string };
      const tracker = trackerAdapters.get(params.tracker!);
      if (!tracker) {
        return {
          content: [{ type: "text", text: JSON.stringify({ ok: false, error: `Tracker not configured: ${params.tracker}` }) }],
        };
      }
      const guard: { dryRun: boolean; confirmationToken?: string; idempotencyKey?: string } = {
        dryRun: params.dryRun ?? true,
        confirmationToken: params.confirmationToken,
        idempotencyKey: params.idempotencyKey,
      };
      const result = await tracker.postStatusComment(
        { tracker: params.tracker!, itemId: params.itemId!, comment: params.comment! },
        guard,
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ ok: true, result }, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Post Tracker Status Comment",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      }
    }
  );

  // Keep stdin flowing so Node.js 24 does not exit the event loop before
  // mcp-proxy (or any non-TTY stdin source) sends the MCP initialize message.
  // Without this, stdin starts paused and the process can exit with code 1
  // before the handshake completes.
  process.stdin.resume();

  const transport = new StdioServerTransport();
  await server.connect(transport);
  return { server, transport };
}
