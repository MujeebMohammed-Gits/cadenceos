import { describe, it, expect } from "vitest";
import { z } from "zod";
import { ToolResponseSchema, type IntelligenceEnvelope } from "../../src/schemas.js";

describe("ToolResponseSchema intelligence envelope", () => {
  it("accepts a response without intelligence (backwards compatible)", () => {
    const parsed = ToolResponseSchema(z.object({ x: z.string() })).safeParse({
      ok: true,
      data: { x: "y" },
      meta: {
        tool: "t",
        version: "0.1.0",
        traceId: "00000000-0000-0000-0000-000000000000",
        dryRun: true,
        tokensUsed: 0,
      },
    });
    expect(parsed.success).toBe(true);
  });

  it("accepts a response with an intelligence envelope", () => {
    const parsed = ToolResponseSchema(z.object({ x: z.string() })).safeParse({
      ok: true,
      data: { x: "y" },
      intelligence: {
        modelsApplied: ["Cynefin", "FMEA"],
        mentalModels: ["Cynefin Domain Classifier"],
        confidenceScore: 0.85,
        featureAttributions: [{ factor: "input-completeness", weight: 0.8, impact: "high" }],
        anomalyAlerts: [],
        calibratedRecommendation: "proceed",
      },
      meta: {
        tool: "t",
        version: "0.1.0",
        traceId: "00000000-0000-0000-0000-000000000000",
        dryRun: true,
        tokensUsed: 0,
      },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.intelligence!.confidenceScore).toBe(0.85);
    }
  });

  it("validates confidenceScore within [0, 1]", () => {
    const parsed = ToolResponseSchema(z.object({ x: z.string() })).safeParse({
      ok: true,
      data: { x: "y" },
      intelligence: {
        confidenceScore: 1.5,
      },
      meta: {
        tool: "t",
        version: "0.1.0",
        traceId: "00000000-0000-0000-0000-000000000000",
        dryRun: true,
        tokensUsed: 0,
      },
    });
    expect(parsed.success).toBe(false);
  });

  it("IntelligenceEnvelope type is exported", () => {
    const env: IntelligenceEnvelope = {
      modelsApplied: [],
      mentalModels: [],
      confidenceScore: 0,
      featureAttributions: [],
      anomalyAlerts: [],
      calibratedRecommendation: "",
    };
    expect(env.confidenceScore).toBe(0);
  });
});
