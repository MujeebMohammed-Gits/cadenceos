// @cadence-os/mcp-exporters — Diagram & whiteboard engine tests
import { describe, it, expect } from "vitest";
import { generateDiagram } from "../src/diagram";

function isWellFormedXml(xml: string): boolean {
  const trimmed = xml.trim();
  return trimmed.startsWith("<?xml") || trimmed.startsWith("<");
}

function rootElement(xml: string): string | null {
  const m = xml.trim().match(/<([A-Za-z][A-Za-z0-9:-]*)/);
  return m ? m[1] : null;
}

describe("generateDiagram (Module 14)", () => {
  const baseInput = {
    diagramType: "roadmap" as const,
    sourceData: {
      nodes: [
        { id: "n1", label: "Discovery", status: "done" },
        { id: "n2", label: "Build", status: "in_progress" },
        { id: "n3", label: "Launch", status: "blocked" },
      ],
      edges: [
        { from: "n1", to: "n2" },
        { from: "n2", to: "n3" },
      ],
    },
    workspaceId: "00000000-0000-0000-0000-000000000001",
  };

  it("produces valid .drawio XML with mxfile root and swimlane", () => {
    const result = generateDiagram({ ...baseInput, format: "drawio" });
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const xml = result.data!.content;
    expect(isWellFormedXml(xml)).toBe(true);
    expect(rootElement(xml)).toBe("mxfile");
    expect(xml).toContain("<mxfile");
    expect(xml).toContain("swimlane");
    expect(xml).toContain("Discovery");
    expect(xml).toContain("Build");
    expect(xml).toContain("Launch");
    expect(result.data!.validation.valid).toBe(true);
  });

  it("produces well-formed .vsdx XML skeleton", () => {
    const result = generateDiagram({ ...baseInput, format: "vsdx" });
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const xml = result.data!.content;
    expect(isWellFormedXml(xml)).toBe(true);
    expect(rootElement(xml)).toBe("VisioDocument");
    expect(xml).toContain("Discovery");
    expect(xml).toContain("Build");
    expect(result.data!.validation.valid).toBe(true);
  });

  it("generates valid Mermaid syntax", () => {
    const result = generateDiagram({ ...baseInput, format: "mermaid" });
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.data!.content).toContain("graph TD");
    expect(result.data!.content).toContain('n1["Discovery"]');
    expect(result.data!.content).toContain("n1 --> n2");
    expect(result.data!.validation.valid).toBe(true);
  });

  it("handles quotes in Mermaid labels", () => {
    const result = generateDiagram({
      ...baseInput,
      format: "mermaid",
      sourceData: { nodes: [{ id: "n1", label: 'bad"quote' }] },
    });
    expect(result.ok).toBe(true);
    expect(result.data!.content).toContain("graph TD");
  });

  it("generates valid PlantUML syntax", () => {
    const result = generateDiagram({ ...baseInput, format: "plantuml" });
    expect(result.ok).toBe(true);
    expect(result.data!.content).toContain("@startuml");
    expect(result.data!.content).toContain("@enduml");
    expect(result.data!.validation.valid).toBe(true);
  });

  it("generates Miro board payload with board + widgets", () => {
    const result = generateDiagram({ ...baseInput, format: "miro" });
    expect(result.ok).toBe(true);
    const content = result.data!.content;
    expect(content).toContain("board");
    expect(content).toContain("widgets");
    expect(result.data!.validation.valid).toBe(true);
  });

  it("generates Lucidchart CSV with header", () => {
    const result = generateDiagram({ ...baseInput, format: "lucidchart" });
    expect(result.ok).toBe(true);
    expect(result.data!.content).toContain("id,label,x,y,status,from,to");
    expect(result.data!.validation.valid).toBe(true);
  });

  it("returns ok:false on unsupported format", () => {
    const result = generateDiagram({
      ...baseInput,
      format: "unknown" as any,
    });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("unsupported-format");
  });
});
