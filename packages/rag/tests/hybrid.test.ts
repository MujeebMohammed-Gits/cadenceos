// @cadence-os/mcp-rag — HybridRetriever tests
import { describe, it, expect } from "vitest";
import { JsonVectorStore } from "../src/store/json-vector-store";
import { HashEmbedder } from "../src/embed/hash";
import { HybridRetriever } from "../src/retrieval/hybrid";

describe("HybridRetriever", () => {
  it("fuses BM25 + vector and ranks the most relevant doc first", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const r = new HybridRetriever(store, emb);
    await store.upsert({
      docId: "d1",
      section: "S1",
      page: 1,
      content: "RFP submission deadline and evaluation criteria",
      metadata: { client: "acme", artifactType: "rfp" },
      vector: await emb.embed("RFP submission deadline"),
    });
    await store.upsert({
      docId: "d2",
      section: "S2",
      page: 3,
      content: "unrelated catering menu",
      metadata: { client: "acme", artifactType: "menu" },
      vector: await emb.embed("catering menu"),
    });
    const results = await r.retrieve("RFP submission deadline", {
      topK: 5,
      filter: { client: "acme" },
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].docId).toBe("d1");
    expect(results[0].citation).toEqual({ docId: "d1", section: "S1", page: 1 });
    expect(results[0].confidence).toBeGreaterThanOrEqual(0);
    expect(results[0].confidence).toBeLessThanOrEqual(1);
  });

  it("returns empty on empty corpus", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const r = new HybridRetriever(store, emb);
    const results = await r.retrieve("anything", { topK: 5, filter: {} });
    expect(results).toEqual([]);
  });

  it("metadata isolation: client filter excludes other clients", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    const r = new HybridRetriever(store, emb);
    await store.upsert({
      docId: "d1",
      section: "S1",
      page: 1,
      content: "RFP submission deadline",
      metadata: { client: "acme" },
      vector: await emb.embed("RFP submission"),
    });
    await store.upsert({
      docId: "d2",
      section: "S1",
      page: 1,
      content: "RFP submission deadline",
      metadata: { client: "other" },
      vector: await emb.embed("RFP submission"),
    });
    const results = await r.retrieve("RFP submission deadline", {
      topK: 5,
      filter: { client: "acme" },
    });
    expect(results.some((x) => x.docId === "d2")).toBe(false);
  });
});
