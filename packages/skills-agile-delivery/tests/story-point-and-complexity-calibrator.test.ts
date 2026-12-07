// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — story_point_and_complexity_calibrator tests
//
import { describe, it, expect } from "vitest";
import { storyPointAndComplexityCalibratorHandler } from "../src/story-point-and-complexity-calibrator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  stories: [
    { id: "11111111-1111-1111-1111-111111111111", title: "Login button", description: "A simple button to log the user in" },
    { id: "22222222-2222-2222-2222-222222222222", title: "Complex reporting dashboard", description: "A full reporting dashboard with filters, exports, charts, real-time data, user preferences, and audit trails" },
  ],
  referenceStoryId: "11111111-1111-1111-1111-111111111111",
  referencePoints: 3,
};

describe("story_point_and_complexity_calibrator", () => {
  it("calibrates stories against reference baseline", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await storyPointAndComplexityCalibratorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await storyPointAndComplexityCalibratorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.calibrated.length).toBe(2);
    expect(out.calibrated.every((c) => ["1","2","3","5","8","13","21"].includes(c.points))).toBe(true);
    expect(out.calibrated.every((c) => c.rationale.length > 0)).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await storyPointAndComplexityCalibratorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await storyPointAndComplexityCalibratorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      storyPointAndComplexityCalibratorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await storyPointAndComplexityCalibratorHandler(
      { ...input, referencePoints: 0 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
