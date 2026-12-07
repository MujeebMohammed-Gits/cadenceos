# Module 14 — Native Document Exporters & Whiteboard/Diagram Engine

Tools: `diagram_and_whiteboard_generator`, `document_exporter`.

Purpose: Transform roadmaps/VSM/WBS/SAFe PI boards/workflows into Mermaid,
PlantUML, Miro/Mural/Lucidchart/Draw.io artifacts; export delivery documents
(.docx/.xlsx/.pdf/markdown/json/csv) with HITL dry_run + audit logging for
local file writes.

document_exporter input: format (docx|xlsx|pdf|markdown|json|csv), content,
fileName?, workspaceId, dryRun, confirmationToken, idempotencyKey. Output:
filePath, bytes?, size, format. HITL + audit-logged.
