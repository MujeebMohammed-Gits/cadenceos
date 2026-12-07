// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — daily_standup_and_async_check_in_synthesizer tests
//
import { describe, it, expect } from "vitest";
import { dailyStandupAndAsyncCheckInSynthesizerHandler } from "../src/daily-standup-and-async-check-in-synthesizer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  prs: [
    { id: "11111111-1111-1111-1111-111111111111", number: 1, title: "Fix login", author: "33333333-3333-3333-3333-333333333333", status: "merged", linkedWorkItemId: "44444444-4444-4444-4444-444444444444", ciStatus: "passing" },
    { id: "22222222-2222-2222-2222-222222222222", number: 2, title: "New feature", author: "44444444-4444-4444-4444-444444444444", status: "open", linkedWorkItemId: undefined, ciStatus: "failing" },
  ],
  ciRuns: [
    { id: "66666666-6666-6666-6666-666666666666", pipeline: "ci", status: "failing", durationMinutes: 15 },
  ],
  ticketTransitions: [],
  teamMembers: [
    { id: "33333333-3333-3333-3333-333333333333", name: "Alice", role: "dev", focusFactorPct: 80 },
    { id: "44444444-4444-4444-4444-444444444444", name: "Bob", role: "qa", focusFactorPct: 90 },
  ],
};

describe("daily_standup_and_async_check_in_synthesizer", () => {
  it("correlates PRs, CI runs, and ticket transitions into standup updates", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await dailyStandupAndAsyncCheckInSynthesizerHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await dailyStandupAndAsyncCheckInSynthesizerHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.standupUpdates.length).toBe(2);
    expect(out.blockers.length).toBeGreaterThan(0);
    expect(out.ciFailures.length).toBeGreaterThan(0);
    expect(out.prStatus.length).toBe(2);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await dailyStandupAndAsyncCheckInSynthesizerHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await dailyStandupAndAsyncCheckInSynthesizerHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      dailyStandupAndAsyncCheckInSynthesizerHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await dailyStandupAndAsyncCheckInSynthesizerHandler(
      { ...input, prs: [{ id: "x", number: 0, title: "", author: "y", status: "bad", linkedWorkItemId: undefined, ciStatus: "bad" }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
