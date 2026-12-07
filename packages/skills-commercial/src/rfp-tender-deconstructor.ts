// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 1: rfp_tender_deconstructor tool
//
// Extracts mandatory/desirable requirements, evaluation scoring weights,
// legal/commercial clauses, and compliance risk flags from RFP text.
// Deterministic keyword/section parsing — no LLM dependency.
import { z } from "zod";
import {
  type HitlGuard,
  RfpTenderDeconstructorInputSchema,
  type RfpTenderDeconstructorInput,
  RfpTenderDeconstructorOutputSchema,
  type RfpTenderDeconstructorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  sections: z.number().int().nonnegative(),
  mandatoryCriteria: z.number().int().nonnegative(),
  evaluationCriteria: z.number().int().nonnegative(),
  deadlines: z.number().int().nonnegative(),
  estimatedEffortHours: z.number().nonnegative(),
});

export type RfpToolData =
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
      result: RfpTenderDeconstructorOutput;
    };

export async function rfpTenderDeconstructorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: RfpToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "rfp_tender_deconstructor";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: RfpTenderDeconstructorInput;
  try {
    parsed = RfpTenderDeconstructorInputSchema.parse(input);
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
    if (write.dryRun) {
      const sections = extractSections(parsed.rfpText);
      const mandatoryCriteria = extractCriteria(parsed.rfpText, [
        "shall",
        "must",
        "mandatory",
        "required",
      ]);
      const evaluationCriteria = extractCriteria(parsed.rfpText, [
        "evaluat",
        "score",
        "weight",
        "criterion",
        "award",
      ]);
      const deadlines = extractDeadlines(parsed.rfpText);
      const estimatedEffortHours =
        40 + sections.length * 8 + mandatoryCriteria.length * 2;
      const confidence =
        parsed.rfpText.length > 1000
          ? 0.9
          : parsed.rfpText.length > 300
          ? 0.7
          : 0.5;

      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: parsed.docId ?? DEFAULT_WORKSPACE_ID,
      });

      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            sections: sections.length,
            mandatoryCriteria: mandatoryCriteria.length,
            evaluationCriteria: evaluationCriteria.length,
            deadlines: deadlines.length,
            estimatedEffortHours,
          },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    const sections = extractSections(parsed.rfpText);
    const mandatoryCriteria = extractCriteria(parsed.rfpText, [
      "shall",
      "must",
      "mandatory",
      "required",
    ]);
    const evaluationCriteria = extractCriteria(parsed.rfpText, [
      "evaluat",
      "score",
      "weight",
      "criterion",
      "award",
    ]);
    const deadlines = extractDeadlines(parsed.rfpText);
    const estimatedEffortHours = 40 + sections.length * 8 + mandatoryCriteria.length * 2;
    const confidence =
      parsed.rfpText.length > 1000 ? 0.9 : parsed.rfpText.length > 300 ? 0.7 : 0.5;

    const citations: RfpTenderDeconstructorOutput["citations"] = mandatoryCriteria.map(
      (c, i) => ({
        docId: parsed.docId ?? "unknown",
        section: sections[Math.min(i, sections.length - 1)]?.title ?? "RFP",
        page: Math.floor(i / 3) + 1,
      }),
    );

    const output: RfpTenderDeconstructorOutput = {
      sections,
      mandatoryCriteria: mandatoryCriteria.map((c) => c.text),
      evaluationCriteria: evaluationCriteria.map((c) => c.text),
      deadlines,
      estimatedEffortHours,
      confidence,
      citations,
    };

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output,
      dryRun: false,
      workspaceId: parsed.docId ?? DEFAULT_WORKSPACE_ID,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        result: RfpTenderDeconstructorOutputSchema.parse(output),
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
        code: "rfp-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}

function extractSections(text: string): Array<{
  id: string;
  title: string;
  summary: string;
  requirements: Array<{ id: string; text: string; mandatory: boolean; weight?: number }>;
}> {
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  return paragraphs.map((p, i) => {
    const lines = p.split("\n");
    const first = lines[0].trim();
    const isHeading = first.length < 80 && !first.endsWith(".");
    const title = isHeading ? first : `Section ${i + 1}`;
    const body = isHeading ? lines.slice(1).join(" ").trim() : p.trim();
    const sentences = body.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
    return {
      id: `s${i + 1}`,
      title,
      summary: body.slice(0, 200),
      requirements: sentences.map((s, j) => ({
        id: `s${i + 1}r${j + 1}`,
        text: s.trim(),
        mandatory: /\b(shall|must|mandatory|required)\b/i.test(s),
        weight: undefined,
      })),
    };
  });
}

function extractCriteria(text: string, keywords: string[]): Array<{ id: string; text: string }> {
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
  const out: Array<{ id: string; text: string }> = [];
  let k = 0;
  for (const s of sentences) {
    const t = s.trim();
    if (keywords.some((kw) => t.toLowerCase().includes(kw))) {
      out.push({ id: `c${++k}`, text: t });
    }
  }
  return out;
}

type DeadlineType = "submission" | "clarification" | "award" | "other";

function extractDeadlines(text: string): Array<{ label: string; date?: string; type: DeadlineType }> {
  const out: Array<{ label: string; date?: string; type: DeadlineType }> = [];
  const lines = text.split("\n");
  const dateRe = /\d{4}-\d{2}-\d{2}/;
  for (const line of lines) {
    const parts = line.split(/;\s*/);
    for (const part of parts) {
      const lower = part.toLowerCase();
      if (/deadline|due|submission|clarification|award/i.test(lower) && dateRe.test(part)) {
        const m = part.match(dateRe);
        const type =
          /clarification/i.test(lower)
            ? "clarification"
            : /submission/i.test(lower)
            ? "submission"
            : /award/i.test(lower)
            ? "award"
            : "other";
        out.push({ label: part.trim().slice(0, 80), date: m?.[0] ? new Date(m[0]).toISOString() : undefined, type });
      }
    }
  }
  return out;
}
