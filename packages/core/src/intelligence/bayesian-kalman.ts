// @cadence-os/mcp-core — Bayesian / Kalman probabilistic forecasting
//
// Zero-dependency, deterministic (seeded PRNG) primitives:
//   - 1D Kalman Filter (predict/update) for smoothing CPI/SPI, velocity, throughput
//   - Bayesian Normal-Normal conjugate updater for blending priors with telemetry
//   - Seeded Latin Hypercube Monte Carlo with Cholesky-correlated task durations
//
// All functions are pure and deterministic: same inputs ⇒ same outputs.

// ---------------------------------------------------------------------------
// Seeded PRNG (simple xorshift32) — deterministic, no external dependencies
// ---------------------------------------------------------------------------

let _seed = 1;

function seedRNG(seed: number): void {
  _seed = seed === 0 ? 1 : seed;
}

function rand(): number {
  // xorshift32
  _seed ^= _seed << 13;
  _seed ^= _seed >>> 17;
  _seed ^= _seed << 5;
  return (_seed >>> 0) / 4294967296; // [0, 1)
}

function randRange(min: number, max: number): number {
  return min + rand() * (max - min);
}

// ---------------------------------------------------------------------------
// 1D Kalman Filter
// ---------------------------------------------------------------------------

export interface KalmanState {
  mean: number;
  variance: number;
}

/**
 * Predict step: propagate state forward with process noise.
 * mean stays unchanged; variance grows by processVariance.
 */
export function kalmanPredict(state: KalmanState, processVariance: number): KalmanState {
  return {
    mean: state.mean,
    variance: state.variance + processVariance,
  };
}

/**
 * Update step: incorporate an observation.
 * Standard scalar Kalman gain: K = P / (P + R).
 */
export function kalmanUpdate(
  state: KalmanState,
  observation: number,
  observationVariance: number,
): KalmanState {
  const p = state.variance;
  const r = observationVariance;
  const k = p / (p + r);
  return {
    mean: state.mean + k * (observation - state.mean),
    variance: (1 - k) * p,
  };
}

// ---------------------------------------------------------------------------
// Bayesian Normal-Normal conjugate update
// ---------------------------------------------------------------------------

/**
 * Blends a Gaussian prior with observed data using a known likelihood variance.
 * Posterior precision = prior precision + n * likelihood precision.
 * Posterior mean = weighted average of prior mean and sample mean.
 */
export function bayesianNormalNormalUpdate(
  priorMean: number,
  priorVariance: number,
  observations: number[],
  likelihoodVariance: number,
): { posteriorMean: number; posteriorVariance: number } {
  const n = observations.length;
  if (n === 0) {
    return { posteriorMean: priorMean, posteriorVariance: priorVariance };
  }

  const priorPrecision = 1 / priorVariance;
  const likelihoodPrecision = 1 / likelihoodVariance;
  const sumObs = observations.reduce((acc, v) => acc + v, 0);
  const sampleMean = sumObs / n;

  const posteriorPrecision = priorPrecision + n * likelihoodPrecision;
  const posteriorVariance = 1 / posteriorPrecision;
  const posteriorMean =
    posteriorVariance * (priorPrecision * priorMean + n * likelihoodPrecision * sampleMean);

  return { posteriorMean, posteriorVariance };
}

// ---------------------------------------------------------------------------
// Matrix utilities (for Cholesky)
// ---------------------------------------------------------------------------

function matrixMultiply(a: number[][], b: number[][]): number[][] {
  const rowsA = a.length;
  const colsA = a[0].length;
  const colsB = b[0].length;
  const result: number[][] = Array.from({ length: rowsA }, () => Array(colsB).fill(0));
  for (let i = 0; i < rowsA; i++) {
    for (let j = 0; j < colsB; j++) {
      for (let k = 0; k < colsA; k++) {
        result[i][j] += a[i][k] * b[k][j];
      }
    }
  }
  return result;
}

function matrixTranspose(a: number[][]): number[][] {
  const rows = a.length;
  const cols = a[0].length;
  const result: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      result[j][i] = a[i][j];
    }
  }
  return result;
}

/**
 * Cholesky decomposition of a symmetric positive-definite matrix.
 * Returns lower triangular L such that A = L * L^T.
 * Returns null if the matrix is not positive definite.
 */
function cholesky(a: number[][]): number[][] | null {
  const n = a.length;
  const l: number[][] = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += l[i][k] * l[j][k];
      }
      if (i === j) {
        const val = a[i][i] - sum;
        if (val <= 0) {
          return null; // not positive definite
        }
        l[i][j] = Math.sqrt(val);
      } else {
        l[i][j] = (a[i][j] - sum) / l[j][j];
      }
    }
  }
  return l;
}

