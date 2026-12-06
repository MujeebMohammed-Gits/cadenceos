# Phase 4: Native Document Export Engine & Diagram/Whiteboard Engine

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Phase 4 — a native document export engine (`packages/exporters`, `@cadence-os/mcp-exporters`) producing `.docx`, `.xlsx`, `.pdf`, Markdown, JSON, CSV, plus Module 14's diagram & whiteboard engine (`diagram_and_whiteboard_generator`) producing Miro/Mural/Lucidchart/Draw.io/Mermaid/PlantUML artifacts, both wired into `packages/server` stdio transport with HITL `dry_run` + hash-chained `AuditLogger`, committed to `master` with 100% build + test pass, then stop before Phase 5.

**Architecture:** Mirror `packages/rag` exactly: new workspace package `packages/exporters` with composite tsconfig + root project reference; zod strict schemas added to `packages/core/src/schemas.ts` (Module 14 diagrams + Module 16 exports); pure-JS generators (`docx`, `exceljs`, `pdf-lib`) returning `ToolResponseSchema` envelopes `{ok,data,error,meta}`; HITL `HitlEnforcer` (dryRun default true, single-use confirmation token + idempotency key, replay rejected by throwing) + `AuditLogger` on mutating tools; read-only tools for Mermaid/PlantUML syntax validation. Wired into `packages/server/src/transports/stdio.ts` via `server.tool(schema.shape, handler)` mirroring Module 15.

**Tech Stack:** TypeScript, Node 22+, ESM, zod, vitest, `docx`, `exceljs`, `pdf-lib`.

**Spec:** `docs/superpowers/specs/2026-12-06-phase-4-export-diagram-engine-design.md`.

## Global Constraints
- ESM `"type": "module"` everywhere; composite tsconfig project references; root workspaces include `packages/exporters`; root `tsconfig.json` references `./packages/exporters`.
- zod strict schemas + `ToolResponseSchema` envelopes; `TraceMetaSchema` for `meta`.
- HITL `dryRun` default true; single-use `confirmationToken` + `idempotencyKey`; replay rejected (throw, not `ok:false`).
- Hash-chained immutable `AuditLogger` entries on mutating tool calls; `verifyChain() === true` after mutating calls.
- Zero headless-browser dependency: PDF via `pdf-lib` pure-JS.
- Visio/Draw.io: `.drawio` XML primary (valid single XML file, `mxfile` root, deterministic auto-layout coordinates, swimlanes, status styling); `.vsdx` XML skeleton (document XML only, no OPC ZIP wrapper).
- Tests: Vitest in `packages/exporters/tests/**/*.test.ts`; `npm run build` + `npm test` 100% pass; commit Phase 4 to `master`; stop before Phase 5.

## Review Focus
1. `.docx` valid (`PK` ZIP magic + parseable `document.xml`) — Task 4.
2. `.xlsx` valid (`PK` ZIP magic + `workbook.xml` + sheet XML) with live formulas — Task 5.
3. `.pdf` valid (`%PDF-` header + `%%EOF` trailer) — Task 6.
4. `.drawio` well-formed XML with `mxfile` root — Task 8.
5. `.vsdx` XML skeleton well-formed — Task 8.
6. Mermaid/PlantUML validation rejects invalid diagrams (`ok:false`) — Task 8.
7. HITL `dry_run=true` returns preview token + key without mutating — Task 9.
8. HITL replay rejection throws on reused token/key — Task 9.
9. Audit chain verifies after mutating calls — Task 9.
10. Markdown/JSON/CSV renderers well-formed matching input — Task 7.

---
### Task 1: Scaffold `packages/exporters` package + root wiring

**Files:**
- Create: `packages/exporters/package.json`
- Create: `packages/exporters/tsconfig.json`
- Modify: `package.json` (add `packages/exporters` to workspaces)
- Modify: `tsconfig.json` (add `{ "path": "./packages/exporters" }` to references)

**Interfaces:**
- Consumes: none.
- Produces: a compilable `packages/exporters` package with `main: ./dist/index.js`, `types: ./dist/index.d.ts`, deps `docx`, `exceljs`, `pdf-lib`, `zod`, `@cadence-os/mcp-core`; root `tsc -b` compiles it.

- [ ] **Step 1: Write `packages/exporters/package.json`** (mirror `packages/rag/package.json`, add `docx`, `exceljs`, `pdf-lib` deps).
- [ ] **Step 2: Write `packages/exporters/tsconfig.json`** (composite, extends `../../tsconfig.base.json`, paths `@cadence-os/mcp-core`, rootDir `./src`, outDir `./dist`, include `src/**/*`).
- [ ] **Step 3: Modify root `package.json` workspaces + root `tsconfig.json` references.**
- [ ] **Step 4: Run `npm run build` at root; confirm `tsc -b` exit 0** (empty `src` OK — `index.ts` added in Task 3).
- [ ] **Step 5: Commit** `git add package.json tsconfig.json packages/exporters/package.json packages/exporters/tsconfig.json; git commit -m "feat(exporters): scaffold packages/exporters package + root wiring"`

