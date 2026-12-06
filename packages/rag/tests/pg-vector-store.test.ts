// @cadence-os/mcp-rag — PgVectorStore offline-safe tests
import { describe, it, expect } from "vitest";
import { PgVectorStore } from "../src/store/pg-vector-store";

describe("PgVectorStore", () => {
  it("throws store-unavailable when no pool (offline-safe)", async () => {
    const s = new PgVectorStore();
    await expect(
      s.upsert({ docId: "d1", section: "S1", page: 1, content: "x", metadata: {}, vector: [0.1, 0.2] }),
    ).rejects.toThrow(/store-unavailable|pgvector/);
    await expect(s.vectorSearch([0.1, 0.2], 5, {})).rejects.toThrow(
      /store-unavailable|pgvector/,
    );
    await expect(s.bm25("x", 5, {})).rejects.toThrow(/store-unavailable|pgvector/);
  });
});
