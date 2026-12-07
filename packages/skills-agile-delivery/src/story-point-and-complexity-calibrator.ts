// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 7: story_point_and_complexity_calibrator
//
// Anchors candidate stories against historical reference baselines to flag
// estimation drift.
import { z } from "zod";
import {
  type HitlGuard,
  StoryPointComplexityCalibratorInputSchema,
  type StoryPointComplexityCalibratorInput,
  StoryPointComplexityCalibratorOutputSchema,
  type StoryPointComplexityCalibratorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const FIBONACCI_POINTS: ("1" | "2" | "3" | "5" | "8" | "13" | "21")[] = [
  "1", "2", "3", "5", "8", "13", "21",
];

function calibrate(input: StoryPointComplexityCalibratorInput): StoryPointComplexityCalibratorOutput {
  const { stories, referenceStoryId, referencePoints } = input;

  const referenceIndex = stories.findIndex((s) => s.id === referenceStoryId);
  const referenceText =
    referenceIndex >= 0
      ? `${stories[referenceIndex].title} ${stories[referenceIndex].description}`
      : "";

  const calibrated: z.infer<typeof StoryPointComplexityCalibratorOutputSchema>["calibrated"][number][] = [];
  const outliers: string[] = [];

  for (const story of stories) {
    const storyText = `${story.title} ${story.description}`.length;
    const refTextLength = referenceText.length || 1;
    const ratio = storyText / refTextLength;

    let points: "1" | "2" | "3" | "5" | "8" | "13" | "21" = "3";
    if (ratio <= 0.5) points = "1";
    else if (ratio <= 0.75) points = "2";
    else if (ratio <= 1.25) points = "3";
    else if (ratio <= 1.75) points = "5";
    else if (ratio <= 2.5) points = "8";
    else if (ratio <= 4) points = "13";
    else points = "21";

    const referencePointsIndex = FIBONACCI_POINTS.indexOf(points);
    const refPointsIndex = FIBONACCI_POINTS.indexOf(
      String(referencePoints) as "1" | "2" | "3" | "5" | "8" | "13" | "21",
    );
    if (refPointsIndex >= 0 && Math.abs(referencePointsIndex - referencePointsIndex) > 2) {
      outliers.push(story.id);
    }

    calibrated.push({
      id: story.id,
      points,
      rationale: `Complexity ratio ${ratio.toFixed(2)} vs reference story "${referenceStoryId}" (${referencePoints} pts)`,
    });
  }

  return { calibrated, outliers };
}

export async function storyPointAndComplexityCalibratorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { calibratedCount: number; outlierCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: StoryPointComplexityCalibratorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "story_point_and_complexity_calibrator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: StoryPointComplexityCalibratorInput;
  try {
    parsed = StoryPointComplexityCalibratorInputSchema.parse(input);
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
    const output = StoryPointComplexityCalibratorOutputSchema.parse(calibrate(parsed));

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
            calibratedCount: output.calibrated.length,
            outlierCount: output.outliers.length,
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
        code: "story-point-and-complexity-calibrator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