### Task 2: Module 14 + Module 16 zod schemas in `packages/core/src/schemas.ts`

**Files:**
- Modify: `packages/core/src/schemas.ts` (append Module 14 + Module 16 schema sections)

**Interfaces:**
- Consumes: `z`, `TraceMetaSchema`, `ToolResponseSchema`, `SectorSchema`, `WorkspaceIdSchema`, `HitlGuardSchema` (already in file).
- Produces: exported `DiagramAndWhiteboardGeneratorInputSchema`/`OutputSchema`, `DocumentExporterInputSchema`/`OutputSchema` + `z.infer` types.

- [ ] **Step 1: Implement Module 14 schemas** — `DiagramAndWhiteboardGeneratorInputSchema` (`diagramType`, `sourceData`, `format`, `workspaceId`, `dryRun`...), `DiagramAndWhiteboardGeneratorOutputSchema` (`artifactType`, `content`, `bytes?`, `fileName`, `validation`).
- [ ] **Step 2: Implement Module 16 schemas** — `DocumentExporterInputSchema` (`format`, `content`, `fileName`, `workspaceId`, `dryRun`, `confirmationToken`, `idempotencyKey`), `DocumentExporterOutputSchema` (`filePath`, `bytes?`, `size`, `format`).
- [ ] **Step 3: Run `tsc -b packages/core`; confirm exit 0.**
- [ ] **Step 4: Commit** `git add packages/core/src/schemas.ts; git commit -m "feat(core): add Module 14 diagram + Module 16 export zod schemas"`

### Task 3: `hitl.ts` guard + `index.ts` barrel for `packages/exporters`

**Files:**
- Create: `packages/exporters/src/hitl.ts` (mirror `packages/rag/src/tools/hitl.ts`: `HitlEnforcer`, `HitlWriteResult`, `HitlConfirmResult`, `AuditLoggerPort`)
- Create: `packages/exporters/src/index.ts` (barrel re-exporting generators + tool handlers + deps types)

**Interfaces:**
- Consumes: `HitlGuard` from `@cadence-os/mcp-core`.
- Produces: `HitlEnforcer`, `AuditLoggerPort` exported from `packages/exporters/src/index.ts`.

- [ ] **Step 1: Write `packages/exporters/src/hitl.ts`** — `HitlEnforcer.enforce(guard)` returning `{dryRun:true, confirmationToken, idempotencyKey}` on dryRun; throwing "fresh confirmation token required"/"fresh idempotency key required" on replay; `AuditLoggerPort` interface.
- [ ] **Step 2: Write `packages/exporters/src/index.ts`** — barrel exporting generator functions + tool handler types.
- [ ] **Step 3: Run `tsc -b packages/exporters`; confirm exit 0.**
- [ ] **Step 4: Commit** `git add packages/exporters/src/hitl.ts packages/exporters/src/index.ts; git commit -m "feat(exporters): add hitl guard + index barrel"`

### Task 4: `.docx` generator + tests

**Files:**
- Create: `packages/exporters/src/docx.ts` (`exportDocument(docxInput): Promise<{ok,data:{filePath,bytes,size},error,meta}>`)
- Create: `packages/exporters/tests/docx.test.ts`

**Interfaces:**
- Consumes: zod-parsed DocumentExporter input with `format: "docx"`.
- Produces: `Buffer`/bytes of a `.docx` (ZIP container with `word/document.xml`, `[Content_Types].xml`, `document.xml` body).

- [ ] **Step 1: Write the failing test** — `packages/exporters/tests/docx.test.ts`: generate an executive-styled SOW `.docx`; assert `ok === true`, bytes start with `PK` (`0x50 0x4B`), contain `word/document.xml`, and `document.xml` includes the SOW title text.
  Run: `npx vitest run packages/exporters/tests/docx.test.ts`
  Expected: FAIL (module not found / `exportDocument` undefined).
- [ ] **Step 2: Implement `exportDocument` in `packages/exporters/src/docx.ts`** — build a minimal `.docx` ZIP via `docx` library (`Document`, `Packer`, `Paragraph`, `Header`); serialize to blob/buffer; return envelope.
- [ ] **Step 3: Run test; expected PASS.** Also `tsc -b packages/exporters` exit 0.
- [ ] **Step 4: Commit** `git add packages/exporters/src/docx.ts packages/exporters/tests/docx.test.ts; git commit -m "feat(exporters): add native .docx generator"`

### Task 5: `.xlsx` generator + tests

**Files:**
- Create: `packages/exporters/src/xlsx.ts` (`exportXlsx(...)`)
- Create: `packages/exporters/tests/xlsx.test.ts`

