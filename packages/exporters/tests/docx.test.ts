// @cadence-os/mcp-exporters — .docx generator tests
import { describe, it, expect } from "vitest";
import { exportDocument } from "../src/docx";
import { inflateRawSync } from "node:zlib";

function bytesStartsWithPk(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function bytesContainString(bytes: Uint8Array, s: string): boolean {
  return new TextDecoder().decode(bytes).includes(s);
}

// docx deflates entry contents; filenames live uncompressed in ZIP headers.
// To inspect XML text we inflate each entry's compressed data.
function inflateDocxXml(bytes: Uint8Array, entryName: string): string | null {
  const haystack = new TextDecoder().decode(bytes);
  const idx = haystack.indexOf(entryName);
  if (idx < 0) return null;
  // Local file header: sig(4) + ver(2) + flags(2) + method(2) + time(2) + date(2) + crc(4) + csize(4) + usize(4) + nlen(2) + clen(2)
  const headerStart = haystack.lastIndexOf("PK\x03\x04", idx);
  if (headerStart < 0) return null;
  const header = bytes.slice(headerStart);
  const flags = header[8] | (header[9] << 8);
  const method = header[10] | (header[11] << 8); // 8 = deflate
  const csize = header.readUInt32LE(18);
  const usize = header.readUInt32LE(22);
  const nlen = header.readUInt16LE(26);
  const clen = header.readUInt16LE(28);
  let offset = 30 + nlen + clen;
  if (flags & 0x0008) {
    // data descriptor: signature + csize + usize
    offset += 12;
  }
  const compressed = bytes.slice(headerStart + offset, headerStart + offset + csize);
  if (method === 8) {
    return new TextDecoder().decode(inflateRawSync(compressed)).toString();
  }
  return new TextDecoder().decode(compressed).toString();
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
    // inflate the document.xml entry to verify body text
    const docXml = inflateDocxXml(bytes, "word/document.xml");
    expect(docXml).not.toBeNull();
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
