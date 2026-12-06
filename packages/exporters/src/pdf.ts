// @cadence-os/mcp-exporters — Native .pdf generator (pdf-lib)
//
// Builds executive PDFs (Status Report, Compliance Matrix, Release
// Sign-off pack) as pure-JS PDF bytes. Zero headless-browser dependency;
// runs cleanly on Windows & Docker.
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { z } from "zod";

const PdfContentSchema = z.object({
  title: z.string().default("Untitled Report"),
  lines: z.array(z.string()).default([]),
});

export type ExportPdfInput = {
  format: "pdf";
  fileName?: string;
  workspaceId: string;
  content: z.infer<typeof PdfContentSchema>;
};

export type ExportPdfResult = {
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

export async function exportPdf(
  input: ExportPdfInput,
): Promise<ExportPdfResult> {
  const meta = {
    tool: "document_exporter",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: false,
    tokensUsed: 0,
  };

  try {
    const parsed = PdfContentSchema.parse(input.content);

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    let y = 700;
    page.drawText(parsed.title, {
      x: 50,
      y,
      size: 24,
      font,
      color: rgb(0.15, 0.25, 0.4),
    });
    y -= 40;

    for (const line of parsed.lines) {
      page.drawText(line, {
        x: 50,
        y,
        size: 12,
        font: regularFont,
        color: rgb(0, 0, 0),
      });
      y -= 20;
    }

    const pdfBytes = await pdfDoc.save();
    const bytes = new Uint8Array(pdfBytes);
    const fileName = input.fileName || "document.pdf";

    return {
      ok: true,
      data: {
        filePath: `./dist/exports/${fileName}`,
        bytes,
        size: bytes.length,
        format: "pdf",
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "pdf-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
