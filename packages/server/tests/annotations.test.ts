import { describe, it, expect, afterEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client";
import { z } from "zod";
import { registerTool } from "../src/lib/register-tool.js";
import type { Transport, JSONRPCMessage } from "@modelcontextprotocol/sdk";

// --- In-memory transport pair linking a client and a server -----------------

class MemoryTransport implements Transport {
  sessionId = "test-session";
  private partner: MemoryTransport | null = null;
  onmessage?: (message: JSONRPCMessage) => void;
  onclose?: () => void;
  onerror?: (error: Error) => void;

  link(other: MemoryTransport) {
    this.partner = other;
  }

  async start(): Promise<void> {
    // no-op
  }

  async send(message: JSONRPCMessage): Promise<void> {
    if (!this.partner?.onmessage) throw new Error("transport not linked");
    this.partner.onmessage(message);
  }

  async close(): Promise<void> {
    this.partner = null;
    this.onclose?.();
  }
}

function linkPair(): [MemoryTransport, MemoryTransport] {
  const a = new MemoryTransport();
  const b = new MemoryTransport();
  a.link(b);
  b.link(a);
  return [a, b];
}

// --- Annotation presets (mirroring production transport files) --------------

const readOnlyLocal = {
  title: "Read-only local tool",
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const readOnlyExternal = {
  title: "Read-only external tool",
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

const mutationExternal = {
  title: "External mutation tool",
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

const mutationLocal = {
  title: "Local deterministic tool",
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

// Every tool registered by createStdioServer / createStreamableHttpServer.
// Category keys: "ro-local" | "ro-external" | "mut-external" | "mut-local"
const TOOLS: Array<{ name: string; category: "ro-local" | "ro-external" | "mut-external" | "mut-local"; schema: Record<string, unknown> }> = [
  // Read-only diagnostic & query tools
  { name: "cadenceos_capabilities", category: "ro-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "precedent_and_clause_retriever", category: "ro-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "tracker_list_active_connectors", category: "ro-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "tracker_query_work_items", category: "ro-external", schema: z.object({ input: z.string().optional() }).shape },

  // External tracker mutation tools
  { name: "tracker_sync_work_items", category: "mut-external", schema: z.object({ input: z.string().optional() }).shape },
  { name: "tracker_post_status_comment", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },

  // All remaining deterministic delivery / estimation / audit / diagram / exporter tools
  { name: "knowledge_base_ingestor", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "project_memory_manager", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "diagram_and_whiteboard_generator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "document_exporter", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "rfp_tender_deconstructor", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "compliance_and_bid_matrix_builder", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "wbs_and_effort_estimator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "sow_and_contract_generator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "change_request_impact_analyzer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "project_and_team_charter_generator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "governance_and_compliance_auditor", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "raid_and_decision_log_manager", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "stakeholder_and_comms_planner", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "ratecard_and_resource_cost_modeler", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "budget_and_evm_controller", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "funding_and_milestone_billing_planner", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "cost_of_delay_and_roi_calculator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "product_roadmap_builder", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "team_and_art_roadmap_planner", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "master_project_planner", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "value_stream_mapper", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "bottleneck_and_waste_analyzer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "flow_efficiency_optimizer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "epic_and_story_decomposer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "acceptance_criteria_and_bdd_writer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "backlog_hygiene_and_readiness_auditor", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "team_capacity_and_roster_calculator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "velocity_and_predictability_analyzer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "story_point_and_complexity_calibrator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "sprint_and_pi_plan_synthesizer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "daily_standup_and_async_check_in_synthesizer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "aging_wip_and_blocker_detector", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "scope_creep_and_churn_guard", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "pr_to_workitem_traceability_auditor", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "dod_and_gate_compliance_verifier", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "release_notes_and_changelog_generator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "deployment_risk_and_readiness_scorer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "change_enablement_and_cab_assessor", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "incident_and_problem_flow_correlator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "flow_metrics_engine", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "monte_carlo_delivery_forecaster", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "dora_and_devops_metrics_aggregator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "executive_steering_report_generator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "qbr_and_portfolio_rollup_synthesizer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "retro_evidence_and_sentiment_gatherer", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "retro_action_accountability_tracker", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "artifact_quality_and_compliance_evaluator", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
  { name: "hallucination_and_citation_verifier", category: "mut-local", schema: z.object({ input: z.string().optional() }).shape },
];

function annotationsFor(category: TOOLS[number]["category"]) {
  switch (category) {
    case "ro-local": return readOnlyLocal;
    case "ro-external": return readOnlyExternal;
    case "mut-external": return mutationExternal;
    case "mut-local": return mutationLocal;
  }
}

describe("MCP tool annotations (tools/list)", () => {
  let serverTransports: MemoryTransport[] = [];
  let clientTransports: MemoryTransport[] = [];

  afterEach(async () => {
    await Promise.all([...serverTransports, ...clientTransports].map((t) => t.close()));
    serverTransports = [];
    clientTransports = [];
  });

  it("registers all 54 tools with valid ToolAnnotations via tools/list", async () => {
    const server = new McpServer({ name: "@cadence-os/mcp-server", version: "0.1.0" });

    for (const tool of TOOLS) {
      registerTool(
        server,
        tool.name,
        `Description for ${tool.name}`,
        tool.schema,
        async () => ({ content: [{ type: "text", text: "{}" }] }),
        { annotations: annotationsFor(tool.category) },
      );
    }

    const [serverTransport, clientTransport] = linkPair();
    serverTransports.push(serverTransport);
    clientTransports.push(clientTransport);

    const client = new Client({ name: "test-client", version: "1.0.0" });
    await server.connect(serverTransport);
    await client.connect(clientTransport);

    const result = await client.request(
      { method: "tools/list", params: {} },
      z.object({ tools: z.array(z.any()) })
    ) as { tools: Array<{ name: string; annotations?: unknown }> };
    const tools = result.tools;

    expect(tools).toHaveLength(TOOLS.length);

    const byName = new Map(tools.map((t) => [t.name, t]));

    for (const tool of TOOLS) {
      const registered = byName.get(tool.name);
      expect(registered, `tool ${tool.name} should be listed`).toBeDefined();
      const ann = registered!.annotations;
      expect(ann, `annotations for ${tool.name} should exist`).toBeDefined();
      expect(typeof ann!.title).toBe("string");
      expect(typeof ann!.readOnlyHint).toBe("boolean");
      expect(typeof ann!.destructiveHint).toBe("boolean");
      expect(typeof ann!.idempotentHint).toBe("boolean");
      expect(typeof ann!.openWorldHint).toBe("boolean");

      // destructiveHint must never be true (none of our tools are destructive)
      expect(ann!.destructiveHint).toBe(false);
      // idempotentHint must always be true (HITL dry_run + idempotencyKey)
      expect(ann!.idempotentHint).toBe(true);

      if (tool.category === "ro-local" || tool.category === "ro-external") {
        expect(ann!.readOnlyHint).toBe(true);
      } else {
        expect(ann!.readOnlyHint).toBe(false);
      }
      if (tool.category === "ro-external" || tool.category === "mut-external") {
        expect(ann!.openWorldHint).toBe(true);
      } else {
        expect(ann!.openWorldHint).toBe(false);
      }
    }
  });
});
