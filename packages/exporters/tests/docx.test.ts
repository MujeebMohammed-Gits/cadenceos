// @cadence-os/mcp-exporters — .docx generator tests
import { describe, it, expect } from "vitest";
import { exportDocument } from "../src/docx";
import JSZip from "jszip";

function bytesStartsWithPk(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function bytesContainString(bytes: Uint8Array, s: string): boolean {
  return new TextDecoder().decode(bytes).includes(s);
}

describe("exportDocument (.docx)", () => {
  it("produces a valid .docx ZIP with word/document.xml entry and the SOW title", async () => {
    const result = await exportDocument({
      format: "docx",
      fileName: "sow.docx",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: {
        title: "Statement of Work — Acme Platform Delivery",
        sections: [
          { heading: "Scope", body: "Deliver a cloud-native delivery platform." },
          { heading: "Timeline", body: "12 weeks, three tranches." },
        ],
      },
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const bytes = result.data!.bytes;
    // ZIP local file header signature
    expect(bytesStartsWithPk(bytes)).toBe(true);
    expect(bytes.length).toBeGreaterThan(1000);
    // entry filenames appear uncompressed in ZIP headers
    expect(bytesContainString(bytes, "word/document.xml")).toBe(true);
    expect(bytesContainString(bytes, "[Content_Types].xml")).toBe(true);
    // inflate the document.xml entry via JSZip to verify body text
    const zip = await JSZip.loadAsync(bytes.buffer as ArrayBuffer);
    const docXml = await zip.file("word/document.xml")?.async("string");
    expect(docXml).toBeDefined();
    expect(docXml).toContain("Statement of Work — Acme Platform Delivery");
    expect(docXml).toContain("Deliver a cloud-native delivery platform");
    expect(docXml).toContain("12 weeks, three tranches.");
  });

  it("returns ok:false on invalid content", async () => {
    const result = await exportDocument({
      format: "docx",
      fileName: "bad.docx",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: { title: 123 as unknown as string },
    });

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("docx-error");
  });
});
