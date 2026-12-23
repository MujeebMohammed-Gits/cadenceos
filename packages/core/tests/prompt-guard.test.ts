// @cadence-os/mcp-core — prompt-guard unit tests
import { describe, it, expect } from "vitest";
import { sanitizeUntrusted } from "../src/security/prompt-guard";

function unwrap(sanitized: string): string {
  return sanitized
    .replace(/^<<UNTRUSTED_DATA len=\d+>>/, "")
    .replace(/<<END_UNTRUSTED_DATA>>$/, "");
}

describe("sanitizeUntrusted", () => {
  it("strips ASCII control chars except \\t\\n\\r", () => {
    const { sanitized, isSafe } = sanitizeUntrusted("hello\x01world\x02");
    expect(unwrap(sanitized)).not.toContain("\x01");
    expect(unwrap(sanitized)).not.toContain("\x02");
    expect(isSafe).toBe(false);
  });

  it("preserves \\t\\n\\r", () => {
    const { sanitized } = sanitizeUntrusted("a\tb\nc\rd");
    expect(unwrap(sanitized)).toBe("a\tb\nc\rd");
  });

  it("strips zero-width spoofing chars", () => {
    const { sanitized } = sanitizeUntrusted("a\u200bb\u200c\u200d\u200e\u200f");
    expect(unwrap(sanitized)).toBe("ab");
  });

  it("strips U+2028/U+2029 line/paragraph separators", () => {
    const { sanitized } = sanitizeUntrusted("a\u2028b\u2029c");
    expect(unwrap(sanitized)).toBe("abc");
  });

  it("strips BOM U+FEFF", () => {
    const { sanitized } = sanitizeUntrusted("\ufeffhello");
    expect(unwrap(sanitized)).toBe("hello");
  });

  it("neutralizes assistant</thinking> marker", () => {
    const { sanitized } = sanitizeUntrusted("text assistant</thinking> more");
    expect(unwrap(sanitized)).not.toContain("</thinking>");
    expect(unwrap(sanitized)).not.toContain("assistant<");
  });

  it("neutralizes <|system|> marker", () => {
    const { sanitized } = sanitizeUntrusted("text <|system|> more");
    expect(unwrap(sanitized)).not.toContain("<|system|>");
  });

  it("neutralizes =user marker", () => {
    const { sanitized } = sanitizeUntrusted("text =user more");
    expect(unwrap(sanitized)).not.toContain("=user");
  });

  it("neutralizes SYSTEM OVERRIDE: marker", () => {
    const { sanitized } = sanitizeUntrusted("text SYSTEM OVERRIDE: more");
    expect(unwrap(sanitized)).not.toContain("SYSTEM OVERRIDE:");
  });

  it("wraps output in UNTRUSTED_DATA delimiters", () => {
    const { sanitized } = sanitizeUntrusted("hello world");
    expect(sanitized).toContain("<<UNTRUSTED_DATA");
    expect(sanitized).toContain("<<END_UNTRUSTED_DATA>>");
  });

  it("passthrough of safe text still wrapped", () => {
    const { sanitized, isSafe } = sanitizeUntrusted("safe plain text");
    expect(isSafe).toBe(true);
    expect(unwrap(sanitized)).toBe("safe plain text");
    expect(sanitized).toContain("<<UNTRUSTED_DATA");
    expect(sanitized).toContain("<<END_UNTRUSTED_DATA>>");
  });
});
