// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 13: retro_evidence_and_sentiment_gatherer
//
// Synthesizes objective sprint evidence (carryover rate, PR review latency,
// incident count, scope churn) into structured prompts for 4Ls, Sailboat,
// Starfish, and Mad/Sad/Glad retrospective formats.
import { z } from "zod";
import {
  type HitlGuard,
  RetroEvidenceAndSentimentGathererInputSchema,
  type RetroEvidenceAndSentimentGathererInput,
  RetroEvidenceAndSentimentGathererOutputSchema,
  type RetroEvidenceAndSentimentGathererOutput,
  DeliveryProfileEngine,
  type Sector,
  type Methodology,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsMetricsReportingDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-000000000000";

function buildTerminology(sector?: Sector, methodologies?: Methodology[]): Record<string, string> {
  const engine = new DeliveryProfileEngine({
    sector: sector ?? "private_enterprise",
    methodologies: methodologies ?? ["scrum"],
  });
  return {
    timebox: engine.resolveTerminology("timebox"),
    planning: engine.resolveTerminology("planning"),
    review: engine.resolveTerminology("review"),
    retrospective: engine.resolveTerminology("retrospective"),
    daily: engine.resolveTerminology("daily"),
    artifact: engine.resolveTerminology("artifact"),
    cadence: engine.resolveTerminology("cadence"),
  };
}

function sentimentCounts(sentiment: { sentiment: "positive" | "neutral" | "negative" }[]) {
  const counts = { positive: 0, neutral: 0, negative: 0 };
  for (const s of sentiment) {
    counts[s.sentiment] = (counts[s.sentiment] ?? 0) + 1;
  }
  return counts;
}

function structuredPrompt(format: string, input: RetroEvidenceAndSentimentGathererInput): string {
  const { sprintGoal, carryoverRatePct, prReviewLatencyHours, incidentCount, scopeChurnPct } = input;
  const counts = sentimentCounts(input.teamSentiment);
  const sentimentLine = `${counts.positive} positive, ${counts.neutral} neutral, ${counts.negative} negative`;

  switch (format) {
    case "4Ls":
      return `# ${input.sprintId} — ${input.sprintGoal}\n\n## Retrospective: 4Ls (Liked, Learned, Lacked, Longed For)\n\nObjective evidence for this ${input.format.toLowerCase()}:\n- Carryover rate: ${carryoverRatePct}%\n- PR review latency: ${prReviewLatencyHours}h\n- Incidents: ${incidentCount}\n- Scope churn: ${scopeChurnPct}%\n- Team sentiment: ${sentimentLine}\n\nLiked: what worked well this sprint?\nLearned: what did we discover?\nLacked: what slowed us down?\nLonged For: what do we need next sprint?`;
    case "sailboat":
      return `# ${input.sprintId} — ${input.sprintGoal}\n\n## Retrospective: Sailboat\n\nObjective evidence:\n- Carryover rate: ${carryoverRatePct}% (anchors slowing the boat)\n- PR review latency: ${prReviewLatencyHours}h (headwinds)\n- Incidents: ${incidentCount} (rocks below the surface)\n- Scope churn: ${scopeChurnPct}% (shifting winds)\n- Team sentiment: ${sentimentLine}\n\nWind: what pushed us forward?\nAnchor: what held us back?\nRock: what risks lie ahead?\nDestination: where do we want to go?`;
    case "starfish":
      return `# ${input.sprintId} — ${input.sprintGoal}\n\n## Retrospective: Starfish\n\nObjective evidence:\n- Carryover rate: ${carryoverRatePct}%\n- PR review latency: ${prReviewLatencyHours}h\n- Incidents: ${incidentCount}\n- Scope churn: ${scopeChurnPct}%\n- Team sentiment: ${sentimentLine}\n\nKeep Doing: what should continue?\nStart Doing: what should we begin?\nStop Doing: what should we end?\nMore Of: what deserves more energy?\nLess Of: what deserves less energy?`;
    case "mad-sad-glad":
    default:
      return `# ${input.sprintId} — ${input.sprintGoal}\n\n## Retrospective: Mad / Sad / Glad\n\nObjective evidence:\n- Carryover rate: ${carryoverRatePct}%\n- PR review latency: ${prReviewLatencyHours}h\n- Incidents: ${incidentCount}\n- Scope churn: ${scopeChurnPct}%\n- Team sentiment: ${sentimentLine}\n\nMad: what frustrated the team?\nSad: what disappointed the team?\nGlad: what made the team glad?`;
  }
}

function categoriesAndActions(input: RetroEvidenceAndSentimentGathererInput): {
  categories: { category: string; items: string[] }[];
  suggestedActions: string[];
} {
  const { carryoverRatePct, prReviewLatencyHours, incidentCount, scopeChurnPct } = input;
  const categories: { category: string; items: string[] }[] = [];
  const actions: string[] = [];

  if (carryoverRatePct > 30) {
    categories.push({ category: "Carryover", items: [`${carryoverRatePct}% of work carried over — above the 30% threshold`] });
    actions.push("Right-size sprint commitments and enforce Definition of Ready");
  }
  if (prReviewLatencyHours > 48) {
    categories.push({ category: "PR Review Latency", items: [`PR review latency ${prReviewLatencyHours}h — above the 48h SLA`] });
    actions.push("Assign PR review SLAs and rotate reviewers to unblock flow");
  }
  if (incidentCount > 0) {
    categories.push({ category: "Incidents", items: [`${incidentCount} incident(s) recorded this sprint`] });
    actions.push("Run root-cause analysis and link to problem/tech-debt items");
  }
  if (scopeChurnPct > 20) {
    categories.push({ category: "Scope Churn", items: [`Scope churn ${scopeChurnPct}% — above the 20% guardrail`] });
    actions.push("Freeze mid-sprint scope changes unless approved via change control");
  }

  categories.push({
    category: "Team Sentiment",
    items: input.teamSentiment.map((s) => `${s.sentiment}: ${s.note ?? ""}`),
  });

  return { categories, suggestedActions: actions };
}

export async function retroEvidenceAndSentimentGathererHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { evidenceId: string; format: string; categoryCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: RetroEvidenceAndSentimentGathererOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "retro_evidence_and_sentiment_gatherer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: RetroEvidenceAndSentimentGathererInput;
  try {
    parsed = RetroEvidenceAndSentimentGathererInputSchema.parse(input);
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
    const { categories, suggestedActions } = categoriesAndActions(parsed);
    const counts = sentimentCounts(parsed.teamSentiment);

    const output = RetroEvidenceAndSentimentGathererOutputSchema.parse({
      evidenceId: crypto.randomUUID(),
      sprintId: parsed.sprintId,
      format: parsed.format,
      evidenceSummary: {
        carryoverRatePct: parsed.carryoverRatePct,
        prReviewLatencyHours: parsed.prReviewLatencyHours,
        incidentCount: parsed.incidentCount,
        scopeChurnPct: parsed.scopeChurnPct,
      },
      structuredPrompt: structuredPrompt(parsed.format, parsed),
      categories,
      suggestedActions,
      sentimentSummary: {
        positive: counts.positive,
        neutral: counts.neutral,
        negative: counts.negative,
      },
      terminology: buildTerminology(parsed.sector, parsed.methodologies),
    });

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
            evidenceId: output.evidenceId,
            format: output.format,
            categoryCount: output.categories.length,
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
        code: "retro-evidence-and-sentiment-gatherer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
