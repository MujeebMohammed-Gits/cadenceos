// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — aging_wip_and_blocker_detector tests
//
import { describe, it, expect } from "vitest";
import { agingWipAndBlockerDetectorHandler } from "../src/aging-wip-and-blocker-detector";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  workItems: [
    { id: "11111111-1111-1111-1111-111111111111", title: "Old ticket", status: "In Progress", cycleTimeHours: 100, enteredStatusAt: new Date(Date.now() - 100 * 60 * 60 * 1000).toISOString(), assigneeId: "33333333-3333-3333-3333-333333333333" },
    { id: "22222222-2222-2222-2222-222222222222", title: "Fresh ticket", status: "To Do", cycleTimeHours: 2, enteredStatusAt: new Date().toISOString(), assigneeId: "44444444-4444-4444-4444-444444444444" },
  ],
  cycleTimeSlaHours: 48,
  blockers: [
    { id: "55555555-5555-5555-5555-555555555555", workItemId: "11111111-1111-1111-1111-111111111111", description: "Blocked by API", acknowledged: false },
    { id: "66666666-6666-6666-6666-666666666666", workItemId: "22222222-2222-2222-2222-222222222222", description: "Blocked by design", acknowledged: true },
  ],
};

describe("aging_wip_and_blocker_detector", () => {
  it("flags aging items and unacknowledged blockers", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await agingWipAndBlockerDetectorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await agingWipAndBlockerDetectorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.agingItems.length).toBe(1);
    expect(out.agingItems[0].title).toBe("Old ticket");
    expect(out.unacknowledgedBlockers.length).toBe(1);
    expect(out.unacknowledgedBlockers[0].description).toBe("Blocked by API");
    expect(out.escalations.length).toBeGreaterThan(0);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await agingWipAndBlockerDetectorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await agingWipAndBlockerDetectorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      agingWipAndBlockerDetectorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await agingWipAndBlockerDetectorHandler(
      { ...input, cycleTimeSlaHours: 0 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
