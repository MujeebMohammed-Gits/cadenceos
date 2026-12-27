// @cadence-os/mcp-core — Anomaly Detection & Statistical Process Control
//
// Zero-dependency, deterministic (seeded) primitives:
//   - Seeded Isolation Forest for outlier detection
//   - Modified MAD Z-score robust outlier detector
//   - CUSUM drift detector
//   - EWMA drift detector
//
// All functions are pure and deterministic.

// ---------------------------------------------------------------------------
// Seeded PRNG (xorshift32)
// ---------------------------------------------------------------------------

let _driftSeed = 1;

function driftSeedRNG(seed: number): void {
  _driftSeed = seed === 0 ? 1 : seed;
}

function driftRand(): number {
  _driftSeed ^= _driftSeed << 13;
  _driftSeed ^= _driftSeed >>> 17;
  _driftSeed ^= _driftSeed << 5;
  return (_driftSeed >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// Isolation Forest (seeded)
// ---------------------------------------------------------------------------

/**
 * Isolation Forest anomaly scoring.
 * Builds `nTrees` isolation trees by recursively partitioning the feature space.
 * Points that are isolated quickly (short average path length) are more anomalous.
 * Returns an anomaly score per point in [0, 1] — higher = more anomalous.
 */
export function isolationForest(
  points: number[][],
  seed: number,
  nTrees = 100,
  subsampleSize = 256,
): number[] {
  driftSeedRNG(seed);

  const n = points.length;
  if (n === 0) {
    return [];
  }
  if (points.length === 0 || points[0].length === 0) {
    return points.map(() => 0);
  }

  const dims = points[0].length;
  const sampleSize = Math.min(subsampleSize, n);

  // Build isolation trees.
  const trees: Array<{ axis: number; split: number; left: number[]; right: number[] }> = [];
  for (let t = 0; t < nTrees; t++) {
    // Subsample indices.
    const indices = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(driftRand() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const subsample = indices.slice(0, sampleSize);

    // Randomly pick a feature axis and split value within the subsample range.
    const axis = Math.floor(driftRand() * dims);
    const values = subsample.map((i) => points[i][axis]);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const split = minVal + driftRand() * (maxVal - minVal);

    const left: number[] = [];
    const right: number[] = [];
    for (const i of subsample) {
      if (points[i][axis] < split) {
        left.push(i);
      } else {
        right.push(i);
      }
    }

    trees.push({ axis, split, left, right });
  }

  // Score each point: traverse each tree to count how many splits it takes to isolate
  // the point. Fewer splits = more anomalous. Convert average path length to [0,1].
  const maxDepth = Math.ceil(Math.log2(sampleSize)) || 1;
  const scores: number[] = [];
  for (let i = 0; i < n; i++) {
    let totalDepth = 0;
    for (const tree of trees) {
      let depth = 0;
      let nodeLeft = tree.left;
      let nodeRight = tree.right;
      // Walk down: we only stored one split level per tree, so simulate deeper traversal
      // by re-splitting the side the point falls on using the same axis/split logic.
      let remaining = [...nodeLeft, ...nodeRight];
      let axis = tree.axis;
      let split = tree.split;
      let inTree = true;
      while (inTree) {
        const inLeft = nodeLeft.includes(i);
        const inRight = nodeRight.includes(i);
        if (!inLeft && !inRight) {
          inTree = false;
        } else {
          depth++;
          if (depth >= maxDepth) {
            inTree = false;
          } else {
            // Simulate going one level deeper: re-partition the side we fell into.
            const side = inLeft ? nodeLeft : nodeRight;
            const sideValues = side.map((idx) => points[idx][axis]);
            const sMin = Math.min(...sideValues);
            const sMax = Math.max(...sideValues);
            if (sMax === sMin) {
              inTree = false;
            } else {
              const childSplit = sMin + driftRand() * (sMax - sMin);
              const childLeft: number[] = [];
              const childRight: number[] = [];
              for (const idx of side) {
                if (points[idx][axis] < childSplit) {
                  childLeft.push(idx);
                } else {
                  childRight.push(idx);
                }
              }
              nodeLeft = childLeft;
              nodeRight = childRight;
            }
          }
        }
      }
      totalDepth += depth;
    }
    const avgDepth = totalDepth / nTrees;
    const c = n <= 2 ? 1 : 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1) / n);
    scores.push(Math.pow(2, -avgDepth / c));
  }

  return scores;
}

// ---------------------------------------------------------------------------
// Modified MAD Z-Score
// ---------------------------------------------------------------------------

/**
 * Modified Z-score using Median Absolute Deviation (MAD).
 * Robust to outliers. Returns a Z-score per value; higher = more anomalous.
 * M_i = 0.6745 * (x_i - median) / MAD
 */
export function modifiedMADZScore(values: number[]): number[] {
  const n = values.length;
  if (n === 0) {
    return [];
  }

  const sorted = [...values].sort((a, b) => a - b);
  const median = n % 2 === 0
    ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
    : sorted[Math.floor(n / 2)];

  const deviations = values.map((v) => Math.abs(v - median));
  const sortedDev = [...deviations].sort((a, b) => a - b);
  const mad = n % 2 === 0
    ? (sortedDev[n / 2 - 1] + sortedDev[n / 2]) / 2
    : sortedDev[Math.floor(n / 2)];

  if (mad === 0) {
    // Fallback: use mean absolute deviation as the dispersion measure.
    const meanDev = deviations.reduce((a, b) => a + b, 0) / n;
    const dispersion = meanDev === 0 ? 1 : meanDev;
    return values.map((v) => 0.6745 * (v - median) / dispersion);
  }

  return values.map((v) => 0.6745 * (v - median) / mad);
}

// ---------------------------------------------------------------------------
// CUSUM (Cumulative Sum) drift detector
// ---------------------------------------------------------------------------

export interface CUSUMResult {
  alarm: boolean;
  statistic: number[];
}

/**
 * One-sided or two-sided CUSUM.
 * reference: target mean; threshold: alarm threshold.
 * driftDirection: "up", "down", or "both".
 */
export function cusum(
  values: number[],
  reference: number,
  threshold: number,
  driftDirection: "up" | "down" | "both" = "both",
): CUSUMResult {
  const n = values.length;
  if (n === 0) {
    return { alarm: false, statistic: [] };
  }

  const plus: number[] = [0];
  const minus: number[] = [0];
  let alarm = false;

  for (let i = 0; i < n; i++) {
    const x = values[i];
    const prevPlus = plus[i];
    const prevMinus = minus[i];

    const newPlus = Math.max(0, prevPlus + (x - reference));
    const newMinus = Math.max(0, prevMinus - (x - reference));

    plus.push(newPlus);
    minus.push(newMinus);

    if (driftDirection === "up" || driftDirection === "both") {
      if (newPlus >= threshold) {
        alarm = true;
      }
    }
    if (driftDirection === "down" || driftDirection === "both") {
      if (newMinus >= threshold) {
        alarm = true;
      }
    }
  }

  const statistic: number[] = [];
  for (let i = 1; i <= n; i++) {
    statistic.push(Math.max(plus[i], minus[i]));
  }

  return { alarm, statistic };
}

// ---------------------------------------------------------------------------
// EWMA (Exponentially Weighted Moving Average) drift detector
// ---------------------------------------------------------------------------

export interface EWMAResult {
  alarm: boolean;
  statistic: number[];
}

/**
 * EWMA drift detector with control limits.
 * lambda: smoothing factor (0-1); target: center line; l: control limit multiplier.
 */
export function ewma(
  values: number[],
  lambda: number,
  target: number,
  l: number,
): EWMAResult {
  const n = values.length;
  if (n === 0) {
    return { alarm: false, statistic: [] };
  }

  const statistic: number[] = [];
  let alarm = false;

  let ewmaValue = target;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
  const sigma = Math.sqrt(variance) || 1;

  for (let i = 0; i < n; i++) {
    ewmaValue = lambda * values[i] + (1 - lambda) * ewmaValue;
    statistic.push(ewmaValue);

    const se = sigma * Math.sqrt(lambda / (2 - lambda));
    const upperCL = target + l * se;
    const lowerCL = target - l * se;

    if (ewmaValue > upperCL || ewmaValue < lowerCL) {
      alarm = true;
    }
  }

  return { alarm, statistic };
}
