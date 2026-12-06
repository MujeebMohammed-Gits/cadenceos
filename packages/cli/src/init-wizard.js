// @cadence-os/mcp-cli — `npx @cadence-os/mcp init` wizard
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();

function writeIfMissing(filePath, content) {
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

  const envExample = join(ROOT, ".env.example");
  const envFile = join(ROOT, ".env");
  if (existsSync(envExample) && !existsSync(envFile)) {
    const content = readFileSync(envExample, "utf8");
    writeFileSync(envFile, content);
    console.log("[init] created .env from .env.example");
  } else {
    console.log("[init] .env already exists or no example found, skipping");
  }

  const claudeSkillsDir = join(ROOT, ".claude", "skills");
  writeIfMissing(
    join(claudeSkillsDir, "cadenceos.json"),
    JSON.stringify(
      {
        name: "cadenceos",
        description: "CadenceOS MCP server for delivery management",
        command: "npx",
        args: ["@cadence-os/mcp"],
        transport: "stdio",
        tools: [
          "cadenceos_capabilities",
          "rfp_tender_deconstructor",
          "wbs_and_effort_estimator",
          "budget_and_evm_controller",
        ],
      },
      null,
      2
    )
  );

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

Available tools include: rfp_tender_deconstructor, wbs_and_effort_estimator,
budget_and_evm_controller, cadenceos_capabilities, and all 16 skill modules.
`;
  if (!existsSync(agentsMd)) {
    writeFileSync(agentsMd, agentsSnippet.trim() + "\n");
    console.log("[init] created AGENTS.md");
  } else {
    console.log("[init] AGENTS.md already exists, skipping");
  }

  const agentSkillsDir = join(ROOT, ".agent", "skills", "cadenceos");
  writeIfMissing(
    join(agentSkillsDir, "skill.json"),
    JSON.stringify(
      {
        id: "cadenceos",
        name: "CadenceOS",
        type: "mcp",
        command: "npx @cadence-os/mcp",
        transport: "stdio",
        version: "0.1.0",
      },
      null,
      2
    )
  );

  console.log("\n[init] CadenceOS initialized. Run 'npx @cadence-os/mcp' to start the server.");
}
