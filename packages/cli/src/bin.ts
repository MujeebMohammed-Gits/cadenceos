#!/usr/bin/env node
// @cadence-os/mcp-cli — CLI entry point for `npx @cadence-os/mcp`
import { createStdioServer } from "@cadence-os/mcp-server";
import { runInitWizard } from "./init-wizard.js";

const args = process.argv.slice(2);

if (args.includes("init")) {
  runInitWizard();
  process.exit(0);
}

const transport = args.includes("--transport=http") ? "http" : "stdio";

createStdioServer().then(({ server, transport: t }) => {
  console.error(`[cadenceos] MCP server started on ${transport} transport`);
}).catch((err) => {
  console.error("[cadenceos] Failed to start server:", err.message);
  process.exit(1);
});
