// @cadence-os/mcp-rag — Deterministic offline/hash embedder
//
// Produces fixed-dimension, unit-length vectors from text using a hash-based
// projection. Same input always yields the same vector; no external model,
// network, or native dependency required. Used for tests and offline CLI mode.
import type { Embedder } from "./embedder.js";

export class HashEmbedder implements Embedder {
  readonly dimension = 256;

  async embed(text: string): Promise<number[]> {
    const vec = new Array(this.dimension).fill(0);
    const tokens = text.toLowerCase().split(/[\s\p{P}]+/u).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const hash = hashString(`${tokens[i]}|${i}`);
      for (let j = 0; j < this.dimension; j++) {
        // Mix one bit of the hash into each dimension deterministically.
        vec[j] += (hash >>> j) & 1 ? 1 : -1;
      }
    }
    // Normalize to unit cosine length so dot product == cosine similarity.
    let mag = 0;
    for (let j = 0; j < this.dimension; j++) mag += vec[j] * vec[j];
    mag = Math.sqrt(mag) || 1;
    for (let j = 0; j < this.dimension; j++) vec[j] /= mag;
    return vec;
  }
}

function hashString(s: string): number {
  let h = 0x811c_9dc5; // FNV offset basis
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x0100_0193); // FNV prime
  }
  return h >>> 0;
}
