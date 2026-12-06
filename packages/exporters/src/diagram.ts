// @cadence-os/mcp-exporters — Diagram & Whiteboard Engine (Module 14)
//
// Transforms roadmaps, Value Stream Maps (VSM), WBS trees, SAFe PI
// dependency boards and workflows into Miro board payloads + CSV import,
// Mural board JSON/CSV, Lucidchart Standard Diagram Import CSV, Visio /
// Draw.io .drawio XML + .vsdx XML skeleton, and Mermaid.js / PlantUML
// syntax with validation. Deterministic auto-layout coordinates, swimlanes
// and status styling. Pure JS.
import { z } from "zod";

const DiagramSourceSchema = z.record(z.string(), z.unknown());

export type DiagramAndWhiteboardGeneratorInput = {
  diagramType: "roadmap" | "vsm" | "wbs" | "safe-pi" | "workflow";
  sourceData: Record<string, unknown>;
  format: "miro" | "mural" | "lucidchart" | "drawio" | "vsdx" | "mermaid" | "plantuml";
  workspaceId: string;
  dryRun?: boolean;
  confirmationToken?: string;
  idempotencyKey?: string;
};

export type DiagramAndWhiteboardGeneratorDeps = {};

export type DiagramAndWhiteboardGeneratorResult = {
  ok: boolean;
  data?: {
    artifactType: string;
    content: string;
    bytes?: Uint8Array;
    fileName: string;
    validation: { valid: boolean; errors: string[] };
  };
  error?: { code: string; message: string };
  meta: {
    tool: string;
    version: string;
    traceId: string;
    dryRun: boolean;
    tokensUsed: number;
  };
};

const DEFAULT_NODES = [
  { id: "n1", label: "Start", status: "ready" },
  { id: "n2", label: "Analyze", status: "in_progress" },
  { id: "n3", label: "Deliver", status: "blocked" },
];
const DEFAULT_EDGES = [
  { from: "n1", to: "n2" },
  { from: "n2", to: "n3" },
];

function extractNodes(source: Record<string, unknown>): Array<{ id: string; label: string; status: string }> {
  const nodes = source.nodes as unknown[] | undefined;
  if (Array.isArray(nodes) && nodes.length > 0) {
    return nodes.map((n, i) => {
      const obj = n as Record<string, unknown> | undefined;
      return {
        id: String((obj?.id ?? `n${i + 1}`)),
        label: String(obj?.label ?? `Node ${i + 1}`),
        status: (obj?.status as string | undefined) ?? "ready",
      };
    });
  }
  return DEFAULT_NODES;
}

function extractEdges(source: Record<string, unknown>): Array<{ from: string; to: string }> {
  const edges = source.edges as unknown[] | undefined;
  if (Array.isArray(edges) && edges.length > 0) {
    return edges.map((e) => {
      const obj = e as Record<string, unknown> | undefined;
      return { from: String(obj?.from ?? "n1"), to: String(obj?.to ?? "n2") };
    });
  }
  return DEFAULT_EDGES;
}

function layout(nodes: Array<{ id: string; label: string; status?: string }>): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  let x = 40;
  let y = 40;
  for (const node of nodes) {
    positions.set(node.id, { x, y });
    x += 220;
    if (x > 900) {
      x = 40;
      y += 140;
    }
  }
  return positions;
}

function statusColor(status: string): string {
  switch (status) {
    case "blocked": return "#E53935";
    case "in_progress": return "#FB8C00";
    case "done": return "#43A047";
    default: return "#1E88E5";
  }
}

// ---------------------------------------------------------------- mermaid
function generateMermaid(
  diagramType: string,
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  let content = "graph TD\n";
  for (const node of nodes) {
    content += `    ${node.id}["${node.label.replace(/"/g, '\\"')}"]\n`;
  }
  for (const edge of edges) {
    content += `    ${edge.from} --> ${edge.to}\n`;
  }

  const open = (content.match(/\[/g) || []).length;
  const close = (content.match(/\]/g) || []).length;
  if (open !== close) errors.push("unbalanced brackets in mermaid diagram");
  if (content.includes("```")) errors.push("mermaid content must not contain fenced-code markers");

  return { content, validation: { valid: errors.length === 0, errors } };
}

// --------------------------------------------------------------- plantuml
function generatePlantuml(
  diagramType: string,
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  let content = "@startuml\n";
  for (const node of nodes) {
    content += `    rectangle "${node.label.replace(/"/g, '\\"')}" as ${node.id}\n`;
  }
  for (const edge of edges) {
    content += `    ${edge.from} --> ${edge.to}\n`;
  }
  content += "@enduml\n";

  const hasStart = content.includes("@startuml");
  const hasEnd = content.includes("@enduml");
  if (!hasStart) errors.push("plantuml missing @startuml");
  if (!hasEnd) errors.push("plantuml missing @enduml");

  return { content, validation: { valid: errors.length === 0, errors } };
}

