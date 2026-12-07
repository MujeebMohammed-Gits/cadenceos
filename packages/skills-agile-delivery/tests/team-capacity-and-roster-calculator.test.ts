// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — team_capacity_and_roster_calculator tests
//
import { describe, it, expect } from "vitest";
import { teamCapacityAndRosterCalculatorHandler } from "../src/team-capacity-and-roster-calculator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  teamMembers: [
    { id: "11111111-1111-1111-1111-111111111111", name: "Alice", role: "dev", focusFactorPct: 80 },
    { id: "22222222-2222-2222-2222-222222222222", name: "Bob", role: "qa", focusFactorPct: 90 },
  ],
  pto: [{ memberId: "11111111-1111-1111-1111-111111111111", days: 1 }],
  holidays: ["2026-01-01T00:00:00Z"],
  baUTaxPct: 20,
  rampUpPct: 10,
  sprintLengthDays: 10,
};

describe("team_capacity_and_roster_calculator", () => {
  it("computes net capacity with PTO, holidays, focus factor, BAU tax, ramp-up", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await teamCapacityAndRosterCalculatorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await teamCapacityAndRosterCalculatorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.roster.length).toBe(2);
    expect(out.grossCapacityHours).toBe(64 + 72);
    expect(out.effectiveCapacityHours).toBe(37 + 47);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await teamCapacityAndRosterCalculatorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await teamCapacityAndRosterCalculatorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      teamCapacityAndRosterCalculatorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await teamCapacityAndRosterCalculatorHandler(
      { ...input, sprintLengthDays: 0 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
