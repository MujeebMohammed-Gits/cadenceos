// @cadence-os/mcp-exporters — Markdown renderer tests
import { describe, it, expect } from "vitest";
import { exportMarkdown } from "../src/markdown";

describe("exportMarkdown", () => {
  it("renders title and sections as markdown", () => {
    const result = exportMarkdown({
      format: "markdown",
      fileName: "sow.md",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: {
        title: "Statement of Work",
        sections: [
          { heading: "Scope", body: "Deliver a platform." },
          { heading: "Timeline", body: "12 weeks." },
        ],
      },
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const content = result.data!.content;
    expect(content).toContain("# Statement of Work");
    expect(content).toContain("## Scope");
    expect(content).toContain("Deliver a platform.");
    expect(content).toContain("## Timeline");
    expect(content).toContain("12 weeks.");
  });

  it("returns ok:true on empty content", () => {
    const result = exportMarkdown({
      format: "markdown",
      fileName: "bad.md",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: {} as Record<string, unknown>,
    });
    expect(result.ok).toBe(true);
  });
});
