// @cadence-os/mcp-rag — public API
export type { Embedder } from "./embed/embedder.js";
export { HashEmbedder } from "./embed/hash.js";
export type {
  MetadataFilter,
  SearchResult,
  VectorStoreDoc,
  VectorStore,
} from "./store/vector-store.js";
export { JsonVectorStore } from "./store/json-vector-store.js";
export { PgVectorStore, StoreUnavailableError } from "./store/pg-vector-store.js";
export type { RetrievedResult } from "./retrieval/hybrid.js";
export { HybridRetriever } from "./retrieval/hybrid.js";
export type { Chunk } from "./ingestion/chunker.js";
export { chunkWithOverlap } from "./ingestion/chunker.js";
export type {
  IngestDocument,
  IngestOptions,
  IngestOutput,
} from "./ingestion/pipeline.js";
export { ingestKnowledgeBase } from "./ingestion/pipeline.js";
export type {
  DecisionMemory,
  StoreDecisionInput,
  StoreDecisionOutput,
  RetrieveOptions,
} from "./episodic-memory/store.js";
export { EpisodicMemoryStore } from "./episodic-memory/store.js";
export type { KnowledgeBaseIngestorDeps } from "./tools/knowledge-base-ingestor.js";
export type { PrecedentAndClauseRetrieverDeps } from "./tools/precedent-and-clause-retriever.js";
export type { ProjectMemoryManagerDeps } from "./tools/project-memory-manager.js";
export { knowledgeBaseIngestorHandler } from "./tools/knowledge-base-ingestor.js";
export { precedentAndClauseRetrieverHandler } from "./tools/precedent-and-clause-retriever.js";
export { projectMemoryManagerHandler } from "./tools/project-memory-manager.js";
