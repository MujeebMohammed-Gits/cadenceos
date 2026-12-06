// @cadence-os/mcp-rag — public API
export type { Embedder } from "./embed/embedder";
export { HashEmbedder } from "./embed/hash";
export type {
  MetadataFilter,
  SearchResult,
  VectorStoreDoc,
  VectorStore,
} from "./store/vector-store";
export { JsonVectorStore } from "./store/json-vector-store";
export { PgVectorStore, StoreUnavailableError } from "./store/pg-vector-store";
export type { RetrievedResult } from "./retrieval/hybrid";
export { HybridRetriever } from "./retrieval/hybrid";
export type { Chunk } from "./ingestion/chunker";
export { chunkWithOverlap } from "./ingestion/chunker";
export type {
  IngestDocument,
  IngestOptions,
  IngestOutput,
} from "./ingestion/pipeline";
export { ingestKnowledgeBase } from "./ingestion/pipeline";
export type {
  DecisionMemory,
  StoreDecisionInput,
  StoreDecisionOutput,
  RetrieveOptions,
} from "./episodic-memory/store";
export { EpisodicMemoryStore } from "./episodic-memory/store";
export type { KnowledgeBaseIngestorDeps } from "./tools/knowledge-base-ingestor";
export type { PrecedentAndClauseRetrieverDeps } from "./tools/precedent-and-clause-retriever";
export type { ProjectMemoryManagerDeps } from "./tools/project-memory-manager";
export { knowledgeBaseIngestorHandler } from "./tools/knowledge-base-ingestor";
export { precedentAndClauseRetrieverHandler } from "./tools/precedent-and-clause-retriever";
export { projectMemoryManagerHandler } from "./tools/project-memory-manager";
