// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — Module 4: team_and_art_roadmap_planner
//
// Multi-squad / SAFe ART Program Board with swimlanes, cross-team dependency
// mapping, cycle detection, and capacity bottleneck detection (lowest-capacity
// squad flagged as the ART constraint).
import { z } from "zod";
import {
  type HitlGuard,
  TeamArtRoadmapPlannerInputSchema,
  type TeamArtRoadmapPlannerInput,
  TeamArtRoadmapPlannerOutputSchema,
  type TeamArtRoadmapPlannerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsRoadmapsVsmDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function buildArtRoadmap(input: TeamArtRoadmapPlannerInput): TeamArtRoadmapPlannerOutput {
  const { squads, dependencies, piCadenceWeeks } = input;

  // Dependency graph + cycle detection (Kahn's topological sort).
  const squadIds = new Set(squads.map((s) => s.id));
  const incoming = new Map(squads.map((s) => [s.id, 0]));
  const outgoing = new Map(squads.map((s) => [s.id, [] as string[]]));
  for (const dep of dependencies) {
    if (squadIds.has(dep.from) && squadIds.has(dep.to)) {
      incoming.set(dep.to, (incoming.get(dep.to) ?? 0) + 1);
      outgoing.get(dep.from)!.push(dep.to);
    }
  }
  const ready = squads.filter((s) => (incoming.get(s.id) ?? 0) === 0).map((s) => s.id);
  const topo: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    topo.push(id);
    for (const succ of outgoing.get(id)!) {
      incoming.set(succ, (incoming.get(succ) ?? 1) - 1);
      if ((incoming.get(succ) ?? 0) === 0) ready.push(succ);
    }
  }
  if (topo.length !== squads.length) {
    throw new Error("circular dependency detected among squads");
  }

  const dependencyOn = new Map(squads.map((s) => [s.id, [] as string[]]));
  for (const dep of dependencies) {
    if (squadIds.has(dep.from) && squadIds.has(dep.to)) {
      dependencyOn.get(dep.from)!.push(dep.to);
    }
  }

  // Capacity bottleneck: squad with the lowest capacity constrains the ART.
  const bottleneck = squads.reduce(
    (best, s) => (!best || s.capacity < best.capacity ? s : best),
    null as { id: string; name: string; capacity: number } | null,
  );

  const programBoard = squads.map((squad) => ({
    squadId: squad.id,
    piObjectives: [
      `PI objective for ${squad.name} (capacity ${squad.capacity})`,
      `Deliver committed features for ${squad.name}`,
    ],
    dependenciesOnOtherSquads: dependencyOn.get(squad.id) ?? [],
  }));

  const crossTeamDependencies = dependencies.map(
    (dep) => `${dep.from} → ${dep.to} (${dep.type})`,
  );
  if (bottleneck) {
    crossTeamDependencies.push(
      `Capacity bottleneck: ${bottleneck.id} (${bottleneck.name}) has lowest capacity ${bottleneck.capacity} and may constrain the ART`,
    );
  }

  return {
    programBoard,
    crossTeamDependencies,
    syncCadence: `Every ${piCadenceWeeks} weeks (PI sync / ART sync)`,
  };
}

export async function teamArtRoadmapPlannerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsRoadmapsVsmDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { squadCount: number; dependencyCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: TeamArtRoadmapPlannerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "team_and_art_roadmap_planner";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: TeamArtRoadmapPlannerInput;
  try {
    parsed = TeamArtRoadmapPlannerInputSchema.parse(input);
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
    const output = TeamArtRoadmapPlannerOutputSchema.parse(buildArtRoadmap(parsed));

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
            squadCount: parsed.squads.length,
            dependencyCount: parsed.dependencies.length,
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
      (err as Error).message === "fresh idempotency key required" ||
      (err as Error).message === "circular dependency detected among squads"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: { code: "team-art-roadmap-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}
