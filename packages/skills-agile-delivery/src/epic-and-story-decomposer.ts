// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 6: epic_and_story_decomposer
//
// Breaks Initiatives/PRDs/SOW deliverables into Epics -> Features ->
// Vertical-Sliced User Stories -> Subtasks, supporting DSDM MoSCoW & XP formats.
import { z } from "zod";
import {
  type HitlGuard,
  EpicStoryDecomposerInputSchema,
  type EpicStoryDecomposerInput,
  EpicStoryDecomposerOutputSchema,
  type EpicStoryDecomposerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function newId(): string {
  return crypto.randomUUID();
}

const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;
const MOSCOW: ("M" | "S" | "C" | "W")[] = ["M", "S", "C", "W"];

function decompose(input: EpicStoryDecomposerInput): EpicStoryDecomposerOutput {
  const { initiative, methodology, userPersonas, sizeCap } = input;

  const epics: z.infer<typeof EpicStoryDecomposerOutputSchema>["epics"][number][] = [
    {
      id: newId(),
      name: `Epic: Deliver ${initiative}`,
      objective: `Deliver ${initiative} end-to-end with measurable outcomes`,
    },
  ];

  const features: z.infer<typeof EpicStoryDecomposerOutputSchema>["features"][number][] = [];
  const stories: z.infer<typeof EpicStoryDecomposerOutputSchema>["stories"][number][] = [];
  const subtasks: z.infer<typeof EpicStoryDecomposerOutputSchema>["subtasks"][number][] = [];

  let storyIndex = 0;
  for (const persona of userPersonas) {
    const feature = {
      id: newId(),
      epicId: epics[0].id,
      name: `Feature: ${persona.goal} for ${persona.name}`,
    };
    features.push(feature);

    for (const slice of ["happy path", "edge case"]) {
      const story = {
        id: newId(),
        featureId: feature.id,
        title: `As a ${persona.name}, I can ${persona.goal} (${slice})`,
        description: `${persona.pain} is addressed by delivering ${slice} for ${persona.goal}.`,
        sizePoints: FIBONACCI_POINTS[storyIndex % FIBONACCI_POINTS.length],
        moscoW: MOSCOW[storyIndex % MOSCOW.length],
        persona: persona.name,
      };
      stories.push(story);

      subtasks.push({
        id: newId(),
        storyId: story.id,
        name: `Implement ${story.title}`,
      });
      subtasks.push({
        id: newId(),
        storyId: story.id,
        name: `Verify ${story.title}`,
      });
      storyIndex++;
    }
  }

  let finalStories = stories;
  if (sizeCap && finalStories.length > sizeCap) {
    finalStories = finalStories.slice(0, sizeCap);
  }
  const keptStoryIds = new Set(finalStories.map((s) => s.id));
  const finalSubtasks = subtasks.filter((s) => keptStoryIds.has(s.storyId));

  const methodologyLabel =
    methodology === "safe" || methodology === "less"
      ? `${methodology.toUpperCase()} program increment`
      : methodology === "xp"
        ? "XP iteration"
        : "sprint";

  void methodologyLabel;
  return {
    epics,
    features,
    stories: finalStories,
    subtasks: finalSubtasks,
  };
}

export async function epicStoryDecomposerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { epicCount: number; featureCount: number; storyCount: number; subtaskCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: EpicStoryDecomposerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "epic_and_story_decomposer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: EpicStoryDecomposerInput;
  try {
    parsed = EpicStoryDecomposerInputSchema.parse(input);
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
    const output = EpicStoryDecomposerOutputSchema.parse(decompose(parsed));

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
            epicCount: output.epics.length,
            featureCount: output.features.length,
            storyCount: output.stories.length,
            subtaskCount: output.subtasks.length,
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
      error: { code: "epic-story-decomposer-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}
