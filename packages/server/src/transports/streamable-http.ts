// @cadence-os/mcp-server — Streamable HTTP transport (enterprise mode)
import { McpServer } from "@modelcontextprotocol/sdk";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHTTP";
import { z } from "zod";
import { TraceMetaSchema } from "@cadence-os/mcp-core";

export function createStreamableHttpServer() {
  const server = new McpServer({
    name: "@cadence-os/mcp-server",
    version: "0.1.0",
  });

  server.tool(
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
    }
  );

  return { server };
}
