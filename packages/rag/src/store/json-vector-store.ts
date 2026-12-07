// @cadence-os/mcp-rag — JsonVectorStore (zero-dependency local store)
//
// In-memory JSON document store backed by:
//   * cosine-similarity vector search over per-chunk vectors
//   * in-memory BM25 inverted index over per-doc full text
// Both honor MetadataFilter for multi-tenant isolation (sector / client /
// project_id / artifact_type / confidentiality). Duplicate docId upserts
// replace the doc (idempotent).
import type {
  MetadataFilter,
  SearchResult,
  VectorStore,
  VectorStoreDoc,
} from "./vector-store.js";

const BM25_K1 = 1.2;
const BM25_B = 0.75;

function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[\s\p{P}]+/u).filter(Boolean);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let ma = 0;
  let mb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    ma += a[i] * a[i];
    mb += b[i] * b[i];
  }
  const denom = Math.sqrt(ma) * Math.sqrt(mb);
  return denom === 0 ? 0 : dot / denom;
}

function matchesFilter(
  metadata: Record<string, unknown>,
  filter: MetadataFilter,
): boolean {
  for (const [key, value] of Object.entries(filter)) {
    if (metadata[key] !== value) return false;
  }
  return true;
}

type StoredDoc = {
  chunks: Array<{
    section: string;
    page: number;
    content: string;
    metadata: Record<string, unknown>;
    vector: number[] | null;
  }>;
  metadata: Record<string, unknown>;
  fullContent: string;
};

export class JsonVectorStore implements VectorStore {
  private docs = new Map<string, StoredDoc>();

  async upsert(doc: VectorStoreDoc): Promise<void> {
    const chunks = [
      {
        section: doc.section,
        page: doc.page,
        content: doc.content,
        metadata: doc.metadata,
        vector: doc.vector ?? null,
      },
    ];
    this.docs.set(doc.docId, {
      chunks,
      metadata: { ...doc.metadata },
      fullContent: doc.content,
    });
  }

  async delete(docId: string): Promise<void> {
    this.docs.delete(docId);
  }

  private matchingDocs(filter?: MetadataFilter): [string, StoredDoc][] {
    const out: [string, StoredDoc][] = [];
    for (const [docId, doc] of this.docs) {
      if (!filter || matchesFilter(doc.metadata, filter)) {
        out.push([docId, doc]);
      }
    }
    return out;
  }

  async vectorSearch(
    vector: number[],
    topK: number,
    filter?: MetadataFilter,
  ): Promise<SearchResult[]> {
    const results: SearchResult[] = [];
    for (const [docId, doc] of this.matchingDocs(filter)) {
      for (const chunk of doc.chunks) {
        if (!chunk.vector) continue;
        const score = cosineSimilarity(vector, chunk.vector);
        results.push({
          docId,
          section: chunk.section,
          page: chunk.page,
          snippet: chunk.content,
          score,
          metadata: { ...chunk.metadata, ...doc.metadata },
        });
      }
    }
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }

  async bm25(
    query: string,
    topK: number,
    filter?: MetadataFilter,
  ): Promise<SearchResult[]> {
    const qTokens = tokenize(query);
    if (qTokens.length === 0) return [];

    const matched = this.matchingDocs(filter);
    const N = matched.length;
    if (N === 0) return [];

    const docFreq = new Map<string, number>();
    interface DocScore {
      docId: string;
      section: string;
      page: number;
      content: string;
      metadata: Record<string, unknown>;
      freq: Map<string, number>;
      length: number;
    }
    const docTokens: DocScore[] = [];
    let totalLength = 0;

    for (const [docId, doc] of matched) {
      const tokens = tokenize(doc.fullContent);
      const freq = new Map<string, number>();
      for (const t of tokens) freq.set(t, (freq.get(t) ?? 0) + 1);
      for (const t of freq.keys()) {
        docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
      }
      totalLength += tokens.length;
      docTokens.push({
        docId,
        section: doc.chunks[0]?.section ?? "",
        page: doc.chunks[0]?.page ?? 0,
        content: doc.fullContent,
        metadata: { ...doc.metadata },
        freq,
        length: tokens.length,
      });
    }

    const avgdl = totalLength / N;
    const idf = (term: string): number => {
      const n = docFreq.get(term) ?? 0;
      return Math.log((N - n + 0.5) / (n + 0.5) + 1);
    };

    const scored: Array<SearchResult & { _score: number }> = [];
    for (const d of docTokens) {
      let score = 0;
      for (const term of qTokens) {
        const tf = d.freq.get(term) ?? 0;
        if (tf === 0) continue;
        const idfVal = idf(term);
        score +=
          (idfVal * tf * (BM25_K1 + 1)) /
          (tf + BM25_K1 * (1 - BM25_B + BM25_B * (d.length / avgdl)));
      }
      if (score > 0) {
        scored.push({
          docId: d.docId,
          section: d.section,
          page: d.page,
          snippet: d.content,
          score,
          metadata: d.metadata,
          _score: score,
        });
      }
    }
    scored.sort((a, b) => b._score - a._score);
    return scored.slice(0, topK).map(({ _score: _, ...r }) => r);
  }
}
