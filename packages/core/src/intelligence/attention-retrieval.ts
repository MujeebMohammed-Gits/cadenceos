// @cadence-os/mcp-core — Attention-Weighted Semantic & Temporal Scoring
//
// Zero-dependency, deterministic primitives:
//   - Scaled dot-product multi-factor attention weighting
//   - Ebbinghaus temporal decay
//   - Maximal Marginal Relevance (MMR) diversification
//
// All functions are pure and deterministic.

// ---------------------------------------------------------------------------
// Cosine similarity helper
// ---------------------------------------------------------------------------

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) {
    return 0;
  }
  return dot / denom;
}

// ---------------------------------------------------------------------------
// Scaled dot-product attention weighting
// ---------------------------------------------------------------------------

/**
 * Computes softmax attention weights between a query and a set of items.
 * Uses scaled dot-product: softmax(query · embedding / sqrt(d)).
 * Returns weights that sum to 1.
 */
export function attentionWeighting(
  query: number[],
  items: { embedding: number[] }[],
): number[] {
  const n = items.length;
  if (n === 0) {
    return [];
  }

  const d = query.length;
  const scale = Math.sqrt(d);

  // Compute raw attention scores.
  const scores: number[] = items.map((item) => {
    const dot = cosineSimilarity(query, item.embedding);
    return dot / scale;
  });

  // Softmax (numerically stable: subtract max).
  const maxScore = Math.max(...scores);
  const expScores = scores.map((s) => Math.exp(s - maxScore));
  const sumExp = expScores.reduce((a, b) => a + b, 0);

  return expScores.map((e) => e / sumExp);
}

// ---------------------------------------------------------------------------
// Ebbinghaus temporal decay
// ---------------------------------------------------------------------------

/**
 * Applies Ebbinghaus forgetting curve decay to a score.
 * decayed = score * exp(-days / retentionFactor)
 * retentionFactor defaults to 7 days (half-life ~4.85 days).
 */
export function ebbinghausDecay(
  score: number,
  daysSinceAccess: number,
  retentionFactor = 7,
): number {
  if (daysSinceAccess <= 0) {
    return score;
  }
  return score * Math.exp(-daysSinceAccess / retentionFactor);
}

// ---------------------------------------------------------------------------
// Maximal Marginal Relevance (MMR) diversification
// ---------------------------------------------------------------------------

/**
 * Greedy MMR selection: balances relevance to query with diversity among selected items.
 * MMR(i) = lambda * similarity(query, i) - (1 - lambda) * max(similarity(i, selected_j))
 * Returns the IDs of the topK selected items.
 */
export function mmrDiversify(
  queryEmbedding: number[],
  items: { id: string; embedding: number[] }[],
  lambda = 0.7,
  topK: number,
): string[] {
  const n = items.length;
  if (n === 0 || topK <= 0) {
    return [];
  }

  const k = Math.min(topK, n);

  // Precompute relevance (similarity to query).
  const relevance: number[] = items.map((item) =>
    cosineSimilarity(queryEmbedding, item.embedding),
  );

  const selected: string[] = [];
  const remaining = [...items];

  while (selected.length < k && remaining.length > 0) {
    let bestIdx = -1;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const rel = relevance[items.indexOf(remaining[i])];
      // Max similarity to already-selected items.
      let maxSimToSelected = 0;
      for (const selId of selected) {
        const selItem = items.find((it) => it.id === selId);
        if (selItem) {
          const sim = cosineSimilarity(remaining[i].embedding, selItem.embedding);
          if (sim > maxSimToSelected) {
            maxSimToSelected = sim;
          }
        }
      }

      const mmrScore = lambda * rel - (1 - lambda) * maxSimToSelected;
      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) {
      break;
    }

    selected.push(remaining[bestIdx].id);
    remaining.splice(bestIdx, 1);
  }

  return selected;
}
