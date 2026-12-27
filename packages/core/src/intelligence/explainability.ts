// @cadence-os/mcp-core — Explainability: IntelligenceEnvelope builder
//
// Factory for the backwards-compatible `intelligence` explainability envelope
// attached to every CadenceOS tool response. All functions are pure and
// deterministic: same inputs ⇒ same output, always returns a fresh object.

import type { IntelligenceEnvelope } from "../schemas.js";

// ---------------------------------------------------------------------------
// IntelligenceEnvelope factory
// ---------------------------------------------------------------------------

export interface BuildIntelligenceEnvelopeParams {
  modelsApplied?: string[];
  mentalModels?: string[];
  confidenceScore?: number;
  confidenceInterval?: { p10: number; p50: number; p85: number; p95: number };
  featureAttributions?: Array<{ factor: string; weight: number; impact: string }>;
  anomalyAlerts?: string[];
  calibratedRecommendation?: string;
}

/**
 * Builds an IntelligenceEnvelope with sensible defaults. Always returns a new
 * object (no shared mutation). Confidence score is clamped to [0, 1].
 */
export function buildIntelligenceEnvelope(params: BuildIntelligenceEnvelopeParams = {}): IntelligenceEnvelope {
  const confidenceScore = Math.min(1, Math.max(0, params.confidenceScore ?? 0));

  return {
    modelsApplied: params.modelsApplied ?? [],
    mentalModels: params.mentalModels ?? [],
    confidenceScore,
    confidenceInterval: params.confidenceInterval,
    featureAttributions: params.featureAttributions ?? [],
    anomalyAlerts: params.anomalyAlerts ?? [],
    calibratedRecommendation: params.calibratedRecommendation ?? "",
  };
}