**Interfaces:**
- Consumes: `format: "xlsx"` content (rate card / EVM / capacity / RAID rows + formulas).
- Produces: `.xlsx` bytes (ZIP with `xl/workbook.xml`, `xl/worksheets/sheet1.xml`, `[Content_Types].xml`), live Excel formula strings present.

- [ ] **Step 1: Write the failing test** — generate a rate-card `.xlsx`; assert `ok === true`, bytes start with `PK`, contain `xl/workbook.xml`, and a cell formula like `=SUM(` present.
  Run: `npx vitest run packages/exporters/tests/xlsx.test.ts` — FAIL.
- [ ] **Step 2: Implement `exportXlsx` in `packages/exporters/src/xlsx.ts`** — `exceljs` `Workbook`, add worksheet, rows with formulas (`worksheet.getCell(...).value = '=SUM(...)'`), `writeBuffer` to buffer.
- [ ] **Step 3: Run test; expected PASS.** `tsc -b packages/exporters` exit 0.
- [ ] **Step 4: Commit** `git add packages/exporters/src/xlsx.ts packages/exporters/tests/xlsx.test.ts; git commit -m "feat(exporters): add native .xlsx generator with live formulas"`

### Task 6: `.pdf` generator + tests

**Files:**
- Create: `packages/exporters/src/pdf.ts` (`exportPdf(...)`)
- Create: `packages/exporters/tests/pdf.test.ts`

**Interfaces:**
- Consumes: `format: "pdf"` content (executive status / compliance matrix / release sign-off).
- Produces: `.pdf` bytes starting with `%PDF-`, ending with `%%EOF`.

- [ ] **Step 1: Write the failing test** — generate an executive-status `.pdf`; assert bytes start with `%PDF-` and contain `%%EOF`.
  Run: `npx vitest run packages/exporters/tests/pdf.test.ts` — FAIL.
- [ ] **Step 2: Implement `exportPdf` in `packages/exporters/src/pdf.ts`** — `pdf-lib` `PDFDocument.create`, add page, draw text (title + a few lines), `save()` to buffer.
- [ ] **Step 3: Run test; expected PASS.** `tsc -b packages/exporters` exit 0.
- [ ] **Step 4: Commit** `git add packages/exporters/src/pdf.ts packages/exporters/tests/pdf.test.ts; git commit -m "feat(exporters): add native .pdf generator via pdf-lib"`

### Task 7: Markdown / JSON / CSV renderers + tests

**Files:**
- Create: `packages/exporters/src/markdown.ts`, `packages/exporters/src/json.ts`, `packages/exporters/src/csv.ts`
- Create: `packages/exporters/tests/markdown.test.ts`, `json.test.ts`, `csv.test.ts`

**Interfaces:**
- Consumes: structured content object; `format` one of `markdown`/`json`/`csv`.
- Produces: string output in `data.content` (or `data.bytes`), well-formed, matching input.

- [ ] **Step 1: Write the three failing tests** — markdown renders headers/lists; JSON round-trips `JSON.parse(output) === input`; CSV produces header row + data rows with proper escaping.
  Run: `npx vitest run packages/exporters/tests/markdown.test.ts packages/exporters/tests/json.test.ts packages/exporters/tests/csv.test.ts` — FAIL.
- [ ] **Step 2: Implement the three renderers** — `markdown.ts` (headers + bullet lists), `json.ts` (`JSON.stringify` pretty), `csv.ts` (header + rows, quote escaping).
- [ ] **Step 3: Run tests; expected PASS.** `tsc -b packages/exporters` exit 0.
- [ ] **Step 4: Commit** `git add packages/exporters/src/markdown.ts packages/exporters/src/json.ts packages/exporters/src/csv.ts packages/exporters/tests/markdown.test.ts packages/exporters/tests/json.test.ts packages/exporters/tests/csv.test.ts; git commit -m "feat(exporters): add markdown/json/csv renderers"`

### Task 8: Diagram & whiteboard engine (`diagram_and_whiteboard_generator`) + tests

**Files:**
- Create: `packages/exporters/src/diagram.ts` (`generateDiagram(input)` → Miro board payload + CSV import, Mural board JSON/CSV, Lucidchart Standard Diagram Import CSV, `.drawio` XML, `.vsdx` XML skeleton, Mermaid + PlantUML syntax with validation)
- Create: `packages/exporters/tests/diagram.test.ts`

**Interfaces:**
- Consumes: `diagramType` (`roadmap`/`vsm`/`wbs`/`safe-pi`/`workflow`), `sourceData`, `format` (`miro`/`mural`/`lucidchart`/`drawio`/`vsdx`/`mermaid`/`plantuml`).
- Produces: `data.content` (string) + `data.validation` (`{valid, errors[]}`); `.drawio` has `mxfile` root; `.vsdx` well-formed XML; invalid Mermaid/PlantUML → `ok:false`.

