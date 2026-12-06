// @cadence-os/mcp-rag — Ingestion pipeline tests
import { describe, it, expect } from "vitest";
import { JsonVectorStore } from "../src/store/json-vector-store";
import { HashEmbedder } from "../src/embed/hash";
import { ingestKnowledgeBase, chunkWithOverlap } from "../src/ingestion/pipeline";

describe("ingestion pipeline", () => {
  it("chunks with overlap, preserves citations, no empty trailing chunk", async () => {
    const chunks = chunkWithOverlap("alpha ".repeat(500) + "beta gamma delta", {
      docId: "d1",
      section: "S1",
      page: 1,
      chunkSize: 100,
      overlap: 20,
      metadata: {},
    });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.content.length > 0)).toBe(true);
    expect(
      chunks.every((c) => c.docId === "d1" && c.section === "S1" && c.page === 1),
    ).toBe(true);
    expect(chunks[chunks.length - 1].content.trim().length).toBeGreaterThan(0);
  });

  it("indexes documents and builds citationsMap", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const out = await ingestKnowledgeBase(store, emb, {
      documents: [
        {
          id: "d1",
          title: "T1",
          content: "delivery governance policy section one two three",
          metadata: {
            sector: "public_gds",
            client: "acme",
            artifactType: "policy",
            confidentiality: "internal",
          },
        },
      ],
      workspaceId: "ws-1",
      dryRun: false,
    });
    expect(out.indexedCount).toBe(1);
    expect(out.docIds).toContain("d1");
    expect(out.chunksIndexed).toBeGreaterThan(0);
    expect(out.citationsMap["d1"]).toBeDefined();
    expect(out.citationsMap["d1"][0]).toMatchObject({ section: "S1", page: 1 });
  });

  it("duplicate docId upsert replaces rather than duplicates", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    await ingestKnowledgeBase(store, emb, {
      documents: [{ id: "d1", title: "T", content: "first version content", metadata: {} }],
      workspaceId: "ws-1",
      dryRun: false,
    });
    await ingestKnowledgeBase(store, emb, {
      documents: [{ id: "d1", title: "T", content: "second version content", metadata: {} }],
      workspaceId: "ws-1",
      dryRun: false,
    });
    const all = await store.bm25("content", 20, {});
    const d1Chunks = all.filter((r) => r.docId === "d1");
    expect(d1Chunks.some((c) => c.snippet.includes("second version"))).toBe(true);
    expect(d1Chunks.some((c) => c.snippet.includes("first version"))).toBe(false);
  });
});
