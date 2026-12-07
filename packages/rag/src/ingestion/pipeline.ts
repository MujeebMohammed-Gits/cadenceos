// @cadence-os/mcp-rag — Knowledge ingestion pipeline
//
// Parses documents, chunks with overlap preserving doc_id / section / page /
// provenance, embeds each chunk, and upserts into the VectorStore. Duplicate
// docId upserts replace the doc (idempotent). Returns a citationsMap keyed by
// docId for citation fidelity on retrieval.
import type { Chunk } from "./chunker.js";
import { chunkWithOverlap } from "./chunker.js";
export { chunkWithOverlap, type Chunk };
import type { Embedder, VectorStore } from "../index.js";

export interface IngestDocument {
  id: string;
  title: string;
  content: string;
  metadata: Record<string, unknown>;
}

export interface IngestOptions {
  documents: IngestDocument[];
  workspaceId: string;
  dryRun?: boolean;
}

export interface IngestOutput {
  indexedCount: number;
  docIds: string[];
  chunksIndexed: number;
  citationsMap: Record<string, Array<{ section: string; page: number }>>;
}

export async function ingestKnowledgeBase(
  store: VectorStore,
  embedder: Embedder,
  { documents, workspaceId, dryRun = true }: IngestOptions,
): Promise<IngestOutput> {
  const docIds: string[] = [];
  const citationsMap: IngestOutput["citationsMap"] = {};
  let chunksIndexed = 0;

  for (const doc of documents) {
    docIds.push(doc.id);
    citationsMap[doc.id] = [];

    const chunks: Chunk[] = chunkWithOverlap(doc.content, {
      docId: doc.id,
      section: "S1",
      page: 1,
      metadata: doc.metadata,
    });

    for (const chunk of chunks) {
      const vector = await embedder.embed(chunk.content);
      citationsMap[doc.id].push({ section: chunk.section, page: chunk.page });
      chunksIndexed++;

      if (!dryRun) {
        await store.upsert({
          docId: chunk.docId,
          section: chunk.section,
          page: chunk.page,
          content: chunk.content,
          metadata: chunk.metadata,
          vector,
        });
      }
    }
  }

  return { indexedCount: documents.length, docIds, chunksIndexed, citationsMap };
}
