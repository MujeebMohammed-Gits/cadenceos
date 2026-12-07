// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 12: qbr_and_portfolio_rollup_synthesizer
//
// Aggregates multi-squad / multi-project KPIs, OKR progress, dependency risks,
// and budget burn into Quarterly Business Review (QBR) or Portfolio rollups.
import { z } from "zod";
import {
  type HitlGuard,
  QbrAndPortfolioRollupSynthesizerInputSchema,
  type QbrAndPortfolioRollupSynthesizerInput,
  QbrAndPortfolioRollupSynthesizerOutputSchema,
  type QbrAndPortfolioRollupSynthesizerOutput,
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

function kpiStatus(variancePct: number): "ON_TRACK" | "AT_RISK" | "OFF_TRACK" {
  if (Math.abs(variancePct) > 20) return "OFF_TRACK";
  if (Math.abs(variancePct) > 10) return "AT_RISK";
  return "ON_TRACK";
}

function okrStatus(progressPct: number, confidence: number): "ON_TRACK" | "AT_RISK" | "OFF_TRACK" {
  if (progressPct >= 80 && confidence >= 70) return "ON_TRACK";
  if (progressPct >= 50 || confidence >= 50) return "AT_RISK";
  return "OFF_TRACK";
}

function computeRollup(input: QbrAndPortfolioRollupSynthesizerInput): QbrAndPortfolioRollupSynthesizerOutput {
  const { quarter, squads, okrs, dependencies, budgetBurn } = input;

  const portfolioKpis: Record<string, number> = {};
  let squadKpiCount = 0;
  for (const squad of squads) {
    for (const [key, value] of Object.entries(squad.kpis)) {
      portfolioKpis[key] = (portfolioKpis[key] ?? 0) + value;
      squadKpiCount += 1;
    }
  }
  for (const key of Object.keys(portfolioKpis)) {
    portfolioKpis[key] = squadKpiCount > 0 ? Math.round((portfolioKpis[key]! / squadKpiCount) * 100) / 100 : 0;
  }

  const okrProgress = okrs.map((okr) => {
    const krs = okr.keyResults;
    const progressPct = krs.length > 0
      ? Math.round((krs.reduce((a: number, b: { target: number; current: number }) => a + ((b.current / b.target) * 100), 0) / krs.length))
      : 0;
    const confidence = krs.length > 0
      ? Math.round(krs.reduce((a: number, b: { confidence: number }) => a + b.confidence, 0) / krs.length)
      : 0;
    return {
      objective: okr.objective,
      progressPct: Math.min(100, Math.max(0, progressPct)),
      status: okrStatus(Math.min(100, Math.max(0, progressPct)), confidence),
    };
  });

  const dependencyRisks = dependencies
    .filter((d) => d.risk === "HIGH")
    .map((d) => `${d.from} → ${d.to} (${d.type})`);

  const budgetRollup = budgetBurn.map((b) => {
    const variancePct = b.planned > 0 ? Math.round(((b.actual - b.planned) / b.planned) * 100) : 0;
    return {
      project: b.project,
      variancePct,
      status: kpiStatus(variancePct),
    };
  });

  const squadRollups = squads.map((s) => {
    const keys = Object.keys(s.kpis);
    const avg = keys.length > 0
      ? Math.round(keys.reduce((a: number, k: string) => a + s.kpis[k]!, 0) / keys.length)
      : 0;
    return {
      squadId: s.id,
      squadName: s.name,
      kpiSummary: `Average KPI: ${avg}`,
    };
  });

  const avgOkrProgress = okrProgress.length > 0
    ? Math.round(okrProgress.reduce((a: number, o) => a + o.progressPct, 0) / okrProgress.length)
    : 0;

  const executiveSummary = `QBR ${quarter}: ${squads.length} squad(s) rolled up, average OKR progress ${avgOkrProgress}%, ${dependencyRisks.length} high-risk dependency(ies) flagged.`;

  const recommendations: string[] = [];
  if (dependencyRisks.length > 0) {
    recommendations.push("Address high-risk cross-squad dependencies before next quarter");
  }
  const offTrackOkrs = okrProgress.filter((o) => o.status === "OFF_TRACK");
  if (offTrackOkrs.length > 0) {
    recommendations.push(`Re-baseline ${offTrackOkrs.length} off-track OKR(s)`);
  }
  const offTrackBudget = budgetRollup.filter((b) => b.status === "OFF_TRACK");
  if (offTrackBudget.length > 0) {
    recommendations.push(`Review budget burn for ${offTrackBudget.length} over-variance project(s)`);
  }

  return {
    rollupId: crypto.randomUUID(),
    quarter,
    portfolioKpis,
    okrProgress,
    dependencyRisks,
    budgetBurn: budgetRollup,
    squadRollups,
    executiveSummary,
    recommendations,
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function qbrAndPortfolioRollupSynthesizerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { rollupId: string; okrProgressCount: number; dependencyRiskCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: QbrAndPortfolioRollupSynthesizerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "qbr_and_portfolio_rollup_synthesizer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: QbrAndPortfolioRollupSynthesizerInput;
  try {
    parsed = QbrAndPortfolioRollupSynthesizerInputSchema.parse(input);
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
    const output = QbrAndPortfolioRollupSynthesizerOutputSchema.parse(computeRollup(parsed));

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
            rollupId: output.rollupId,
            okrProgressCount: output.okrProgress.length,
            dependencyRiskCount: output.dependencyRisks.length,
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
        code: "qbr-and-portfolio-rollup-synthesizer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
