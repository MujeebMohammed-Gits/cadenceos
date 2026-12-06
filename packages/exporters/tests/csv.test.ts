// @cadence-os/mcp-exporters — CSV renderer tests
import { describe, it, expect } from "vitest";
import { exportCsv } from "../src/csv";

describe("exportCsv", () => {
  it("renders rows as CSV with header and proper escaping", () => {
    const result = exportCsv({
      format: "csv",
      fileName: "ratecard.csv",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: {
        rows: [
          ["Role", "Rate", "Note"],
          ["Developer", 150, "onshore"],
          ['Designer', 120, 'says "hi"'],
        ],
      },
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const content = result.data!.content;
    const lines = content.split("\n");
    expect(lines[0]).toBe("Role,Rate,Note");
    expect(lines[1]).toBe("Developer,150,onshore");
    expect(lines[2]).toContain('Designer,120,"says ""hi""');
  });

  it("returns empty content for no rows", () => {
    const result = exportCsv({
      format: "csv",
      fileName: "empty.csv",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: { rows: [] },
    });
    expect(result.ok).toBe(true);
    expect(result.data!.content).toBe("");
  });
});
