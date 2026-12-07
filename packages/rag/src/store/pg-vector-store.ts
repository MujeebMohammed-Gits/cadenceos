// @cadence-os/mcp-rag — PgVectorStore (pgvector-ready stub, offline-safe)
//
// Implements VectorStore against PostgreSQL + pgvector. When no query pool is
// supplied every method throws store-unavailable so the package builds and its
// test suite runs offline without a Postgres instance. When a pool is supplied
// methods map to pgvector SQL:
//   * vector search: ORDER BY embedding <=> $1::vector (cosine distance)
//   * bm25: plainto_tsquery against a tsvector column
//   * MetadataFilter + workspace_id as WHERE clauses
import type {
  MetadataFilter,
  SearchResult,
  VectorStore,
  VectorStoreDoc,
} from "./vector-store.js";

export class StoreUnavailableError extends Error {
  constructor(message = "store-unavailable: pgvector pool not configured") {
    super(message);
    this.name = "StoreUnavailableError";
  }
}

type QueryFn = (
  sql: string,
  params?: unknown[],
) => Promise<{ rows: Array<Record<string, unknown>> }>;

export class PgVectorStore implements VectorStore {
  constructor(private readonly query?: QueryFn) {}

  private requirePool(): void {
    if (!this.query) throw new StoreUnavailableError();
  }

  async upsert(doc: VectorStoreDoc): Promise<void> {
    this.requirePool();
    await this.query!(
      `INSERT INTO rag_documents (doc_id, section, page, content, metadata, embedding)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (doc_id) DO UPDATE SET
         section = EXCLUDED.section,
         page = EXCLUDED.page,
         content = EXCLUDED.content,
         metadata = EXCLUDED.metadata,
         embedding = EXCLUDED.embedding`,
      [doc.docId, doc.section, doc.page, doc.content, JSON.stringify(doc.metadata), doc.vector],
    );
  }

  async delete(docId: string): Promise<void> {
    this.requirePool();
    await this.query!(
      `DELETE FROM rag_documents WHERE doc_id = $1`,
      [docId],
    );
  }

  async vectorSearch(
    vector: number[],
    topK: number,
    filter?: MetadataFilter,
  ): Promise<SearchResult[]> {
    this.requirePool();
    const { where, params } = buildWhere(filter);
    const { rows } = await this.query!(
      `SELECT doc_id, section, page, content, metadata,
              (1 - (embedding <=> $${params.length + 1}::vector)) AS score
       FROM rag_documents
       ${where}
       ORDER BY embedding <=> $${params.length + 1}::vector
       LIMIT $${params.length + 2}`,
      [...params, vector, topK],
    );
    return rows.map((r) => ({
      docId: r.doc_id as string,
      section: r.section as string,
      page: Number(r.page),
      snippet: r.content as string,
      score: Number(r.score),
      metadata: typeof r.metadata === "string" ? JSON.parse(r.metadata) : (r.metadata ?? {}),
    }));
  }

  async bm25(
    query: string,
    topK: number,
    filter?: MetadataFilter,
  ): Promise<SearchResult[]> {
    this.requirePool();
    const { where, params } = buildWhere(filter);
    const { rows } = await this.query!(
      `SELECT doc_id, section, page, content, metadata,
              ts_rank_cd(to_tsvector('english', content), plainto_tsquery($1)) AS score
       FROM rag_documents
       ${where}
       AND to_tsvector('english', content) @@ plainto_tsquery($2)
       ORDER BY score DESC
       LIMIT $${params.length + 2}`,
      [query, query, ...params, topK],
    );
    return rows.map((r) => ({
      docId: r.doc_id as string,
      section: r.section as string,
      page: Number(r.page),
      snippet: r.content as string,
      score: Number(r.score),
      metadata: typeof r.metadata === "string" ? JSON.parse(r.metadata) : (r.metadata ?? {}),
    }));
  }
}

function buildWhere(filter?: MetadataFilter): { where: string; params: unknown[] } {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let i = 1;
  if (filter) {
    for (const [key, value] of Object.entries(filter)) {
      conditions.push(`metadata->>$${i} = $${i + 1}`);
      params.push(key, value);
      i += 2;
    }
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  return { where, params };
}
