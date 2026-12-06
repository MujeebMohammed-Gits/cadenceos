// @cadence-os/mcp-rag — Embedder interface
//
// Contract for turning text into a fixed-dimension vector. Implementations:
//   * HashEmbedder  — deterministic, zero-dependency, offline (tests / CLI mode)
//   * OpenAIEmbedder — interface stub for cloud mode (see store/pg-vector-store note)
export interface Embedder {
  embed(text: string): Promise<number[]>;
  readonly dimension: number;
}
