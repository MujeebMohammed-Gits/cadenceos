// @cadence-os/mcp-server — register-metrics
//
// Domain-grouped tool registration for Modules 11–13 (Metrics, Monte Carlo,
// DORA; Executive Delivery Reporting & Portfolio Governance; Retrospectives).
//
// Registers:
//   flow_metrics_engine, monte_carlo_delivery_forecaster,
//   dora_and_devops_metrics_aggregator,
//   executive_steering_report_generator, qbr_and_portfolio_rollup_synthesizer,
//   retro_evidence_and_sentiment_gatherer, retro_action_accountability_tracker
//
// Each tool follows the shared HITL dry_run + AuditLogger contract and is
// registered via the project's `registerTool` helper so `tsc -b` heap usage
// stays bounded across the ~100-tool server.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  FlowMetricsEngineInputSchema,
  MonteCarloDeliveryForecasterInputSchema,
  DoraAndDevopsMetricsAggregatorInputSchema,
  ExecutiveSteeringReportGeneratorInputSchema,
  QbrAndPortfolioRollupSynthesizerInputSchema,
  RetroEvidenceAndSentimentGathererInputSchema,
  RetroActionAccountabilityTrackerInputSchema,
} from "@cadence-os/mcp-core";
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
import { registerTool } from "../lib/register-tool.js";

export interface MetricsDeps {
  server: McpServer;
  metricsReportingDeps: SkillsMetricsReportingDeps;
  actorId: string;
}

export function registerMetricsTools(deps: MetricsDeps): void {
  const { server, metricsReportingDeps, actorId } = deps;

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
}
