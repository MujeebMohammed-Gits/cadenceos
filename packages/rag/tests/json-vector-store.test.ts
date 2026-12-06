// @cadence-os/mcp-rag — JsonVectorStore tests
import { describe, it, expect } from "vitest";
import { JsonVectorStore } from "../src/store/json-vector-store";
import { HashEmbedder } from "../src/embed/hash";

describe("JsonVectorStore", () => {
  it("vectorSearch returns results ordered by cosine similarity", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    await store.upsert({
      docId: "d1",
      section: "S1",
      page: 1,
      content: "delivery risk management",
      metadata: { client: "acme" },
      vector: await emb.embed("delivery risk"),
    });
    await store.upsert({
      docId: "d2",
      section: "S2",
      page: 2,
      content: "unrelated topic",
      metadata: { client: "acme" },
      vector: await emb.embed("unrelated topic"),
    });
    const res = await store.vectorSearch(await emb.embed("delivery risk"), 5, {
      client: "acme",
    });
    expect(res.length).toBeGreaterThan(0);
    expect(res[0].docId).toBe("d1");
  });

  it("bm25 honors metadata filter and excludes other clients", async () => {
    const store = new JsonVectorStore();
    await store.upsert({
      docId: "d1",
      section: "S1",
      page: 1,
      content: "RFP submission deadline",
      metadata: { client: "acme", sector: "public_gds" },
      vector: [0],
    });
    await store.upsert({
      docId: "d2",
      section: "S1",
      page: 1,
      content: "RFP submission deadline",
      metadata: { client: "other", sector: "private_enterprise" },
      vector: [0],
    });
    const res = await store.bm25("RFP submission", 5, { client: "acme" });
    expect(res.every((r) => r.metadata.client === "acme")).toBe(true);
    expect(res.some((r) => r.docId === "d1")).toBe(true);
  });

  it("bm25 matching nothing returns empty", async () => {
    const store = new JsonVectorStore();
    await store.upsert({
      docId: "d1",
      section: "S1",
      page: 1,
      content: "alpha beta",
      metadata: {},
      vector: [0],
    });
    const res = await store.bm25("zzznope", 5, {});
    expect(res).toEqual([]);
  });

  it("delete removes a doc", async () => {
    const store = new JsonVectorStore();
    const emb = new HashEmbedder();
    await store.upsert({
      docId: "d1",
      section: "S1",
      page: 1,
      content: "x",
      metadata: {},
      vector: await emb.embed("x"),
    });
    await store.delete("d1");
    const res = await store.vectorSearch(await emb.embed("x"), 5, {});
    expect(res).toEqual([]);
  });
});
