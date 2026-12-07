// @cadence-os/mcp-rag — HybridRetriever (BM25 + vector + RRF)
//
// Fuses lexical (BM25) and semantic (vector) search with Reciprocal Rank
// Fusion, applying MetadataFilter to both retrievers before fusion so
// multi-tenant isolation is preserved. Every result carries doc_id/section/
// page citations and a 0–1 confidence derived from its fused RRF rank.
import type {
  Embedder,
  MetadataFilter,
  SearchResult,
  VectorStore,
} from "../index.js";

const RRF_K = 60;
// Confidence = rrfScore * 30; max rrfScore = 1/60 + 1/60 = 1/30 → confidence 1.
const CONFIDENCE_SCALE = 30;

export interface RetrievedResult {
  docId: string;
  section: string;
  page: number;
  snippet: string;
  confidence: number;
  citation: { docId: string; section: string; page: number };
}

export class HybridRetriever {
  constructor(
    private readonly store: VectorStore,
    private readonly embedder: Embedder,
  ) {}

  async retrieve(
    query: string,
    opts: { topK?: number; filter?: MetadataFilter } = {},
  ): Promise<RetrievedResult[]> {
    const { topK = 5, filter } = opts;
    const fetchN = Math.max(topK * 2, 10);

    const vector = await this.embedder.embed(query);
    const [vectorResults, bm25Results] = await Promise.all([
      this.store.vectorSearch(vector, fetchN, filter),
      this.store.bm25(query, fetchN, filter),
    ]);

    const rankV = new Map<string, number>();
    vectorResults.forEach((r, i) => rankV.set(r.docId, i + 1));
    const rankB = new Map<string, number>();
    bm25Results.forEach((r, i) => rankB.set(r.docId, i + 1));

    const docIds = new Set([...rankV.keys(), ...rankB.keys()]);

    // Prefer vector-search entry data (semantic relevance), fall back to BM25.
    const entryByDoc = new Map<string, SearchResult>();
    for (const r of bm25Results) entryByDoc.set(r.docId, r);
    for (const r of vectorResults) entryByDoc.set(r.docId, r);

    const scored: Array<{ docId: string; score: number }> = [];
    const absent = fetchN + 1;
    for (const docId of docIds) {
      const rv = rankV.get(docId) ?? absent;
      const rb = rankB.get(docId) ?? absent;
      const score = 1 / (RRF_K + rv) + 1 / (RRF_K + rb);
      scored.push({ docId, score });
    }
    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, topK).map(({ docId, score }) => {
      const entry = entryByDoc.get(docId)!;
      return {
        docId: entry.docId,
        section: entry.section,
        page: entry.page,
        snippet: entry.snippet,
        confidence: Math.min(1, score * CONFIDENCE_SCALE),
        citation: { docId: entry.docId, section: entry.section, page: entry.page },
      };
    });
  }
}
