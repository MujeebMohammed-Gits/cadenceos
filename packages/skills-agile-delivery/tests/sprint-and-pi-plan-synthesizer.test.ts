// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — sprint_and_pi_plan_synthesizer tests
//
import { describe, it, expect } from "vitest";
import { sprintAndPiPlanSynthesizerHandler } from "../src/sprint-and-pi-plan-synthesizer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  backlog: [
    { id: "11111111-1111-1111-1111-111111111111", sizePoints: 5, priority: 1, ready: true },
    { id: "22222222-2222-2222-2222-222222222222", sizePoints: 8, priority: 2, ready: true },
    { id: "33333333-3333-3333-3333-333333333333", sizePoints: 13, priority: 3, ready: true },
  ],
  capacityHours: 10,
  sprintGoal: "Deliver core checkout flow",
  piObjectives: ["PI Objective 1"],
};

describe("sprint_and_pi_plan_synthesizer", () => {
  it("synthesizes sprint plan within capacity", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await sprintAndPiPlanSynthesizerHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await sprintAndPiPlanSynthesizerHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.sprintGoal).toBe("Deliver core checkout flow");
    expect(out.committedStories.length).toBe(1);
    expect(out.committedPoints).toBe(8);
    expect(out.capacityUtilizationPct).toBeGreaterThanOrEqual(0);
    expect(out.capacityUtilizationPct).toBeLessThanOrEqual(100);
    expect(out.carryOver).toContain("33333333-3333-3333-3333-333333333333");

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await sprintAndPiPlanSynthesizerHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await sprintAndPiPlanSynthesizerHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      sprintAndPiPlanSynthesizerHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await sprintAndPiPlanSynthesizerHandler(
      { ...input, capacityHours: -1 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
