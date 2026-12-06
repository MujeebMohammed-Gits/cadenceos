// Minimal type shim for @modelcontextprotocol/sdk.
// The installed SDK package's top-level `dist/esm/index.d.ts` entry point is
// missing (likely due to a blocked postinstall build step). `McpServer` is
// available under @modelcontextprotocol/sdk/server/mcp; this shim re-exposes it
// at the top-level import path used by our source code.
declare module "@modelcontextprotocol/sdk" {
  export class McpServer {
    constructor(options: { name: string; version: string });
    tool(
      name: string,
      description: string,
      inputSchema: Record<string, unknown>,
      handler: (args: Record<string, unknown>) => Promise<{
        content: Array<{ type: string; text: string }>;
      }>
    ): void;
    connect(transport: unknown): Promise<void>;
  }
}