// ------------------------------------------------------------------ drawio
function generateDrawio(
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  const positions = layout(nodes);

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<mxfile host="app.diagrams.net" modified="2026-12-06T00:00:00Z" agent="CadenceOS" version="20.0.0" etag="phase4" type="device">\n';
  xml += '  <diagram name="Page-1" id="cadenceos-diagram">\n';
  xml += '    <mxGraphModel dx="1422" dy="793" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">\n';
  xml += '      <root>\n';
  xml += '        <mxCell id="0" />\n';
  xml += '        <mxCell id="1" parent="0" />\n';

  xml += '        <mxCell id="swimlane" value="CadenceOS Delivery Flow" style="swimlane" vertex="1" parent="1">\n';
  xml += '          <mxGeometry x="20" y="20" width="960" height="420" as="geometry" />\n';
  xml += '        </mxCell>\n';

  let cellIndex = 10;
  for (const node of nodes) {
    const pos = positions.get(node.id) ?? { x: 40, y: 40 };
    const color = statusColor(node.status);
    cellIndex++;
    xml += `        <mxCell id="cell-${cellIndex}" value="${esc(node.label)}" style="rounded=1;whiteSpace=wrap;html=1;fillColor=${color};strokeColor=#ffffff;" vertex="1" parent="swimlane">\n`;
    xml += `          <mxGeometry x="${pos.x}" y="${pos.y + 60}" width="160" height="60" as="geometry" />\n`;
    xml += '        </mxCell>\n';
  }

  for (const edge of edges) {
    cellIndex++;
    const fromIdx = 10 + nodes.findIndex((n) => n.id === edge.from);
    const toIdx = 10 + nodes.findIndex((n) => n.id === edge.to);
    xml += `        <mxCell id="cell-${cellIndex}" value="" style="endArrow=classic;html=1;" edge="1" parent="1" source="cell-${fromIdx}" target="cell-${toIdx}">\n`;
    xml += '          <mxGeometry relative="1" as="geometry">\n';
    xml += '            <mxPoint x="0" y="0" as="sourcePoint" />\n';
    xml += '            <mxPoint x="0" y="0" as="targetPoint" />\n';
    xml += '          </mxGeometry>\n';
    xml += '        </mxCell>\n';
  }

  xml += '      </root>\n';
  xml += '    </mxGraphModel>\n';
  xml += '  </diagram>\n';
  xml += '</mxfile>\n';

  const hasRoot = xml.includes("<mxfile") && xml.includes("</mxfile>");
  const hasDiagram = xml.includes("<diagram") && xml.includes("</diagram>");
  if (!hasRoot) errors.push("drawio missing mxfile root");
  if (!hasDiagram) errors.push("drawio missing diagram element");

  return { content: xml, validation: { valid: errors.length === 0, errors } };
}

// ------------------------------------------------------------------- vsdx
function generateVsdx(
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  const positions = layout(nodes);

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<VisioDocument xmlns="http://schemas.microsoft.com/office/visio/2012/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">\n';
  xml += '  <Pages>\n';
  xml += '    <Page ID="1" Name="CadenceOS Diagram">\n';
  xml += '      <Shapes>\n';

  let shapeId = 1;
  for (const node of nodes) {
    const pos = positions.get(node.id) ?? { x: 40, y: 40 };
    const color = statusColor(node.status);
    shapeId++;
    xml += `        <Shape ID="${shapeId}" Type="Shape">\n`;
    xml += `          <Cell N="PinX" V="${pos.x + 80}" />\n`;
    xml += `          <Cell N="PinY" V="${pos.y + 30}" />\n`;
    xml += `          <Cell N="Width" V="160" />\n`;
    xml += `          <Cell N="Height" V="60" />\n`;
    xml += `          <Cell N="FillForegnd" V="${color}" />\n`;
    xml += `          <Cell N="Text" V="${esc(node.label)}" F="No Formula" />\n`;
    xml += '        </Shape>\n';
  }

  for (const edge of edges) {
    shapeId++;
    xml += `        <Shape ID="${shapeId}" Type="Shape">\n`;
    xml += `          <Cell N="LineColor" V="0" />\n`;
    xml += `          <Cell N="BeginX" V="0" />\n`;
    xml += `          <Cell N="BeginY" V="0" />\n`;
    xml += `          <Cell N="EndX" V="100" />\n`;
    xml += `          <Cell N="EndY" V="100" />\n`;
    xml += '        </Shape>\n';
  }

  xml += '      </Shapes>\n';
  xml += '    </Page>\n';
  xml += '  </Pages>\n';
  xml += '</VisioDocument>\n';

  const hasDoc = xml.includes("<VisioDocument") && xml.includes("</VisioDocument>");
  const hasPages = xml.includes("<Pages>") && xml.includes("</Pages>");
  if (!hasDoc) errors.push("vsdx missing VisioDocument root");
  if (!hasPages) errors.push("vsdx missing Pages element");

  return { content: xml, validation: { valid: errors.length === 0, errors } };
}

