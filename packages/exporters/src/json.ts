// @cadence-os/mcp-exporters — JSON renderer
export type ExportJsonInput = {
  format: "json";
  content: Record<string, unknown>;
  fileName?: string;
  workspaceId: string;
};

export type ExportJsonResult = {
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

export function exportJson(input: ExportJsonInput): ExportJsonResult {
  const meta = {
    tool: "document_exporter",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: false,
    tokensUsed: 0,
  };

  try {
    const content = JSON.stringify(input.content, null, 2);
    const fileName = input.fileName || "document.json";

    return {
      ok: true,
      data: {
        filePath: `./dist/exports/${fileName}`,
        content,
        size: Buffer.byteLength(content),
        format: "json",
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "json-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