// ---------------------------------------------------------------------------
// Seeded Latin Hypercube Monte Carlo with Cholesky-correlated durations
// ---------------------------------------------------------------------------

export interface MonteCarloResult {
  trials: number;
  seed: number;
  p10: number;
  p50: number;
  p85: number;
  p95: number;
  mean: number;
  samples: number[];
}

/**
 * Runs a seeded Latin Hypercube Monte Carlo simulation over task durations
 * with an optional Cholesky-correlation matrix.
 *
 * Falls back to diagonal (independent) correlation if the supplied matrix
 * is not positive definite — never throws.
 */
export function latinHypercubeMonteCarlo(
  durations: number[],
  correlationMatrix: number[][],
  seed: number,
  trials: number,
): MonteCarloResult {
  seedRNG(seed);

  const n = durations.length;
  if (n === 0 || trials <= 0) {
    return { trials, seed, p10: 0, p50: 0, p85: 0, p95: 0, mean: 0, samples: [] };
  }

  // Build the correlation matrix to use (fallback to identity on non-PD).
  let L: number[][] | null = null;
  if (correlationMatrix.length === n && correlationMatrix.every((row) => row.length === n)) {
    L = cholesky(correlationMatrix);
  }
  if (L === null) {
    // Fallback: identity correlation (independent tasks)
    L = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
    );
  }

  // Latin Hypercube: divide [0,1) into `trials` equal strata, sample one point per stratum.
  const strataWidth = 1 / trials;
  const uniforms: number[][] = Array.from({ length: n }, () => Array(trials).fill(0));

  for (let task = 0; task < n; task++) {
    // Create a permutation of strata for this task.
    const strata = Array.from({ length: trials }, (_, i) => i);
    // Fisher-Yates shuffle using seeded RNG.
    for (let i = trials - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [strata[i], strata[j]] = [strata[j], strata[i]];
    }
    for (let i = 0; i < trials; i++) {
      uniforms[task][i] = (strata[i] + rand()) * strataWidth;
    }
  }

  // Apply Cholesky correlation: transform independent uniforms into correlated normals.
  // Use inverse CDF (Acklam's approximation) for inverse standard normal CDF.
  const invNormalCDF = (p: number): number => {
    const a = [
      -3.969683028665376e01, 2.209460984245205e02, -2.759285104469687e02,
      1.383577518672690e03, -3.066479806614716e03, 2.506628277459239e03,
    ];
    const b = [
      -5.447609879822406e01, 1.615858368580409e02, -1.556989798598866e02,
      6.680131188771972e01, -1.328068155288572e01,
    ];
    const c = [
      -7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e00,
      -2.549732539343734e00, 4.374664141464968e00, 2.938163982698783e00,
    ];
    const d = [
      7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e00,
      3.754408661907416e00,
    ];
    const p_low = 0.02425;
    const p_high = 1 - p_low;

    if (p < p_low) {
      const q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        (((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) * 1);
    }
    if (p <= p_high) {
      const q = p - 0.5;
      const r = q * q;
      return (
        (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
      );
    }
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -((((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      (((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) * 1));
  };

  // Generate correlated standard normals per trial.
  const correlatedNormals: number[][] = Array.from({ length: trials }, () => Array(n).fill(0));
  for (let t = 0; t < trials; t++) {
    const z: number[] = Array.from({ length: n }, (_, task) => invNormalCDF(uniforms[task][t]));
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = 0; k <= i; k++) {
        sum += L![i][k] * z[k];
      }
      correlatedNormals[t][i] = sum;
    }
  }

  // Transform correlated normals to durations using mean/std from input durations.
  const meanDuration = durations.reduce((a, b) => a + b, 0) / n;
  const stdDuration =
    Math.sqrt(
      durations.reduce((acc, d) => acc + Math.pow(d - meanDuration, 2), 0) / n,
    ) || 1;

  const samples: number[] = Array(trials).fill(0);
  for (let t = 0; t < trials; t++) {
    let total = 0;
    for (let task = 0; task < n; task++) {
      total += meanDuration + stdDuration * correlatedNormals[t][task];
    }
    samples[t] = total;
  }

  // Percentiles.
  const sorted = [...samples].sort((a, b) => a - b);
  const percentile = (p: number): number => {
    const idx = Math.max(0, Math.min(trials - 1, Math.floor((p / 100) * (trials - 1))));
    return sorted[idx];
  };

  const samplesMean = samples.reduce((a, b) => a + b, 0) / trials;

  return {
    trials,
    seed,
    p10: percentile(10),
    p50: percentile(50),
    p85: percentile(85),
    p95: percentile(95),
    mean: samplesMean,
    samples,
  };
}
