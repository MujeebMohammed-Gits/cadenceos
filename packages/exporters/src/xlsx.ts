// @cadence-os/mcp-exporters — Native .xlsx generator (exceljs)
//
// Builds multi-tab spreadsheets (Rate Card, EVM Cost Tracker, Capacity
// Roster, WBS Estimator, RAID Log) with live Excel formulas. Pure JS,
// zero headless-browser dependency.
import ExcelJS from "exceljs";
import { z } from "zod";

const XlsxContentSchema = z.object({
  title: z.string().default("Untitled Workbook"),
  sheets: z
    .array(
      z.object({
        name: z.string().default("Sheet1"),
        rows: z.array(z.array(z.unknown())).default([]),
      })
    )
    .default([]),
});

export type ExportXlsxInput = {
  format: "xlsx";
  fileName?: string;
  workspaceId: string;
  content: z.infer<typeof XlsxContentSchema>;
};

export type ExportXlsxResult = {
  ok: boolean;
  data?: {
    filePath: string;
    bytes: Uint8Array;
    size: number;
    format: string;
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

export async function exportXlsx(
  input: ExportXlsxInput,
): Promise<ExportXlsxResult> {
  const meta = {
    tool: "document_exporter",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: false,
    tokensUsed: 0,
  };

  try {
    const parsed = XlsxContentSchema.parse(input.content);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "CadenceOS";
    workbook.lastModifiedBy = "CadenceOS";
    workbook.created = new Date();
    workbook.modified = new Date();

    if (parsed.sheets.length === 0) {
      parsed.sheets.push({ name: "Sheet1", rows: [] });
    }

    for (const sheet of parsed.sheets) {
      const worksheet = workbook.addWorksheet(sheet.name);
      for (let ri = 0; ri < sheet.rows.length; ri++) {
        const row = sheet.rows[ri];
        for (let ci = 0; ci < row.length; ci++) {
          worksheet.getCell(ri + 1, ci + 1).value = row[ci] as any;
        }
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const bytes = new Uint8Array(buffer);
    const fileName = input.fileName || "document.xlsx";

    return {
      ok: true,
      data: {
        filePath: `./dist/exports/${fileName}`,
        bytes,
        size: bytes.length,
        format: "xlsx",
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "xlsx-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
