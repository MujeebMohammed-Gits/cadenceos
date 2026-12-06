// @cadence-os/mcp-rag — smoke test
import { describe, it, expect } from "vitest";
import { HashEmbedder } from "../src/embed/hash";

describe("rag package smoke", () => {
  it("HashEmbedder produces deterministic fixed-dimension vectors", async () => {
    const e = new HashEmbedder();
    const a = await e.embed("hello world");
    const b = await e.embed("hello world");
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    expect(e.dimension).toBe(a.length);
  });
});
