// @cadence-os/mcp-exporters — CSV renderer
export type ExportCsvInput = {
  format: "csv";
  content: Record<string, unknown>;
  fileName?: string;
  workspaceId: string;
};

export type ExportCsvResult = {
  ok: boolean;
  data?: { filePath: string; content: string; size: number; format: string };
  error?: { code: string; message: string };
  meta: {
    tool: string;
    version: string;
    traceId: string;
    dryRun: boolean;
    tokensUsed: number;
  };
};

function escapeCsv(value: unknown): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCsv(input: ExportCsvInput): ExportCsvResult {
  const meta = {
    tool: "document_exporter",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: false,
    tokensUsed: 0,
  };

  try {
    const rows = input.content.rows as unknown[][] | undefined;
    const fileName = input.fileName || "document.csv";

    if (!rows || rows.length === 0) {
      const content = "";
      return {
        ok: true,
        data: {
          filePath: `./dist/exports/${fileName}`,
          content,
          size: 0,
          format: "csv",
        },
        meta: { ...meta, dryRun: false },
      };
    }

    const content = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");

    return {
      ok: true,
      data: {
        filePath: `./dist/exports/${fileName}`,
        content,
        size: Buffer.byteLength(content),
        format: "csv",
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "csv-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
