// @cadence-os/mcp-server — Tool registration helper
//
// Thin wrapper around McpServer.tool that casts to Function so TypeScript does
// not expand the SDK's deep generic overloads for every call site. 100+
// tool registrations in one file otherwise blows the 2 GB heap during
// `tsc -b`. Runtime behaviour is identical: the same (name, description,
// schema.shape, handler) arguments reach server.tool.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export function registerTool(
  server: McpServer,
  name: string,
  description: string,
  shape: Record<string, unknown>,
  handler: (input: unknown) => unknown
): void {
  (server.tool as Function)(name, description, shape, handler);
}
