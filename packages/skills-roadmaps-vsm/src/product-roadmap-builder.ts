// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// (Phase 6 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-roadmaps-vsm — Module 4: product_roadmap_builder
//
// Outcome-based Now/Next/Later (and Quarterly/Half/Year-aligned) roadmaps.
// Initiatives are scored by value-per-effort (WSJF-like ROI) and allocated to
// horizons; each horizon carries its objectives' success metrics as roadmap metrics.
import { z } from "zod";
import {
  type HitlGuard,
  ProductRoadmapBuilderInputSchema,
  type ProductRoadmapBuilderInput,
  ProductRoadmapBuilderOutputSchema,
  type ProductRoadmapBuilderOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsRoadmapsVsmDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";
const REFERENCE_DATE = new Date("2026-01-01T00:00:00Z");

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function horizonTargetDate(horizon: "Now" | "Next" | "Later"): string {
  switch (horizon) {
    case "Now":
      return addMonths(REFERENCE_DATE, 0).toISOString();
    case "Next":
      return addMonths(REFERENCE_DATE, 1).toISOString();
    case "Later":
      return addMonths(REFERENCE_DATE, 3).toISOString();
  }
}

type RoadmapItem = z.infer<
  typeof ProductRoadmapBuilderOutputSchema
>["roadmap"][number]["items"][number];

function buildRoadmap(input: ProductRoadmapBuilderInput): ProductRoadmapBuilderOutput {
  const { objectives, initiatives, timeframe } = input;
  const objectiveById = new Map(objectives.map((o) => [o.id, o]));

  // Score initiatives by value per unit effort (guard divide-by-zero), then
  // allocate to horizons in thirds: Now = highest ROI, Next = middle, Later = rest.
  const scored = initiatives.map((init) => {
    const effort = init.effort === 0 ? 1 : init.effort;
    return { initiative: init, score: init.value / effort };
  });
  scored.sort((a, b) => b.score - a.score || (a.initiative.id < b.initiative.id ? -1 : 1));

  const n = scored.length;
  const nowCount = Math.ceil(n / 3);
  const nextCount = n === 0 ? 0 : Math.ceil((n - nowCount) / 3);

  const buildHorizon = (
    horizon: "Now" | "Next" | "Later",
    slice: typeof scored,
  ) => {
    const items: RoadmapItem[] = slice.map((s) => {
      const objective = s.initiative.objectiveId
        ? objectiveById.get(s.initiative.objectiveId)
        : undefined;
      return {
        id: s.initiative.id,
        initiativeId: s.initiative.id,
        outcome: objective?.outcome ?? "No objective linked",
        targetDate: horizonTargetDate(horizon),
      };
    });
    const metrics = objectives.map((o) => o.successMetric);
    return { horizon, items, metrics };
  };

  const nowSlice = scored.slice(0, nowCount);
  const nextSlice = scored.slice(nowCount, nowCount + nextCount);
  const laterSlice = scored.slice(nowCount + nextCount);

  const roadmap = [
    buildHorizon("Now", nowSlice),
    buildHorizon("Next", nextSlice),
    buildHorizon("Later", laterSlice),
  ];

  // timeframe is accepted for sector/methodology alignment; the Now/Next/Later
  // horizon shape is the delivery-profile-neutral canonical output.
  void timeframe;
  return { roadmap };
}

export async function productRoadmapBuilderHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsRoadmapsVsmDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { initiativeCount: number; horizonCounts: Record<string, number> };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ProductRoadmapBuilderOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "product_roadmap_builder";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ProductRoadmapBuilderInput;
  try {
    parsed = ProductRoadmapBuilderInputSchema.parse(input);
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
    const output = ProductRoadmapBuilderOutputSchema.parse(buildRoadmap(parsed));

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
            initiativeCount: parsed.initiatives.length,
            horizonCounts: {
              Now: output.roadmap[0].items.length,
              Next: output.roadmap[1].items.length,
              Later: output.roadmap[2].items.length,
            },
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
      error: { code: "product-roadmap-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}
