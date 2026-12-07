// @cadence-os/mcp-exporters — barrel export
//
// Re-exports generators, tool handlers, deps types and the HITL guard so
// consumers (packages/server stdio transport, tests) import from one place.

export type { HitlGuard } from "@cadence-os/mcp-core";
export { HitlEnforcer, type AuditLoggerPort, type HitlWriteResult } from "./hitl.js";
export type { DocumentExporterDeps } from "./document-exporter.js";
export { documentExporterHandler } from "./document-exporter.js";
export type {
  DiagramAndWhiteboardGeneratorDeps,
  DiagramAndWhiteboardGeneratorInput,
} from "./diagram.js";
export { generateDiagram } from "./diagram.js";
export type { ExportDocumentResult } from "./docx.js";
export { exportDocument } from "./docx.js";
export type { ExportXlsxResult } from "./xlsx.js";
export { exportXlsx } from "./xlsx.js";
export type { ExportPdfResult } from "./pdf.js";
export { exportPdf } from "./pdf.js";
export type { ExportMarkdownResult } from "./markdown.js";
export { exportMarkdown } from "./markdown.js";
export type { ExportJsonResult } from "./json.js";
export { exportJson } from "./json.js";
export type { ExportCsvResult } from "./csv.js";
export { exportCsv } from "./csv.js";