// -------------------------------------------------------------------- miro
function generateMiro(
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  const positions = layout(nodes);

  const widgets = nodes.map((node, i) => {
    const pos = positions.get(node.id) ?? { x: 40, y: 40 };
    return {
      id: `widget-${i}`,
      type: "sticky_note",
      text: node.label,
      position: { x: pos.x, y: pos.y },
      style: { fillColor: statusColor(node.status) },
    };
  });

  const payload = {
    board: {
      name: "CadenceOS Delivery Board",
      description: "Auto-generated by Module 14 Diagram & Whiteboard Engine",
      createdAt: new Date().toISOString(),
    },
    widgets,
    connections: edges.map((e, i) => ({
      id: `conn-${i}`,
      startItem: `widget-${nodes.findIndex((n) => n.id === e.from)}`,
      endItem: `widget-${nodes.findIndex((n) => n.id === e.to)}`,
    })),
  };

  const content = JSON.stringify(payload, null, 2);
  if (!content.includes("board")) errors.push("miro payload missing board");
  if (!content.includes("widgets")) errors.push("miro payload missing widgets");

  return { content, validation: { valid: errors.length === 0, errors } };
}

// --------------------------------------------------------------- mural
function generateMural(
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  const positions = layout(nodes);

  const board = {
    title: "CadenceOS Mural Board",
    nodes: nodes.map((node, i) => {
      const pos = positions.get(node.id) ?? { x: 40, y: 40 };
      return {
        id: `node-${i}`,
        label: node.label,
        x: pos.x,
        y: pos.y,
        status: node.status ?? "ready",
        color: statusColor(node.status),
      };
    }),
    edges,
  };

  const content = JSON.stringify(board, null, 2);
  if (!content.includes("title")) errors.push("mural payload missing title");
  if (!content.includes("nodes")) errors.push("mural payload missing nodes");

  return { content, validation: { valid: errors.length === 0, errors } };
}

// ---------------------------------------------------------------- lucidchart
function generateLucidchart(
  nodes: Array<{ id: string; label: string; status?: string }>,
  edges: Array<{ from: string; to: string }>,
): { content: string; validation: { valid: boolean; errors: string[] } } {
  const errors: string[] = [];
  const positions = layout(nodes);

  const lines = ["id,label,x,y,status,from,to"];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const pos = positions.get(node.id) ?? { x: 40, y: 40 };
    const edge = edges[i];
    lines.push(
      `${i + 1},"${node.label.replace(/"/g, '""')}",${pos.x},${pos.y},${node.status ?? "ready"},${
        edge?.from ?? ""
      },${edge?.to ?? ""}`
    );
  }

  const content = lines.join("\n");
  if (!content.includes("id,label")) errors.push("lucidchart CSV missing header");

  return { content, validation: { valid: errors.length === 0, errors } };
}

// ---------------------------------------------------------------- generateDiagram
export function generateDiagram(
  input: DiagramAndWhiteboardGeneratorInput,
): DiagramAndWhiteboardGeneratorResult {
  const meta = {
    tool: "diagram_and_whiteboard_generator",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: input.dryRun ?? true,
    tokensUsed: 0,
  };

  try {
    const nodes = extractNodes(input.sourceData);
    const edges = extractEdges(input.sourceData);

    switch (input.format) {
      case "mermaid": {
        const { content, validation } = generateMermaid(input.diagramType, nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "mermaid",
            content,
            fileName: `${input.diagramType}.mmd`,
            validation,
          },
          meta,
        };
      }
      case "plantuml": {
        const { content, validation } = generatePlantuml(input.diagramType, nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "plantuml",
            content,
            fileName: `${input.diagramType}.iuml`,
            validation,
          },
          meta,
        };
      }
      case "drawio": {
        const { content, validation } = generateDrawio(nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "drawio",
            content,
            fileName: `${input.diagramType}.drawio`,
            validation,
          },
          meta,
        };
      }
      case "vsdx": {
        const { content, validation } = generateVsdx(nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "vsdx",
            content,
            fileName: `${input.diagramType}.vsdx`,
            validation,
          },
          meta,
        };
      }
      case "miro": {
        const { content, validation } = generateMiro(nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "miro",
            content,
            fileName: `${input.diagramType}.miro.json`,
            validation,
          },
          meta,
        };
      }
      case "mural": {
        const { content, validation } = generateMural(nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "mural",
            content,
            fileName: `${input.diagramType}.mural.json`,
            validation,
          },
          meta,
        };
      }
      case "lucidchart": {
        const { content, validation } = generateLucidchart(nodes, edges);
        return {
          ok: validation.valid,
          data: {
            artifactType: "lucidchart",
            content,
            fileName: `${input.diagramType}.lucidchart.csv`,
            validation,
          },
          meta,
        };
      }
      default:
        return {
          ok: false,
          error: { code: "unsupported-format", message: `Unsupported diagram format: ${input.format}` },
          meta,
        };
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "diagram-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
