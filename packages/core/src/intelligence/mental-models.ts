// @cadence-os/mcp-core — Structured Decision-Theoretic & Systems Mental Models
//
// Zero-dependency, deterministic primitives:
//   - TOPSIS (Multi-Criteria Decision Analysis)
//   - FMEA Risk Priority Number (Severity × Occurrence × Detection)
//   - Cynefin Domain Classifier (Clear, Complicated, Complex, Chaotic)
//   - Second-Order Consequence Matrix
//
// All functions are pure and deterministic.

// ---------------------------------------------------------------------------
// Cynefin Domain Classifier
// ---------------------------------------------------------------------------

export type CynefinDomain = "Clear" | "Complicated" | "Complex" | "Chaotic";

/**
 * Classifies a situation into a Cynefin domain based on agreement, certainty,
 * and complexity scores (each 0-1).
 *
 * Heuristic thresholds:
 *   Clear:       high agreement + high certainty + low complexity
 *   Complicated: high agreement + lower certainty (expert analysis needed)
 *   Complex:     low agreement + medium-high complexity (emergent practice)
 *   Chaotic:     low agreement + low certainty + high complexity
 */
export function cynefinClassifier(
  agreement: number,
  certainty: number,
  complexity: number,
): CynefinDomain {
  if (agreement >= 0.7 && certainty >= 0.7 && complexity <= 0.4) {
    return "Clear";
  }
  if (agreement >= 0.5 && certainty >= 0.4 && complexity <= 0.6) {
    return "Complicated";
  }
  if (agreement < 0.4 && certainty < 0.4 && complexity >= 0.6) {
    return "Chaotic";
  }
  if (agreement < 0.5 && complexity >= 0.4) {
    return "Complex";
  }
  return "Chaotic";
}

// ---------------------------------------------------------------------------
// TOPSIS (Technique for Order of Preference by Similarity to Ideal Solution)
// ---------------------------------------------------------------------------

/**
 * TOPSIS multi-criteria decision analysis.
 *
 * alternatives: matrix of alternatives × criteria (raw values)
 * weights: weight per criterion (sums to 1 ideally, but we normalize internally)
 * benefitCriteria: true if higher is better for that criterion, false if lower is better
 *
 * Returns:
 *   scores: closeness coefficient per alternative (0-1, higher = better)
 *   ranking: indices of alternatives sorted by score descending
 */
export function topsis(
  alternatives: number[][],
  weights: number[],
  benefitCriteria: boolean[],
): { scores: number[]; ranking: number[] } {
  const m = alternatives.length;
  if (m === 0) {
    return { scores: [], ranking: [] };
  }
  const n = alternatives[0].length;

  // Normalize weights.
  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
  const normalizedWeights = weights.map((w) => w / weightSum);

  // Step 1: Normalize the decision matrix (vector normalization).
  const normalized: number[][] = alternatives.map((row) => [...row]);
  for (let j = 0; j < n; j++) {
    const colSqSum = alternatives.reduce((acc, row) => acc + row[j] * row[j], 0);
    const colNorm = Math.sqrt(colSqSum) || 1;
    for (let i = 0; i < m; i++) {
      normalized[i][j] = alternatives[i][j] / colNorm;
    }
  }

  // Step 2: Weighted normalized decision matrix.
  const weighted: number[][] = normalized.map((row, i) =>
    row.map((val, j) => val * normalizedWeights[j]),
  );

  // Step 3: Ideal and anti-ideal solutions.
  const ideal: number[] = [];
  const antiIdeal: number[] = [];
  for (let j = 0; j < n; j++) {
    const col = weighted.map((row) => row[j]);
    const maxVal = Math.max(...col);
    const minVal = Math.min(...col);
    if (benefitCriteria[j]) {
      ideal[j] = maxVal;
      antiIdeal[j] = minVal;
    } else {
      ideal[j] = minVal;
      antiIdeal[j] = maxVal;
    }
  }

  // Step 4: Separation measures.
  const separationIdeal: number[] = [];
  const separationAntiIdeal: number[] = [];
  for (let i = 0; i < m; i++) {
    let distIdeal = 0;
    let distAntiIdeal = 0;
    for (let j = 0; j < n; j++) {
      distIdeal += Math.pow(weighted[i][j] - ideal[j], 2);
      distAntiIdeal += Math.pow(weighted[i][j] - antiIdeal[j], 2);
    }
    separationIdeal[i] = Math.sqrt(distIdeal);
    separationAntiIdeal[i] = Math.sqrt(distAntiIdeal);
  }

  // Step 5: Relative closeness to ideal.
  const scores: number[] = [];
  for (let i = 0; i < m; i++) {
    const denom = separationIdeal[i] + separationAntiIdeal[i];
    scores.push(denom === 0 ? 0 : separationAntiIdeal[i] / denom);
  }

  // Step 6: Ranking (descending by score).
  const ranking = Array.from({ length: m }, (_, i) => i).sort(
    (a, b) => scores[b] - scores[a],
  );

  return { scores, ranking };
}

// ---------------------------------------------------------------------------
// FMEA Risk Priority Number
// ---------------------------------------------------------------------------

export interface FMEAItem {
  severity: number;   // 1-10
  occurrence: number; // 1-10
  detection: number;  // 1-10
}

export interface FMEAResult {
  rpn: number[];      // RPN per item (severity × occurrence × detection)
  ranked: number[];   // indices sorted by RPN descending
}

/**
 * FMEA Risk Priority Number: RPN = Severity × Occurrence × Detection.
 * Returns RPN per item and indices sorted by RPN descending (highest risk first).
 */
export function fmeaRpn(items: FMEAItem[]): FMEAResult {
  const n = items.length;
  const rpn: number[] = items.map((item) => item.severity * item.occurrence * item.detection);
  const ranked = Array.from({ length: n }, (_, i) => i).sort((a, b) => rpn[b] - rpn[a]);
  return { rpn, ranked };
}

// ---------------------------------------------------------------------------
// Second-Order Consequence Matrix
// ---------------------------------------------------------------------------

export interface SecondOrderResult {
  score: number;
  recommendation: string;
}

/**
 * Second-order consequence scoring: score = primary × secondary × likelihood.
 * Returns a score and a text recommendation based on the score band.
 */
export function secondOrderConsequence(
  primaryImpact: number,
  secondaryImpact: number,
  likelihood: number,
): SecondOrderResult {
  const score = primaryImpact * secondaryImpact * likelihood;

  let recommendation: string;
  if (score >= 20) {
    recommendation = "Critical: escalate immediately; second-order effects likely severe.";
  } else if (score >= 10) {
    recommendation = "High: plan mitigation and monitor closely.";
  } else if (score >= 5) {
    recommendation = "Medium: include in risk register and review regularly.";
  } else if (score > 0) {
    recommendation = "Low: accept with periodic review.";
  } else {
    recommendation = "Negligible: no action required.";
  }

  return { score, recommendation };
}
