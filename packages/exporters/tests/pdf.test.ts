// @cadence-os/mcp-exporters — .pdf generator tests
import { describe, it, expect } from "vitest";
import { exportPdf } from "../src/pdf";
import { PDFDocument } from "pdf-lib";

function bytesStartsWithPdf(bytes: Uint8Array): boolean {
  const sig = new TextDecoder().decode(bytes.slice(0, 5));
  return sig === "%PDF-";
}

function bytesContainEof(bytes: Uint8Array): boolean {
  const text = new TextDecoder().decode(bytes);
  return text.includes("%%EOF");
}

describe("exportPdf (.pdf)", () => {
  it("produces a valid PDF with header, EOF trailer, page, and content stream", async () => {
    const result = await exportPdf({
      format: "pdf",
      fileName: "status-report.pdf",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: {
        title: "Executive Status Report — Q3 Delivery",
        lines: [
          "Overall status: ON_TRACK",
          "CPI: 1.02 | SPI: 0.98",
          "Top risk: vendor dependency on integration API",
        ],
      },
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const bytes = result.data!.bytes;
    // PDF header + trailer
    expect(bytesStartsWithPdf(bytes)).toBe(true);
    expect(bytes.length).toBeGreaterThan(100);
    expect(bytesContainEof(bytes)).toBe(true);

    // Load the PDF back to validate page count and non-empty content streams
    const pdfDoc = await PDFDocument.load(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    expect(pdfDoc.getPageCount()).toBeGreaterThan(0);
    const pages = pdfDoc.getPages();
    expect(pages.length).toBe(1);
    expect(pages[0].node.Contents()).toBeDefined();
    expect(bytes.length).toBeGreaterThan(500);
  });

  it("returns ok:false on invalid content", async () => {
    const result = await exportPdf({
      format: "pdf",
      fileName: "bad.pdf",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: { title: 123 as unknown as string },
    });

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("pdf-error");
  });
});
