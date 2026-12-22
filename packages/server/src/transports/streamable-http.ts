// @cadence-os/mcp-server — Streamable HTTP transport (enterprise mode)
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import {
  TraceMetaSchema,
  ArtifactQualityAndComplianceEvaluatorInputSchema,
  HallucinationAndCitationVerifierInputSchema,
} from "@cadence-os/mcp-core";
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

export function createStreamableHttpServer() {
  const server = new McpServer({
    name: "@cadence-os/mcp-server",
    version: "0.1.0",
  });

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
                  transport: "streamable-http",
                  server: "@cadence-os/mcp-server",
                  version: "0.1.0",
                  modules: [
                    "artifact_quality_and_compliance_evaluator",
                    "hallucination_and_citation_verifier",
                  ],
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

  // Shared Module 16 deps (CLI mode: zero-dependency local audit logger).
  const auditLogger = new AuditLogger();
  const CLI_ACTOR = "cli-local";

  const evalsDeps: SkillsEvalsDeps = {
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

  // Module 16: artifact_quality_and_compliance_evaluator (HITL dry_run + audit logging)
  registerTool(server,
    "artifact_quality_and_compliance_evaluator",
    "Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists (HITL dry_run).",
    ArtifactQualityAndComplianceEvaluatorInputSchema.shape,
    async (input) => {
      const result = await artifactQualityAndComplianceEvaluatorHandler(input, { dryRun: true }, evalsDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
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

  // Module 16: hallucination_and_citation_verifier (HITL dry_run + audit logging)
  registerTool(server,
    "hallucination_and_citation_verifier",
    "Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims (HITL dry_run).",
    HallucinationAndCitationVerifierInputSchema.shape,
    async (input) => {
      const result = await hallucinationAndCitationVerifierHandler(input, { dryRun: true }, evalsDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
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

  return { server };
}
