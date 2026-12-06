# Phase 4: Native Document Export Engine & Diagram/Whiteboard Engine

**Goal:** Add Phase 4 — a native document export engine (`packages/exporters`, `@cadence-os/mcp-exporters`) producing `.docx`, `.xlsx`, `.pdf`, Markdown, JSON, CSV, plus Module 14's diagram & whiteboard engine (`diagram_and_whiteboard_generator`) producing Miro/Mural/Lucidchart/Draw.io/Mermaid/PlantUML artifacts, both wired into `packages/server` stdio transport with HITL `dry_run` + hash-chained `AuditLogger`, committed to `master` with 100% build + test pass, then stop before Phase 5.

**Architecture:** Mirror `packages/rag` exactly: a new monorepo workspace package `packages/exporters` with composite tsconfig + root project reference; zod strict schemas added to `packages/core/src/schemas.ts` (Module 14 diagrams + Module 16 exports); pure-JS generators (`docx`, `exceljs`, `pdf-lib`) returning `ToolResponseSchema` envelopes `{ok,data,error,meta}`; HITL `HitlEnforcer` (dryRun default true, single-use confirmation token + idempotency key, replay rejected by throwing) + `AuditLogger` on mutating tools (file writes, Miro board writes); read-only tools for Mermaid/PlantUML syntax validation. Wired into `packages/server/src/transports/stdio.ts` via `server.tool(schema.shape, handler)` mirroring Module 15.

**Tech Stack:** TypeScript, Node 22+, ESM, zod, vitest, `docx`, `exceljs`, `pdf-lib`.

**Spec:** this document; execution per `C:\Projects\plans\pasted-content-id-2113-we-are-stateful-acorn.md` Phase 4 scope.

## Global Constraints
- ESM `"type": "module"` everywhere; composite tsconfig project references; root workspaces include `packages/exporters`; root `tsconfig.json` references `./packages/exporters`.
- zod strict schemas + `ToolResponseSchema` envelopes; `TraceMetaSchema` for `meta`.
- HITL `dryRun` default true; single-use `confirmationToken` + `idempotencyKey`; replay rejected (throw, not `ok:false`).
- Hash-chained immutable `AuditLogger` entries on mutating tool calls; `verifyChain() === true` after mutating calls.
- Zero headless-browser dependency: PDF via `pdf-lib` pure-JS.
- Visio/Draw.io: `.drawio` XML primary (valid single XML file, `mxfile` root, deterministic auto-layout coordinates, swimlanes, status styling); `.vsdx` XML skeleton (document XML only, no OPC ZIP wrapper).
- Tests: Vitest in `packages/exporters/tests/**/*.test.ts`; `npm run build` + `npm test` 100% pass; commit Phase 4 to `master`; stop before Phase 5.

## Approaches considered
1. **PDF library:** `pdf-lib` (chosen) vs `pdfmake`. `pdf-lib` is pure-JS, programmatic drawing API, zero browser, small dependency surface, runs cleanly on Windows & Docker. `pdfmake` is font/layout-heavy and pulls more weight.
2. **Visio format:** `.drawio` XML primary (chosen) + `.vsdx` XML skeleton. Real `.vsdx` is an OPC ZIP needing a zip implementation; `.drawio` is a single valid XML file. `.vsdx` skeleton = valid inner document XML, no ZIP wrapper.
3. **Export tool shape:** one `document_exporter` tool with a `format` field (chosen) vs one tool per format. One tool mirrors Module 15's compact registration and keeps the server surface small.

## Review Focus (each pinned to a test)
1. `.docx` binary header/structure valid (`PK` ZIP magic + parseable `document.xml`) — `packages/exporters/tests/docx.test.ts`.
2. `.xlsx` valid (`PK` ZIP magic + `workbook.xml` + sheet XML) with live Excel formulas present — `packages/exporters/tests/xlsx.test.ts`.
3. `.pdf` valid (`%PDF-` header + `%%EOF` trailer bytes) — `packages/exporters/tests/pdf.test.ts`.
4. `.drawio` well-formed XML with `mxfile` root — `packages/exporters/tests/diagram.test.ts`.
5. `.vsdx` XML skeleton well-formed — `packages/exporters/tests/diagram.test.ts`.
6. Mermaid/PlantUML syntax validation rejects invalid diagrams (`ok:false`) — `packages/exporters/tests/diagram.test.ts`.
7. HITL `dry_run=true` returns preview token + key without mutating (no file written) — `packages/exporters/tests/document-exporter.test.ts`, `diagram.test.ts`.
8. HITL replay rejection throws on reused confirmation token / idempotency key — `packages/exporters/tests/document-exporter.test.ts`.
9. Audit log chain verifies after mutating calls — `packages/exporters/tests/document-exporter.test.ts`.
10. Markdown/JSON/CSV renderers produce well-formed output matching input — `packages/exporters/tests/markdown.test.ts`, `json.test.ts`, `csv.test.ts`.

## Parts decided (as decided above)
- `packages/exporters/src/{docx,xlsx,pdf,markdown,json,csv,diagram,index,hitl}.ts`
- Module 14 schemas (`diagram_and_whiteboard_generator`) + Module 16 schemas (`document_exporter`) in `packages/core/src/schemas.ts`.
- `diagram_and_whiteboard_generator` + `document_exporter` registered in `packages/server/src/transports/stdio.ts`.

## What's left to the builder
- Exact fixture content for SOW/RFP/PID/charter/steering-report `.docx`; rate-card/EVM/capacity/RAID `.xlsx`; executive-status/compliance-matrix/release-signoff `.pdf`.
- Deterministic auto-layout coordinate algorithm for `.drawio` swimlanes.
- Whether `document_exporter` writes to a temp/output dir (default `./dist/exports/` or cwd subdir) — builder picks, documented in code.
