// @cadence-os/mcp-exporters — barrel export
//
// Re-exports generators, tool handlers, deps types and the HITL guard so
// consumers (packages/server stdio transport, tests) import from one place.

export type { HitlGuard } from "@cadence-os/mcp-core";
export { HitlEnforcer, type AuditLoggerPort, type HitlWriteResult } from "./hitl";
export type { DocumentExporterDeps } from "./document-exporter";
export { documentExporterHandler } from "./document-exporter";
export type {
  DiagramAndWhiteboardGeneratorDeps,
  DiagramAndWhiteboardGeneratorInput,
} from "./diagram";
export { generateDiagram } from "./diagram";
export type { ExportDocumentResult } from "./docx";
export { exportDocument } from "./docx";
export type { ExportXlsxResult } from "./xlsx";
export { exportXlsx } from "./xlsx";
export type { ExportPdfResult } from "./pdf";
export { exportPdf } from "./pdf";
export type { ExportMarkdownResult } from "./markdown";
export { exportMarkdown } from "./markdown";
export type { ExportJsonResult } from "./json";
export { exportJson } from "./json";
export type { ExportCsvResult } from "./csv";
export { exportCsv } from "./csv";
