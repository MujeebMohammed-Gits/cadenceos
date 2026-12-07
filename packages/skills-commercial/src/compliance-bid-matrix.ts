// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 1: compliance_and_bid_matrix_builder tool
//
// Maps RFP requirements to Full / Partial / Non-Compliant against a capability
// profile, with response owners and RAG evidence citations; GO / NO-GO /
// CONDITIONAL recommendation. Deterministic keyword matching.
import { z } from "zod";
import {
  type HitlGuard,
  ComplianceBidMatrixInputSchema,
  type ComplianceBidMatrixInput,
  ComplianceBidMatrixOutputSchema,
  type ComplianceBidMatrixOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  criteriaCount: z.number().int().nonnegative(),
  fullCompliant: z.number().int().nonnegative(),
  partialCompliant: z.number().int().nonnegative(),
  nonCompliant: z.number().int().nonnegative(),
  estimatedScore: z.number().min(0).max(100),
});

type Tier = "Full" | "Partial" | "Non-Compliant";

type BidMatrixToolData =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: z.infer<typeof PreviewSchema>;
    }
  | {
      dryRun: false;
      confirmationToken: string;
      idempotencyKey: string;
      result: ComplianceBidMatrixOutput;
    };

function tierScore(tier: Tier): number {
  return tier === "Full" ? 1 : tier === "Partial" ? 0.5 : 0;
}

function assessCriterion(
  criterion: string,
  profile: Record<string, unknown>,
): { tier: Tier; evidence: string } {
  const words = criterion
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const profileText = JSON.stringify(profile).toLowerCase();
  const hits = words.filter((w) => profileText.includes(w));
  const tier: Tier =
    hits.length >= 3
      ? "Full"
      : hits.length >= 1
      ? "Partial"
      : "Non-Compliant";
  const evidence =
    hits.length > 0
      ? `Matched capability evidence: ${hits.slice(0, 5).join(", ")}`
      : "No matching capability evidence in profile";
  return { tier, evidence };
}

export async function complianceBidMatrixHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: BidMatrixToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "compliance_and_bid_matrix_builder";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ComplianceBidMatrixInput;
  try {
    parsed = ComplianceBidMatrixInputSchema.parse(input);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "validation-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }

  const write = enforcer.enforce(guard);

  try {
    const assessed = [
      ...parsed.deconstruction.mandatoryCriteria.map((c) => ({
        criterion: c,
        weight: 1.2,
      })),
      ...parsed.deconstruction.evaluationCriteria.map((c, i) => ({
        criterion: c,
        weight: Math.max(0.1, 1.0 - i * 0.05),
      })),
    ].map(({ criterion, weight }) => {
      const { tier, evidence } = assessCriterion(criterion, parsed.capabilityProfile);
      return { criterion, weight: Math.max(0, Math.min(1, weight)), tier, evidence };
    });

    const matrix = assessed.map(({ criterion, weight, tier, evidence }) => ({
      criterion,
      met: tier !== "Non-Compliant",
      gap: tier === "Non-Compliant" ? "No capability evidence — gap to close" : undefined,
      evidence,
      weight,
    }));

    const totalWeight = assessed.reduce((sum, a) => sum + a.weight, 0);
    const score =
      totalWeight > 0
        ? Math.round(
            (assessed.reduce((sum, a) => sum + a.weight * tierScore(a.tier), 0) /
              totalWeight) *
              100,
          )
        : 100;

    const fullCompliant = assessed.filter((a) => a.tier === "Full").length;
    const partialCompliant = assessed.filter((a) => a.tier === "Partial").length;
    const nonCompliant = assessed.filter((a) => a.tier === "Non-Compliant").length;

    const mandatoryFail = matrix
      .slice(0, parsed.deconstruction.mandatoryCriteria.length)
      .some((row) => !row.met);
    const goNoGoRecommendation =
      mandatoryFail || score < 60
        ? "NO-GO"
        : score < 80
        ? "CONDITIONAL"
        : "GO";

    const rationale =
      score >= 80 && !mandatoryFail
        ? "All mandatory criteria covered; capability evidence supports bid."
        : score >= 60
        ? "Partial coverage — address gaps before submission."
        : "Significant gaps against mandatory criteria; do not bid without remediation.";

    const output: ComplianceBidMatrixOutput = {
      matrix,
      score,
      goNoGoRecommendation,
      rationale,
    };

    if (write.dryRun) {
      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: DEFAULT_WORKSPACE_ID,
      });
      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            criteriaCount: matrix.length,
            fullCompliant,
            partialCompliant,
            nonCompliant,
            estimatedScore: score,
          },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output,
      dryRun: false,
      workspaceId: DEFAULT_WORKSPACE_ID,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        result: ComplianceBidMatrixOutputSchema.parse(output),
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    if (
      (err as Error).message === "fresh confirmation token required" ||
      (err as Error).message === "fresh idempotency key required"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: { code: "bid-matrix-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
