// Fact-Forcing Gate header: see packages/skills-evals/package.json
// @cadence-os/mcp-skills-evals — Module 16: hallucination_and_citation_verifier
//
// Cross-checks financial figures, ticket IDs, dates, and RAG source citations
// against source tool outputs to flag unsupported claims.
import { z } from "zod";
import {
  type HitlGuard,
  HallucinationAndCitationVerifierInputSchema,
  type HallucinationAndCitationVerifierInput,
  HallucinationAndCitationVerifierOutputSchema,
  type HallucinationAndCitationVerifierOutput,
  DeliveryProfileEngine,
  type Sector,
  type Methodology,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsEvalsDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-000000000000";

function buildTerminology(
  sector?: Sector,
  methodologies?: Methodology[],
): Record<string, string> {
  const engine = new DeliveryProfileEngine({
    sector: sector ?? "private_enterprise",
    methodologies: methodologies ?? ["scrum"],
  });
  return {
    artifact: engine.resolveTerminology("artifact"),
    review: engine.resolveTerminology("review"),
    cadence: engine.resolveTerminology("cadence"),
    timebox: engine.resolveTerminology("timebox"),
    daily: engine.resolveTerminology("daily"),
    retrospective: engine.resolveTerminology("retrospective"),
    planning: engine.resolveTerminology("planning"),
  };
}

// Token patterns used to locate entities in claim text and source outputs.
const ENTITY_PATTERNS: Record<string, RegExp> = {
  financial_figure: /£?\$?[\d][\d,]*(\.\d{1,2})?/g,
  ticket_id: /[A-Z]+-\d{2,}/g,
  date: /\d{4}-\d{2}-\d{2}/g,
  citation: /\[([^\]]+)\]\([^)]+\)|\((?:see|ref)\s+[^)]+\)/gi,
};

function extractEntities(text: string, types: string[]): string[] {
  const found: string[] = [];
  for (const type of types) {
    const re = ENTITY_PATTERNS[type];
    if (!re) continue;
    let m: RegExpExecArray | null;
    // Reset lastIndex for safety on global regexes.
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null) {
      found.push(m[0]);
    }
  }
  return found;
}

function computeVerification(input: HallucinationAndCitationVerifierInput): HallucinationAndCitationVerifierOutput {
  const { claimText, sourceOutputs, entities } = input;

  const entityTypes = entities ?? ["financial_figure", "ticket_id", "date", "citation"];
  const claimEntities = extractEntities(claimText, entityTypes);

  // Flatten all source outputs into searchable text.
  const sourceText = sourceOutputs.map((o) => JSON.stringify(o)).join(" ");

  const flaggedClaims: { claim: string; status: "verified" | "unverified" | "unsupported" | "contradicted"; reason: string; sourceMatch?: string }[] = [];

  for (const ent of claimEntities) {
    const presentInSource = sourceText.includes(ent);
    if (presentInSource) {
      flaggedClaims.push({
        claim: ent,
        status: "verified",
        reason: "Entity found verbatim in source tool outputs",
        sourceMatch: ent,
      });
    } else {
      flaggedClaims.push({
        claim: ent,
        status: "unsupported",
        reason: "Entity appears in claim but not in any source output",
      });
    }
  }

  const unsupportedCount = flaggedClaims.filter((f) => f.status === "unsupported").length;
  const total = flaggedClaims.length;
  const citationFidelity = total > 0 ? Math.round(((total - unsupportedCount) / total) * 100) / 100 : 1;

  // Overall verdict: unsupported claims exist -> unverified; all verified -> verified.
  let overallVerdict: "verified" | "unverified" | "unsupported" | "contradicted" = "verified";
  if (unsupportedCount > 0 && unsupportedCount === total) overallVerdict = "unsupported";
  else if (unsupportedCount > 0) overallVerdict = "unverified";

  const recommendations: string[] = [];
  if (unsupportedCount > 0) {
    recommendations.push(`Cite or remove ${unsupportedCount} unsupported claim(s) before publication`);
  }
  if (claimEntities.length === 0) {
    recommendations.push("No checkable entities (financial figures, ticket IDs, dates, citations) detected");
  } else if (unsupportedCount === 0) {
    recommendations.push("All detected entities are supported by source outputs");
  }

  return {
    verificationId: crypto.randomUUID(),
    claimText,
    overallVerdict,
    citationFidelity,
    unsupportedCount,
    flaggedClaims,
    recommendations,
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function hallucinationAndCitationVerifierHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsEvalsDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { verificationId: string; overallVerdict: string; citationFidelity: number; unsupportedCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: HallucinationAndCitationVerifierOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "hallucination_and_citation_verifier";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: HallucinationAndCitationVerifierInput;
  try {
    parsed = HallucinationAndCitationVerifierInputSchema.parse(input);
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
    const output = HallucinationAndCitationVerifierOutputSchema.parse(computeVerification(parsed));

    if (write.dryRun) {
      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: parsed.workspaceId,
      });
      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            verificationId: output.verificationId,
            overallVerdict: output.overallVerdict,
            citationFidelity: output.citationFidelity,
            unsupportedCount: output.unsupportedCount,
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
      idempotencyKey: write.idempotencyKey,
      workspaceId: parsed.workspaceId,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        result: output,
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
      error: {
        code: "hallucination-and-citation-verifier-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
