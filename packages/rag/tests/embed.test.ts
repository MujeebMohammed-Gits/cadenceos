// @cadence-os/mcp-rag — Embedder interface + HashEmbedder tests
import { describe, it, expect } from "vitest";
import { HashEmbedder } from "../src/embed/hash";
import type { Embedder } from "../src/embed/embedder";

describe("HashEmbedder", () => {
  it("implements the Embedder interface", () => {
    const e: Embedder = new HashEmbedder();
    expect(typeof e.embed).toBe("function");
    expect(typeof e.dimension).toBe("number");
  });

  it("is deterministic", async () => {
    const e = new HashEmbedder();
    const v1 = await e.embed("RFP section 1");
    const v2 = await e.embed("RFP section 1");
    expect(v1).toEqual(v2);
  });

  it("has fixed dimension 256", async () => {
    const e = new HashEmbedder();
    expect(e.dimension).toBe(256);
    expect((await e.embed("x")).length).toBe(256);
  });

  it("produces unit-length vectors", async () => {
    const e = new HashEmbedder();
    const v = await e.embed("any text");
    const mag = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    expect(mag).toBeCloseTo(1, 6);
  });

  it("distinguishes different texts", async () => {
    const e = new HashEmbedder();
    const a = await e.embed("alpha");
    const b = await e.embed("beta");
    expect(a).not.toEqual(b);
  });
});
