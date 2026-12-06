// @cadence-os/mcp-exporters — Markdown renderer
export type ExportMarkdownInput = {
  format: "markdown";
  content: Record<string, unknown>;
  fileName?: string;
  workspaceId: string;
};

export type ExportMarkdownResult = {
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

export function exportMarkdown(
  input: ExportMarkdownInput,
): ExportMarkdownResult {
  const meta = {
    tool: "document_exporter",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: false,
    tokensUsed: 0,
  };

  try {
    const title = String(input.content.title ?? "Untitled");
    const sections = input.content.sections as
      | Array<{ heading?: string; body?: string }>
      | undefined;

    const lines: string[] = [`# ${title}`, ""];
    for (const section of sections ?? []) {
      if (section.heading) {
        lines.push(`## ${section.heading}`, "");
      }
      if (section.body) {
        lines.push(section.body, "");
      }
    }

    const content = lines.join("\n");
    const fileName = input.fileName || "document.md";

    return {
      ok: true,
      data: {
        filePath: `./dist/exports/${fileName}`,
        content,
        size: Buffer.byteLength(content),
        format: "markdown",
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "markdown-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
