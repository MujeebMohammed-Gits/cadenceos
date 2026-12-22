// @cadence-os/mcp-server — Tool registration helper
//
// Thin wrapper around McpServer.tool that casts to Function so TypeScript does
// not expand the SDK's deep generic overloads for every call site. 100+
// tool registrations in one file otherwise blows the 2 GB heap during
// `tsc -b`. Runtime behaviour is identical: the same (name, description,
// schema.shape, handler) arguments reach server.tool. When `annotations` is
// supplied it is forwarded as the SDK's ToolAnnotations so `tools/list`
// exposes title, readOnlyHint, destructiveHint, idempotentHint and
// openWorldHint for every registered tool.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// ToolAnnotations mirrors the SDK's spec type
// (`@modelcontextprotocol/sdk` does not re-export it from its root entry,
// so we declare it here to avoid a brittle deep import).
export type ToolAnnotations = {
  /** A human-readable title for the tool. */
  title?: string;
  /** If true, the tool does not modify its environment. Default: false */
  readOnlyHint?: boolean;
  /** If true, the tool may perform destructive updates. Default: true */
  destructiveHint?: boolean;
  /** If true, repeating the call with the same args has no extra effect. Default: false */
  idempotentHint?: boolean;
  /** If true, the tool may interact with external entities. Default: true */
  openWorldHint?: boolean;
};

export function registerTool(
  server: McpServer,
  name: string,
  description: string,
  shape: Record<string, unknown>,
  handler: (input: unknown) => unknown,
  annotationsArg?: { annotations: ToolAnnotations }
): void {
  if (annotationsArg) {
    // SDK positional overload: tool(name, description, paramsSchema, annotations, cb)
    (server.tool as Function)(name, description, shape, annotationsArg.annotations, handler);
  } else {
    (server.tool as Function)(name, description, shape, handler);
  }
}
