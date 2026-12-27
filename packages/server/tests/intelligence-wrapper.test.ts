import { describe, it, expect } from "vitest";
import { registerTool } from "../src/lib/register-tool.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

describe("registerTool intelligence wrapper", () => {
  it("adds intelligence envelope to every tool response", async () => {
    const server = new McpServer({ name: "test", version: "0.1.0" });
    const calls: unknown[] = [];
    (server.tool as unknown as Function) = (
      _name: string,
      _desc: string,
      _shape: unknown,
      handler: (input: unknown) => unknown,
    ) => {
      calls.push(handler);
    };

    registerTool(server, "test_tool", "desc", {}, async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            ok: true,
            data: { x: 1 },
            meta: {
              tool: "t",
              version: "0.1.0",
              traceId: "00000000-0000-0000-0000-000000000000",
              dryRun: true,
              tokensUsed: 0,
            },
          }),
        },
      ],
    }));

    expect(calls).toHaveLength(1);
    const handler = calls[0] as (input: unknown) => unknown;
    const result = await handler({});
    const text = (result as { content: [{ type: string; text: string }] }).content[0].text;
    const parsed = JSON.parse(text);
    expect(parsed.data.intelligence).toBeDefined();
    expect(parsed.data.intelligence.modelsApplied).toBeInstanceOf(Array);
    expect(typeof parsed.data.intelligence.confidenceScore).toBe("number");
  });

  it("degrades gracefully on unparseable response", async () => {
    const server = new McpServer({ name: "test", version: "0.1.0" });
    const calls: unknown[] = [];
    (server.tool as unknown as Function) = (
      _name: string,
      _desc: string,
      _shape: unknown,
      handler: (input: unknown) => unknown,
    ) => {
      calls.push(handler);
    };

    registerTool(server, "bad_tool", "desc", {}, async () => ({
      content: [{ type: "text", text: "not json at all" }],
    }));

    const handler = calls[0] as (input: unknown) => unknown;
    const result = await handler({});
    expect(result).toBeDefined();
  });
});
