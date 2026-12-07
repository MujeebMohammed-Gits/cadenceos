// @cadence-os/mcp-exporters — Module 16: document_exporter tool
//
// Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv)
// with HITL dry_run guard and audit logging. dry_run previews the export
// without writing any file; confirmed write requires single-use
// confirmation token + idempotency key and rejects replay by throwing.
import { z } from "zod";
import {
  type HitlGuard,
  DocumentExporterInputSchema,
  type DocumentExporterInput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort } from "./hitl.js";
import { exportDocument, type ExportDocumentInput } from "./docx.js";
import { exportXlsx, type ExportXlsxInput } from "./xlsx.js";
import { exportPdf, type ExportPdfInput } from "./pdf.js";
import { exportMarkdown, type ExportMarkdownInput } from "./markdown.js";
import { exportJson, type ExportJsonInput } from "./json.js";
import { exportCsv, type ExportCsvInput } from "./csv.js";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

const enforcer = new HitlEnforcer();
const EXPORT_DIR = join(process.cwd(), "dist", "exports");

const PreviewSchema = z.object({
  wouldExport: z.boolean(),
  format: z.string(),
  fileName: z.string(),
});

type DocumentExporterToolData =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: { wouldExport: boolean; format: string; fileName: string };
    }
  | {
      dryRun: false;
      confirmationToken: string;
      idempotencyKey: string;
      filePath: string;
      size: number;
      format: string;
    };

export interface DocumentExporterDeps {
  auditLogger: AuditLoggerPort;
  actorId: string;
}

export async function documentExporterHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: DocumentExporterDeps,
): Promise<{
  ok: boolean;
  data?: DocumentExporterToolData;
  error?: { code: string; message: string };
  meta: {
    tool: string;
    version: string;
    traceId: string;
    dryRun: boolean;
    tokensUsed: number;
  };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "document_exporter";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: DocumentExporterInput;
  try {
    parsed = DocumentExporterInputSchema.parse(input);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "validation-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }

  // HITL enforcement errors (replay, invalid tokens) propagate — callers
  // use .rejects.toThrow() for them.
  const write = enforcer.enforce(guard);

  try {
    if (write.dryRun) {
      const fileName = parsed.fileName || `document.${parsed.format}`;

      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: parsed.workspaceId,
      });

      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: { wouldExport: true, format: parsed.format, fileName },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    // Confirmed write: dispatch to the correct generator.
    let fileBytes: Uint8Array | undefined;
    let fileContent: string | undefined;
    let size = 0;
    let format = parsed.format;

    switch (parsed.format) {
      case "docx": {
        const result = await exportDocument(parsed as unknown as ExportDocumentInput);
        if (!result.ok || !result.data) {
          return { ok: false, error: result.error ?? { code: "docx-error", message: "unknown docx error" }, meta };
        }
        fileBytes = result.data.bytes;
        size = result.data.size;
        break;
      }
      case "xlsx": {
        const result = await exportXlsx(parsed as unknown as ExportXlsxInput);
        if (!result.ok || !result.data) {
          return { ok: false, error: result.error ?? { code: "xlsx-error", message: "unknown xlsx error" }, meta };
        }
        fileBytes = result.data.bytes;
        size = result.data.size;
        break;
      }
      case "pdf": {
        const result = await exportPdf(parsed as unknown as ExportPdfInput);
        if (!result.ok || !result.data) {
          return { ok: false, error: result.error ?? { code: "pdf-error", message: "unknown pdf error" }, meta };
        }
        fileBytes = result.data.bytes;
        size = result.data.size;
        break;
      }
      case "markdown": {
        const result = exportMarkdown(parsed as unknown as ExportMarkdownInput);
        if (!result.ok || !result.data) {
          return { ok: false, error: result.error ?? { code: "markdown-error", message: "unknown markdown error" }, meta };
        }
        fileContent = result.data.content;
        size = result.data.size;
        break;
      }
      case "json": {
        const result = exportJson(parsed as unknown as ExportJsonInput);
        if (!result.ok || !result.data) {
          return { ok: false, error: result.error ?? { code: "json-error", message: "unknown json error" }, meta };
        }
        fileContent = result.data.content;
        size = result.data.size;
        break;
      }
      case "csv": {
        const result = exportCsv(parsed as unknown as ExportCsvInput);
        if (!result.ok || !result.data) {
          return { ok: false, error: result.error ?? { code: "csv-error", message: "unknown csv error" }, meta };
        }
        fileContent = result.data.content;
        size = result.data.size;
        break;
      }
    }

    const fileName = parsed.fileName || `document.${parsed.format}`;
    const filePath = join(EXPORT_DIR, fileName);

    await mkdir(EXPORT_DIR, { recursive: true });
    if (fileBytes) {
      await writeFile(filePath, fileBytes);
    } else if (fileContent !== undefined) {
      await writeFile(filePath, fileContent, "utf8");
    }

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output: { filePath, size, format },
      idempotencyKey: write.idempotencyKey,
      dryRun: false,
      workspaceId: parsed.workspaceId,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        filePath,
        size,
        format,
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    // Replay errors from enforcer.enforce propagate; other errors become
    // ok:false.
    if ((err as Error).message === "fresh confirmation token required" || (err as Error).message === "fresh idempotency key required") {
      throw err;
    }
    return {
      ok: false,
      error: {
        code: "export-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
