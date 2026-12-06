// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — team_and_art_roadmap_planner tests
//
// Covers ART program board, cross-team dependencies, capacity bottleneck,
// squad cycle detection, and HITL safety.
import { describe, it, expect } from "vitest";
import { teamArtRoadmapPlannerHandler } from "../src/team-art-roadmap-planner";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const squads = [
  { id: "11111111-1111-1111-1111-111111111111", name: "Squad A", capacity: 20 },
  { id: "22222222-2222-2222-2222-222222222222", name: "Squad B", capacity: 10 },
];
const dependencies = [{ from: "22222222-2222-2222-2222-222222222222", to: "11111111-1111-1111-1111-111111111111", type: "Blocks" }];

describe("team_and_art_roadmap_planner", () => {
  it("builds program board, flags bottleneck, and sync cadence", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await teamArtRoadmapPlannerHandler(
      { squads, dependencies, piCadenceWeeks: 2 },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);

    const confirmed = await teamArtRoadmapPlannerHandler(
      { squads, dependencies, piCadenceWeeks: 2 },
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const board = confirmed.data!.result.programBoard;
    expect(board.length).toBe(2);
    expect(board.find((b) => b.squadId === "11111111-1111-1111-1111-111111111111")?.dependenciesOnOtherSquads).toEqual([]);
    expect(board.find((b) => b.squadId === "22222222-2222-2222-2222-222222222222")?.dependenciesOnOtherSquads).toContain("11111111-1111-1111-1111-111111111111");

    const depsList = confirmed.data!.result.crossTeamDependencies;
    expect(depsList.some((d) => d.includes("→") && d.includes("Blocks"))).toBe(true);
    expect(depsList.some((d) => d.includes("Capacity bottleneck") && d.includes("Squad B"))).toBe(true);
    expect(confirmed.data!.result.syncCadence).toBe("Every 2 weeks (PI sync / ART sync)");

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("circular squad dependency is detected and thrown", async () => {
    const cyclicSquads = [
      { id: "11111111-1111-1111-1111-111111111111", name: "Squad A", capacity: 20 },
      { id: "22222222-2222-2222-2222-222222222222", name: "Squad B", capacity: 10 },
    ];
    const cyclicDeps = [
      { from: "11111111-1111-1111-1111-111111111111", to: "22222222-2222-2222-2222-222222222222", type: "Blocks" },
      { from: "22222222-2222-2222-2222-222222222222", to: "11111111-1111-1111-1111-111111111111", type: "Blocks" },
    ];

    // Cycle detection throws even on dry run.
    await expect(
      teamArtRoadmapPlannerHandler(
        { squads: cyclicSquads, dependencies: cyclicDeps, piCadenceWeeks: 2 },
        { dryRun: true },
        makeDeps(),
      ),
    ).rejects.toThrow("circular dependency detected among squads");
  });

  it("invalid input returns validation-error", async () => {
    const result = await teamArtRoadmapPlannerHandler(
      { squads: [{ id: "sq1", name: "Squad A", capacity: 0 }], dependencies: [], piCadenceWeeks: 0 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
