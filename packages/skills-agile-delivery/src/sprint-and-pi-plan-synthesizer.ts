// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 7: sprint_and_pi_plan_synthesizer
//
// Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to
// milestone plans and net capacity.
import { z } from "zod";
import {
  type HitlGuard,
  SprintPiPlanSynthesizerInputSchema,
  type SprintPiPlanSynthesizerInput,
  SprintPiPlanSynthesizerOutputSchema,
  type SprintPiPlanSynthesizerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const POINTS_PER_HOUR = 1;

function synthesizePlan(input: SprintPiPlanSynthesizerInput): SprintPiPlanSynthesizerOutput {
  const { backlog, capacityHours, sprintGoal, piObjectives } = input;

  const readyBacklog = [...backlog].filter((b) => b.ready).sort((a, b) => b.priority - a.priority);

  const committedStories: z.infer<typeof SprintPiPlanSynthesizerOutputSchema>["committedStories"][number][] = [];
  let committedPoints = 0;
  let committedHours = 0;

  for (const story of readyBacklog) {
    const estimatedHours = story.sizePoints / POINTS_PER_HOUR;
    if (committedHours + estimatedHours <= capacityHours || capacityHours === 0) {
      committedStories.push({ id: story.id, sizePoints: story.sizePoints });
      committedPoints += story.sizePoints;
      committedHours += estimatedHours;
    }
  }

  const capacityUtilizationPct =
    capacityHours > 0 ? Math.round((committedHours / capacityHours) * 100) : 0;

  const carryOver = readyBacklog
    .filter((b) => !committedStories.some((c) => c.id === b.id))
    .map((b) => b.id);

  const goal = sprintGoal ?? `Deliver the top ${committedStories.length} prioritized story(ies) within this sprint`;

  const piObjectivesMapping: z.infer<typeof SprintPiPlanSynthesizerOutputSchema>["piObjectivesMapping"] = {};
  for (const obj of piObjectives ?? []) {
    piObjectivesMapping[obj] = committedStories.map((s) => s.id);
  }

  return {
    sprintGoal: goal,
    committedStories,
    committedPoints,
    capacityUtilizationPct,
    carryOver,
    piObjectivesMapping,
  };
}

export async function sprintAndPiPlanSynthesizerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { committedPoints: number; capacityUtilizationPct: number; carryOverCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: SprintPiPlanSynthesizerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "sprint_and_pi_plan_synthesizer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: SprintPiPlanSynthesizerInput;
  try {
    parsed = SprintPiPlanSynthesizerInputSchema.parse(input);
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
    const output = SprintPiPlanSynthesizerOutputSchema.parse(synthesizePlan(parsed));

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
            committedPoints: output.committedPoints,
            capacityUtilizationPct: output.capacityUtilizationPct,
            carryOverCount: output.carryOver.length,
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
        code: "sprint-and-pi-plan-synthesizer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
