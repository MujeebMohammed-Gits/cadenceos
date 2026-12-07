// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — Module 13: retro_action_accountability_tracker
//
// Tracks retrospective improvement commitments across sprints and measures
// whether completed actions improved subsequent flow/DORA metrics.
import { z } from "zod";
import {
  type HitlGuard,
  RetroActionAccountabilityTrackerInputSchema,
  type RetroActionAccountabilityTrackerInput,
  RetroActionAccountabilityTrackerOutputSchema,
  type RetroActionAccountabilityTrackerOutput,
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

function improvementPct(baseline?: number, current?: number): number | undefined {
  if (baseline === undefined || current === undefined || baseline === 0) return undefined;
  return Math.round(((current - baseline) / baseline) * 100);
}

function computeTracker(input: RetroActionAccountabilityTrackerInput): RetroActionAccountabilityTrackerOutput {
  const { actions, previousFlowMetrics, currentFlowMetrics, previousDora, currentDora } = input;

  const actionStatus = actions.map((a) => {
    const completed = a.status === "completed";
    const linked = a.linkedMetric !== undefined && a.baselineValue !== undefined && a.currentValue !== undefined;
    return {
      id: a.id,
      status: a.status,
      completed,
      ...(linked ? { improvedMetric: true, improvementPct: improvementPct(a.baselineValue, a.currentValue) } : {}),
    };
  });

  const flowEfficiencyDeltaPct = Math.round(currentFlowMetrics.flowEfficiencyPct - previousFlowMetrics.flowEfficiencyPct);
  const mttrDeltaMinutes = currentDora.mttrMinutes - previousDora.mttrMinutes;

  const prevTierScores = [
    currentDora.deploymentFrequencyPerWeek > previousDora.deploymentFrequencyPerWeek ? 1 : 0,
    currentDora.leadTimeForChangesHours < previousDora.leadTimeForChangesHours ? 1 : 0,
    currentDora.changeFailureRatePct < previousDora.changeFailureRatePct ? 1 : 0,
    currentDora.mttrMinutes < previousDora.mttrMinutes ? 1 : 0,
  ];
  const improvements = prevTierScores.reduce((a: number, b: number) => a + b, 0);
  const doraTierChange = improvements >= 3 ? "Improved" : improvements <= 1 ? "Declined" : "Stable";

  const now = new Date().getTime();
  const atRiskActions = actions
    .filter((a) => a.status !== "completed" && new Date(a.dueDate).getTime() < now)
    .map((a) => `Overdue action: ${a.title}`);

  const completedCount = actions.filter((a) => a.status === "completed").length;
  const recommendations: string[] = [];
  if (completedCount === 0 && actions.length > 0) {
    recommendations.push("No retro actions completed — convert at least one into an owned, dated task");
  }
  if (atRiskActions.length > 0) {
    recommendations.push(`Escalate ${atRiskActions.length} overdue retro action(s)`);
  }
  if (flowEfficiencyDeltaPct <= 0) {
    recommendations.push("Flow efficiency did not improve — revisit completed action effectiveness");
  }
  if (mttrDeltaMinutes > 0) {
    recommendations.push("MTTR increased — review incident response actions");
  }

  return {
    trackerId: crypto.randomUUID(),
    retroId: input.retroId,
    actionStatus,
    overallImprovement: {
      flowEfficiencyDeltaPct,
      doraTierChange,
      mttrDeltaMinutes,
    },
    atRiskActions,
    recommendations,
    terminology: buildTerminology(input.sector, input.methodologies),
  };
}

export async function retroActionAccountabilityTrackerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsMetricsReportingDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { trackerId: string; completedCount: number; atRiskCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: RetroActionAccountabilityTrackerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "retro_action_accountability_tracker";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: RetroActionAccountabilityTrackerInput;
  try {
    parsed = RetroActionAccountabilityTrackerInputSchema.parse(input);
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
    const output = RetroActionAccountabilityTrackerOutputSchema.parse(computeTracker(parsed));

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
            trackerId: output.trackerId,
            completedCount: output.actionStatus.filter((a) => a.completed).length,
            atRiskCount: output.atRiskActions.length,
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
        code: "retro-action-accountability-tracker-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
