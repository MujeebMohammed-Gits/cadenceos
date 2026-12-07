// @cadence-os/mcp-cli — `npx @cadence-os/mcp init` wizard
//
// Generates native skill/rule bundles for:
//   - Claude Code: .claude/skills/cadenceos/
//   - OpenAI Codex: AGENTS.md + .codex/
//   - Antigravity: .agent/skills/cadenceos/
//   - MCP server config: claude_desktop_config.json, .mcp.json
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();

// Complete, authoritative tool list across all 16 CadenceOS modules.
const TOOLS = [
  // Module 1 — Commercial
  "rfp_tender_deconstructor",
  "compliance_and_bid_matrix_builder",
  "wbs_and_effort_estimator",
  "sow_and_contract_generator",
  "change_request_impact_analyzer",
  // Module 2 — Governance
  "project_and_team_charter_generator",
  "governance_and_compliance_auditor",
  "raid_and_decision_log_manager",
  "stakeholder_and_comms_planner",
  // Module 3 — Financials
  "ratecard_and_resource_cost_modeler",
  "budget_and_evm_controller",
  "funding_and_milestone_billing_planner",
  "cost_of_delay_and_roi_calculator",
  // Module 4 — Roadmaps
  "product_roadmap_builder",
  "team_and_art_roadmap_planner",
  "master_project_planner",
  // Module 5 — VSM
  "value_stream_mapper",
  "bottleneck_and_waste_analyzer",
  "flow_efficiency_optimizer",
  // Module 6 — Backlog
  "epic_and_story_decomposer",
  "acceptance_criteria_and_bdd_writer",
  "backlog_hygiene_and_readiness_auditor",
  // Module 7 — Sprint/PI
  "team_capacity_and_roster_calculator",
  "velocity_and_predictability_analyzer",
  "story_point_and_complexity_calibrator",
  "sprint_and_pi_plan_synthesizer",
  // Module 8 — Execution
  "daily_standup_and_async_check_in_synthesizer",
  "aging_wip_and_blocker_detector",
  "scope_creep_and_churn_guard",
  "pr_to_workitem_traceability_auditor",
  // Module 9 — Quality/Release
  "dod_and_gate_compliance_verifier",
  "release_notes_and_changelog_generator",
  "deployment_risk_and_readiness_scorer",
  // Module 10 — ITIL
  "change_enablement_and_cab_assessor",
  "incident_and_problem_flow_correlator",
  // Module 11 — Metrics
  "flow_metrics_engine",
  "monte_carlo_delivery_forecaster",
  "dora_and_devops_metrics_aggregator",
  // Module 12 — Executive
  "executive_steering_report_generator",
  "qbr_and_portfolio_rollup_synthesizer",
  // Module 13 — Retro
  "retro_evidence_and_sentiment_gatherer",
  "retro_action_accountability_tracker",
  // Module 14 — Exporters
  "diagram_and_whiteboard_generator",
  "document_exporter",
  // Module 15 — RAG
  "knowledge_base_ingestor",
  "precedent_and_clause_retriever",
  "project_memory_manager",
  // Module 16 — Eval
  "artifact_quality_and_compliance_evaluator",
  "hallucination_and_citation_verifier",
  // Base
  "cadenceos_capabilities",
];

function ensureDir(dir: string) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function writeIfMissing(filePath: string, content: string) {
  if (existsSync(filePath)) {
    console.log(`[init] ${filePath} already exists, skipping`);
    return;
  }
  writeFileSync(filePath, content);
  console.log(`[init] created ${filePath}`);
}

