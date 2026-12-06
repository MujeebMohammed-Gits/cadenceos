// @cadence-os/mcp-rag — VectorStore interface
//
// Pluggable storage behind the same adapter:
//   * JsonVectorStore  — zero-dependency local store (JSON + in-memory BM25)
//   * PgVectorStore    — pgvector-ready stub for Enterprise Cloud (offline-safe)
export interface MetadataFilter {
  sector?: string;
  client?: string;
  projectId?: string;
  artifactType?: string;
  confidentiality?: string;
}

export interface SearchResult {
  docId: string;
  section: string;
  page: number;
  snippet: string;
  score: number;
  metadata: Record<string, unknown>;
}

export interface VectorStoreDoc {
  docId: string;
  section: string;
  page: number;
  content: string;
  metadata: Record<string, unknown>;
  vector: number[];
}

export interface VectorStore {
  upsert(doc: VectorStoreDoc): Promise<void>;
  delete(docId: string): Promise<void>;
  vectorSearch(vector: number[], topK: number, filter?: MetadataFilter): Promise<SearchResult[]>;
  bm25(query: string, topK: number, filter?: MetadataFilter): Promise<SearchResult[]>;
}
