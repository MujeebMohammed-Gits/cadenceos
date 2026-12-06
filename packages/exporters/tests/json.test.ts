// @cadence-os/mcp-exporters — JSON renderer tests
import { describe, it, expect } from "vitest";
import { exportJson } from "../src/json";

describe("exportJson", () => {
  it("round-trips content through JSON", () => {
    const input = {
      title: "Rate Card",
      roles: [{ role: "Developer", rate: 150 }],
    };
    const result = exportJson({
      format: "json",
      fileName: "ratecard.json",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: input as Record<string, unknown>,
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const parsed = JSON.parse(result.data!.content);
    expect(parsed).toEqual(input);
    expect(result.data!.content).toContain('"title": "Rate Card"');
  });
});