- [ ] **Step 1: Write the failing test** — assert: `.drawio` output is well-formed XML with `<mxfile>` root and contains a swimlane + status-styled cell; `.vsdx` output is well-formed XML; Mermaid `graph TD` valid; invalid Mermaid → `ok:false`; Miro payload has `board` + `widgets`.
  Run: `npx vitest run packages/exporters/tests/diagram.test.ts` — FAIL.
- [ ] **Step 2: Implement `generateDiagram` in `packages/exporters/src/diagram.ts`** — deterministic auto-layout coordinates (x/y increment per node), swimlanes as groups, status styling (color per status), format-specific serializers, Mermaid/PlantUML syntax validation (balanced braces / fenced blocks).
- [ ] **Step 3: Run test; expected PASS.** `tsc -b packages/exporters` exit 0.
- [ ] **Step 4: Commit** `git add packages/exporters/src/diagram.ts packages/exporters/tests/diagram.test.ts; git commit -m "feat(exporters): add diagram & whiteboard engine (Module 14)"`

### Task 9: `document_exporter` tool handler + HITL `dry_run` + audit + tests

**Files:**
- Create: `packages/exporters/src/document-exporter.ts` (`documentExporterHandler(input, guard, deps)`)
- Create: `packages/exporters/tests/document-exporter.test.ts`
- Modify: `packages/exporters/src/index.ts` (export handler + deps)

**Interfaces:**
- Consumes: parsed `DocumentExporterInput`, `HitlGuard`, deps `{ auditLogger, actorId }`.
- Produces: `ToolResponseSchema` envelope; dry_run returns `{dryRun:true, confirmationToken, idempotencyKey, preview:{wouldExport:true,format}}` and writes NO file; confirmed writes file via the generators, logs audit entry; replay throws.

- [ ] **Step 1: Write the failing test** — `dry_run=true` returns token + key, no file created on disk; confirmed write with fresh token+key creates file and `auditLogger.verifyChain() === true`; reused token throws; reused idempotency key throws; invalid input → `ok:false` validation-error.
  Run: `npx vitest run packages/exporters/tests/document-exporter.test.ts` — FAIL.
- [ ] **Step 2: Implement `documentExporterHandler`** — validate input; `enforcer.enforce(guard)` (propagate replay errors); dry_run → preview + audit log (dryRun true); confirmed → call the right generator (`exportDocument`/`exportXlsx`/`exportPdf`/renderers), write file to `./dist/exports/` (or cwd subdir), audit log (dryRun false), return flattened data.
- [ ] **Step 3: Run test; expected PASS.** `tsc -b packages/exporters` exit 0.
- [ ] **Step 4: Commit** `git add packages/exporters/src/document-exporter.ts packages/exporters/src/index.ts packages/exporters/tests/document-exporter.test.ts; git commit -m "feat(exporters): add document_exporter tool with HITL dry_run + audit logging"`

### Task 10: Wire into `packages/server` stdio transport + full build + test + commit Phase 4

**Files:**
- Modify: `packages/server/src/transports/stdio.ts` (import 2 new handlers + schemas, instantiate exporters deps, register `diagram_and_whiteboard_generator` and `document_exporter` with `schema.shape`, HITL `dryRun: true` + audit logger)
- Modify: `packages/server/package.json` (add `@cadence-os/mcp-exporters": "*"`)
- Modify: `packages/server/tsconfig.json` (add path mapping `@cadence-os/mcp-exporters": ["../exporters/dist/index.d.ts"]`)

**Interfaces:**
- Consumes: `DocumentExporterDeps`, `DiagramAndWhiteboardGeneratorDeps` (`{ auditLogger, actorId }`).
- Produces: two new `server.tool(...)` registrations in stdio.ts.

- [ ] **Step 1: Modify `packages/server/package.json` + `packages/server/tsconfig.json`** (dependency + path mapping, mirroring how `@cadence-os/mcp-rag` was added).
- [ ] **Step 2: Wire the two tools into `packages/server/src/transports/stdio.ts`** — import schemas from `@cadence-os/mcp-core`, handlers from `@cadence-os/mcp-exporters`, instantiate `AuditLogger` from `../security/audit-log`, register with `.shape`, HITL `dryRun: true`.
- [ ] **Step 3: Run `npm run build` at root; confirm `tsc -b` exit 0.**
- [ ] **Step 4: Run `npm test` at root; confirm 100% pass.**
- [ ] **Step 5: Commit** `git add packages/server/... packages/exporters/src/index.ts; git commit -m "feat(server): wire diagram_and_whiteboard_generator + document_exporter into stdio transport"` then `git commit -m "feat: Phase 4 export & diagram engine"` (or combine into the Phase 4 commit).