export function runInitWizard() {
  console.log("=== CadenceOS Init Wizard ===\n");

  const mode = process.env.CADENCE_INIT_MODE || "local";
  console.log(`[init] Mode: ${mode}`);

  // .env from .env.example
  const envExample = join(ROOT, ".env.example");
  const envFile = join(ROOT, ".env");
  if (existsSync(envExample) && !existsSync(envFile)) {
    const content = readFileSync(envExample, "utf8");
    writeFileSync(envFile, content);
    console.log("[init] created .env from .env.example");
  } else {
    console.log("[init] .env already exists or no example found, skipping");
  }

  const toolListText = TOOLS.join(", ");

  // ---------- Claude Code skill ----------
  const claudeSkillsDir = join(ROOT, ".claude", "skills", "cadenceos");
  ensureDir(claudeSkillsDir);
  writeIfMissing(
    join(claudeSkillsDir, "cadenceos.json"),
    JSON.stringify(
      {
        name: "cadenceos",
        description: "CadenceOS MCP server for delivery management",
        command: "npx",
        args: ["@cadence-os/mcp"],
        transport: "stdio",
        tools: TOOLS,
      },
      null,
      2
    )
  );
  writeIfMissing(
    join(claudeSkillsDir, "SKILL.md"),
    `# CadenceOS Skill (Claude Code)\n\nExposes ${TOOLS.length} MCP tools across 16 modules:\n\n${TOOLS.map((t) => `- \`${t}\``).join("\n")}\n\nInvoke via \`npx @cadence-os/mcp init\` then call tools over stdio.\n`
  );
  console.log(`[init] created Claude Code skill bundle (.claude/skills/cadenceos/)`);

  // ---------- AGENTS.md (Codex + generic) ----------
  const agentsMd = join(ROOT, "AGENTS.md");
  const agentsSnippet = `
# CadenceOS MCP Integration

Connect to CadenceOS via MCP:

\`\`\`json
{
  "mcpServers": {
    "cadenceos": {
      "command": "npx",
      "args": ["@cadence-os/mcp"],
      "transport": "stdio"
    }
  }
}
\`\`\`

Available tools (${TOOLS.length} across 16 modules): ${toolListText}.

Every tool follows the HITL contract: call with \`dryRun: true\` to receive a
single-use \`confirmationToken\` + \`idempotencyKey\` and a preview; confirm with
\`dryRun: false\` plus both values. Replaying a consumed token/key throws.
`;
  if (!existsSync(agentsMd)) {
    writeFileSync(agentsMd, agentsSnippet.trim() + "\n");
    console.log("[init] created AGENTS.md");
  } else {
    console.log("[init] AGENTS.md already exists, skipping");
  }

  // ---------- OpenAI Codex .codex/ ----------
  const codexDir = join(ROOT, ".codex");
  ensureDir(codexDir);
  writeIfMissing(
    join(codexDir, "cadenceos.json"),
    JSON.stringify(
      {
        name: "cadenceos",
        type: "mcp",
        command: "npx",
        args: ["@cadence-os/mcp"],
        transport: "stdio",
        tools: TOOLS,
        version: "0.1.0",
      },
      null,
      2
    )
  );
  console.log("[init] created Codex bundle (.codex/cadenceos.json)");

  // ---------- Antigravity .agent/skills/cadenceos/ ----------
  const agentDir = join(ROOT, ".agent", "skills", "cadenceos");
  ensureDir(agentDir);
  writeIfMissing(
    join(agentDir, "skill.json"),
    JSON.stringify(
      {
        id: "cadenceos",
        name: "CadenceOS",
        type: "mcp",
        command: "npx @cadence-os/mcp",
        transport: "stdio",
        tools: TOOLS,
        version: "0.1.0",
      },
      null,
      2
    )
  );
  console.log("[init] created Antigravity bundle (.agent/skills/cadenceos/skill.json)");

  // ---------- claude_desktop_config.json ----------
  const desktopConfig = join(ROOT, "claude_desktop_config.json");
  writeIfMissing(
    desktopConfig,
    JSON.stringify(
      {
        mcpServers: {
          cadenceos: {
            command: "npx",
            args: ["@cadence-os/mcp"],
            env: {},
          },
        },
      },
      null,
      2
    )
  );
  console.log("[init] created claude_desktop_config.json");

  // ---------- .mcp.json ----------
  const mcpJson = join(ROOT, ".mcp.json");
  writeIfMissing(
    mcpJson,
    JSON.stringify(
      {
        servers: {
          cadenceos: {
            command: "npx",
            args: ["@cadence-os/mcp"],
            transport: "stdio",
            tools: TOOLS,
          },
        },
      },
      null,
      2
    )
  );
  console.log("[init] created .mcp.json");

  console.log(`\n[init] CadenceOS initialized. ${TOOLS.length} tools registered across 16 modules.`);
  console.log("[init] Run 'npx @cadence-os/mcp' to start the server.");
}
