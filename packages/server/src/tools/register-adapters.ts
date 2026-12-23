// @cadence-os/mcp-server — register-adapters
//
// Domain-grouped tool registration for the tracker bridge (Jira / Azure DevOps /
// GitHub / Asana / custom connectors).
//
// Registers:
//   tracker_list_active_connectors, tracker_query_work_items,
//   tracker_sync_work_items, tracker_post_status_comment
//
// Each tool follows the shared HITL dry_run + AuditLogger contract and is
// registered via the project's `registerTool` helper so `tsc -b` heap usage
// stays bounded across the ~100-tool server.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { WorkTrackerPort } from "@cadence-os/mcp-adapters";
import { registerTool } from "../lib/register-tool.js";

export interface AdaptersDeps {
  server: McpServer;
  trackerAdapters: Map<string, WorkTrackerPort>;
  actorId: string;
}

export function registerAdapterTools(deps: AdaptersDeps): void {
  const { server, trackerAdapters, actorId } = deps;

  // --- Tracker bridge tools ---
  registerTool(server,
    "tracker_list_active_connectors",
    "Lists which tracker adapters are configured and ready (Jira, Azure DevOps, GitHub, Asana, custom connectors, or MockSandbox fallback). Read-only.",
    {},
    async () => {
      const info = Array.from(trackerAdapters.entries()).map(([name, adapter]) => ({
        name,
        type: adapter.type,
        configured: true,
      }));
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
}
