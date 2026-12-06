// @cadence-os/mcp-rag — Chunking with overlap
//
// Splits a document into fixed-size chunks with character overlap. Every chunk
// carries doc_id / section / page / provenance. No empty trailing chunks are
// emitted.
export interface Chunk {
  docId: string;
  section: string;
  page: number;
  chunkIndex: number;
  content: string;
  metadata: Record<string, unknown>;
}

export interface ChunkOptions {
  docId: string;
  section: string;
  page: number;
  chunkSize?: number;
  overlap?: number;
  metadata?: Record<string, unknown>;
}

export function chunkWithOverlap(
  text: string,
  { docId, section, page, chunkSize = 1200, overlap = 200, metadata = {} }: ChunkOptions,
): Chunk[] {
  if (chunkSize <= 0) throw new Error("chunkSize must be positive");
  if (overlap < 0 || overlap >= chunkSize) throw new Error("overlap must be in [0, chunkSize)");

  const chunks: Chunk[] = [];
  let start = 0;
  let chunkIndex = 0;
  const len = text.length;

  while (start < len) {
    const end = Math.min(start + chunkSize, len);
    const content = text.slice(start, end).trimEnd();
    if (content.length > 0) {
      chunks.push({
        docId,
        section,
        page,
        chunkIndex,
        content,
        metadata: { ...metadata },
      });
      chunkIndex++;
    }
    if (end >= len) break;
    start = end - overlap;
    if (start < 0) start = 0;
  }

  return chunks;
}
