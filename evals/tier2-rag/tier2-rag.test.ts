// Tier 2 — Hybrid BM25 + Vector retrieval benchmark.
//
// Tests Precision@K, Recall@K, MRR, metadata tenant isolation, and citation
// fidelity on a synthetic RFP/SOW/ADR corpus using the real
// JsonVectorStore + HashEmbedder + HybridRetriever.
import { describe, it, expect } from "vitest";
import { HashEmbedder, JsonVectorStore, HybridRetriever } from "../../packages/rag/src/index";

interface Doc {
  docId: string;
  section: string;
  page: number;
  content: string;
  metadata: Record<string, unknown>;
}

const corpus: Doc[] = [
  // tenant alpha
  {
    docId: "alpha-rfp-001",
    section: "Scope",
    page: 1,
    content: "Sustainability carbon net-zero procurement policy for government digital services.",
    metadata: { tenantId: "alpha", docType: "rfp", sector: "public_gds" },
  },
  {
    docId: "alpha-sow-001",
    section: "Deliverables",
    page: 3,
    content: "Deliverables milestones acceptance criteria and payment schedule for the build phase.",
    metadata: { tenantId: "alpha", docType: "sow", sector: "public_gds" },
  },
  {
    docId: "alpha-adr-001",
    section: "Decision",
    page: 7,
    content: "Architecture decision record: database selection PostgreSQL vs MySQL for the platform.",
    metadata: { tenantId: "alpha", docType: "adr", sector: "public_gds" },
  },
  // tenant beta
  {
    docId: "beta-rfp-001",
    section: "Scope",
    page: 1,
    content: "Sustainability green building energy efficiency and low-carbon construction standards.",
    metadata: { tenantId: "beta", docType: "rfp", sector: "private_enterprise" },
  },
  {
    docId: "beta-sow-001",
    section: "Deliverables",
    page: 2,
    content: "Security penetration testing compliance and SOC2 evidence pack for the delivery.",
    metadata: { tenantId: "beta", docType: "sow", sector: "private_enterprise" },
  },
];

async function buildRetriever() {
  const store = new JsonVectorStore();
  const embedder = new HashEmbedder();
  for (const doc of corpus) {
    const vector = await embedder.embed(doc.content);
    await store.upsert({
      docId: doc.docId,
      section: doc.section,
      page: doc.page,
      content: doc.content,
      metadata: doc.metadata,
      vector,
    });
  }
  return new HybridRetriever(store, embedder);
}

function relevantDocs(query: string): string[] {
  const q = query.toLowerCase();
  return corpus.filter((d) => d.content.toLowerCase().includes(q)).map((d) => d.docId);
}

function precisionAtK(retrievedDocIds: string[], relevant: string[], k: number): number {
  const topK = retrievedDocIds.slice(0, k);
  const hit = topK.filter((id) => relevant.includes(id)).length;
  return k === 0 ? 0 : hit / k;
}

function recallAtK(retrievedDocIds: string[], relevant: string[], k: number): number {
  const topK = retrievedDocIds.slice(0, k);
  const hit = topK.filter((id) => relevant.includes(id)).length;
  return relevant.length === 0 ? 0 : hit / relevant.length;
}

function mrr(retrievedDocIds: string[], relevant: string[]): number {
  const relSet = new Set(relevant);
  for (let i = 0; i < retrievedDocIds.length; i++) {
    if (relSet.has(retrievedDocIds[i])) return 1 / (i + 1);
  }
  return 0;
}

describe("Tier 2 — Hybrid retrieval (Precision@K / Recall@K / MRR)", () => {
  it("retrieves sustainability docs across tenants with high precision", async () => {
    const retriever = await buildRetriever();
    const results = await retriever.retrieve("sustainability", { topK: 5 });
    const retrieved = results.map((r) => r.docId);
    const relevant = relevantDocs("sustainability"); // alpha-rfp-001, beta-rfp-001
    expect(relevant.length).toBe(2);
    expect(precisionAtK(retrieved, relevant, 2)).toBe(1); // both top-2 are relevant
    expect(recallAtK(retrieved, relevant, 5)).toBe(1); // both relevant surface in top-5
    expect(mrr(retrieved, relevant)).toBeGreaterThan(0);
  });

  it("ranks the most relevant document first (MRR check)", async () => {
    const retriever = await buildRetriever();
    const results = await retriever.retrieve("procurement policy", { topK: 5 });
    const retrieved = results.map((r) => r.docId);
    expect(retrieved[0]).toBe("alpha-rfp-001");
    expect(mrr(retrieved, ["alpha-rfp-001"])).toBe(1);
  });
});

describe("Tier 2 — Tenant isolation (metadata filter)", () => {
  it("filters by tenantId so beta docs never appear for alpha queries", async () => {
    const retriever = await buildRetriever();
    const alpha = await retriever.retrieve("sustainability", {
      topK: 5,
      filter: { tenantId: "alpha" },
    });
    const beta = await retriever.retrieve("sustainability", {
      topK: 5,
      filter: { tenantId: "beta" },
    });
    expect(alpha.every((r) => r.docId.startsWith("alpha-"))).toBe(true);
    expect(beta.every((r) => r.docId.startsWith("beta-"))).toBe(true);
    expect(alpha.map((r) => r.docId)).not.toContain("beta-rfp-001");
    expect(beta.map((r) => r.docId)).not.toContain("alpha-rfp-001");
  });
});

describe("Tier 2 — Citation fidelity", () => {
  it("every result carries a citation pointing at a real source doc", async () => {
    const retriever = await buildRetriever();
    const results = await retriever.retrieve("sustainability", { topK: 5 });
    const docIds = new Set(corpus.map((d) => d.docId));
    for (const r of results) {
      expect(r.citation).toBeDefined();
      expect(docIds.has(r.citation.docId)).toBe(true);
      expect(r.citation.docId).toBe(r.docId);
      expect(typeof r.confidence).toBe("number");
      expect(r.confidence).toBeGreaterThanOrEqual(0);
      expect(r.confidence).toBeLessThanOrEqual(1);
    }
  });
});
