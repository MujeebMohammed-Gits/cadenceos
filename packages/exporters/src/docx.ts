// @cadence-os/mcp-exporters — Native .docx generator (docx library)
//
// Builds an executive-styled Word document (SOW, RFP, PID, Charter,
// Steering Report) as a ZIP container with word/document.xml. Pure JS,
// zero headless-browser dependency.
import { Document, Packer, Paragraph, TextRun } from "docx";
import { z } from "zod";

const DocxContentSchema = z.object({
  title: z.string().default("Untitled Document"),
  sections: z
    .array(
      z.object({
        heading: z.string().optional(),
        body: z.string().optional(),
      })
    )
    .default([]),
});

export type ExportDocumentInput = {
  format: "docx";
  fileName?: string;
  workspaceId: string;
  content: z.infer<typeof DocxContentSchema>;
};

export type ExportDocumentResult = {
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

export async function exportDocument(
  input: ExportDocumentInput,
): Promise<ExportDocumentResult> {
  const meta = {
    tool: "document_exporter",
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: false,
    tokensUsed: 0,
  };

  try {
    const parsed = DocxContentSchema.parse(input.content);

    const children: Paragraph[] = [
      new Paragraph({
        children: [
          new TextRun({ text: parsed.title, bold: true, size: 32 }),
        ],
      }),
      new Paragraph({
        children: [new TextRun({ text: "", break: 1 })],
      }),
    ];

    for (const section of parsed.sections) {
      if (section.heading) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: section.heading, bold: true, size: 24 }),
            ],
          })
        );
      }
      if (section.body) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: section.body })],
          })
        );
      }
    }

    const doc = new Document({
      sections: [{ children }],
    });

    const buffer = await Packer.toBuffer(doc);
    const bytes = new Uint8Array(buffer);
    const fileName = input.fileName || "document.docx";

    return {
      ok: true,
      data: {
        filePath: `./dist/exports/${fileName}`,
        bytes,
        size: bytes.length,
        format: "docx",
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "docx-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
