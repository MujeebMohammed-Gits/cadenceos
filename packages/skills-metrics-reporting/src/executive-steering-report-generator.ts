// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 12: executive_steering_report_generator
//
// Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status,
// PRINCE2 Highlight Report sections, Milestone burnup summary, Budget/EVM health,
// Top RAIDs, and Decisions Needed. Compatible with @cadence-os/mcp-exporters.
import { z } from "zod";
import {
  type HitlGuard,
  ExecutiveSteeringReportGeneratorInputSchema,
  type ExecutiveSteeringReportGeneratorInput,
  ExecutiveSteeringReportGeneratorOutputSchema,
  type ExecutiveSteeringReportGeneratorOutput,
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

function evmStatus(cpi: number | null, spi: number | null): "ON_TRACK" | "AT_RISK" | "OFF_TRACK" {
  const c = cpi ?? 1;
  const s = spi ?? 1;
  if (c < 0.9 || s < 0.9) return "OFF_TRACK";
  if (c < 1.0 || s < 1.0) return "AT_RISK";
  return "ON_TRACK";
}

function ragStatus(cpi: number | null, spi: number | null, openHighRiskRaids: number): "RED" | "AMBER" | "GREEN" {
  if (openHighRiskRaids > 0 || (cpi !== null && cpi < 0.9) || (spi !== null && spi < 0.9)) return "RED";
  if ((cpi !== null && cpi < 1.0) || (spi !== null && spi < 1.0)) return "AMBER";
  return "GREEN";
}

function computeReport(input: ExecutiveSteeringReportGeneratorInput): ExecutiveSteeringReportGeneratorOutput {
  const {
    reportType,
    periodStart,
    periodEnd,
    squadName,
    milestones,
    raids,
    budget,
    decisionsNeeded,
  } = input;

  const start = new Date(periodStart).getTime();
  const end = new Date(periodEnd).getTime();

  const cpi = budget.bac > 0 ? budget.ev / budget.ac : null;
  const spi = budget.pv > 0 ? budget.ev / budget.pv : null;
  const evm = { cpi, spi, status: evmStatus(cpi, spi) };

  const openRaids = raids.filter((r) => r.status === "open");
  const openHighRiskRaids = openRaids.filter((r) => (r.impact * r.probability) >= 15).length;
  const topRaids = openRaids
    .sort((a: { impact: number; probability: number }, b: { impact: number; probability: number }) =>
      (b.impact * b.probability) - (a.impact * a.probability))
    .slice(0, 5)
    .map((r) => `${r.title} (${r.type}, impact ${r.impact} x prob ${r.probability})`);

  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter((m) => m.completed).length;
  const milestoneBurnup = milestones.map((m) => {
    const target = new Date(m.targetDate).getTime();
    const plannedPct = totalMilestones > 0
      ? Math.min(100, Math.max(0, Math.round(((end - start) / (target - start)) * 100)))
      : 0;
    return {
      milestone: m.name,
      plannedPct,
      actualPct: m.completed ? 100 : plannedPct * 0.5,
    };
  });

  const rag = ragStatus(evm.cpi, evm.spi, openHighRiskRaids);

  const highlightReport = {
    projectStatus: `${squadName} delivery ${rag.toLowerCase()}`,
    milestoneSummary: `${completedMilestones} of ${totalMilestones} milestones complete`,
    topRisks: topRaids,
    decisionsRequired: decisionsNeeded.map((d) => d.title),
  };

  const decisionsList = decisionsNeeded.map((d) => `${d.title} — due ${new Date(d.dueDate).toISOString().slice(0, 10)}`);

  const nextSteps: string[] = [];
  if (rag === "RED") {
    nextSteps.push("Escalate to sponsor and convene exception review");
  } else if (rag === "AMBER") {
    nextSteps.push("Monitor at-risk milestones and agree mitigation dates");
  } else {
    nextSteps.push("Continue current cadence; confirm next milestone gate");
  }
  nextSteps.push(`Publish ${reportType} steering report to stakeholders`);

  return {
    reportId: crypto.randomUUID(),
    reportType,
    period: { start: periodStart, end: periodEnd },
    ragStatus: rag,
    ragRationale: `EVM CPI=${cpi ?? 0}, SPI=${spi ?? 0}; ${openHighRiskRaids} open high-risk RAID item(s)`,
    highlightReport,
    milestoneBurnup,
    evmHealth: evm,
    topRaids,
    decisionsNeeded: decisionsList,
    nextSteps,
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function executiveSteeringReportGeneratorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { reportId: string; ragStatus: string; reportType: string };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ExecutiveSteeringReportGeneratorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "executive_steering_report_generator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ExecutiveSteeringReportGeneratorInput;
  try {
    parsed = ExecutiveSteeringReportGeneratorInputSchema.parse(input);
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
    const output = ExecutiveSteeringReportGeneratorOutputSchema.parse(computeReport(parsed));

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
            reportId: output.reportId,
            ragStatus: output.ragStatus,
            reportType: output.reportType,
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
        code: "executive-steering-report-generator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
