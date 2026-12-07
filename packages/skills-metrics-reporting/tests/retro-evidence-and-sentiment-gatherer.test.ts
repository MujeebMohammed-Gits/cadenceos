// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — retro_evidence_and_sentiment_gatherer tests
//
import { describe, it, expect } from "vitest";
import { retroEvidenceAndSentimentGathererHandler } from "../src/retro-evidence-and-sentiment-gatherer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  sprintId: "Sprint 12",
  sprintGoal: "Deliver checkout flow",
  carryoverRatePct: 35,
  prReviewLatencyHours: 72,
  incidentCount: 2,
  scopeChurnPct: 25,
  teamSentiment: [
    { memberId: "11111111-1111-1111-1111-111111111111", sentiment: "positive", note: "Good momentum" },
    { memberId: "22222222-2222-2222-2222-222222222222", sentiment: "negative", note: "Blocked by dep" },
    { memberId: "33333333-3333-3333-3333-333333333333", sentiment: "neutral", note: "" },
  ],
  format: "4Ls",
  workspaceId: "00000000-0000-0000-0000-000000000000",
};

describe("retro_evidence_and_sentiment_gatherer", () => {
  it("synthesizes sprint evidence into structured retro prompts", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await retroEvidenceAndSentimentGathererHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await retroEvidenceAndSentimentGathererHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.evidenceId).toBeDefined();
    expect(out.sprintId).toBe("Sprint 12");
    expect(out.format).toBe("4Ls");
    expect(out.evidenceSummary.carryoverRatePct).toBe(35);
    expect(out.evidenceSummary.prReviewLatencyHours).toBe(72);
    expect(out.evidenceSummary.incidentCount).toBe(2);
    expect(out.evidenceSummary.scopeChurnPct).toBe(25);
    expect(typeof out.structuredPrompt).toBe("string");
    expect(out.structuredPrompt.length).toBeGreaterThan(0);
    expect(out.structuredPrompt).toContain("4Ls");
    expect(Array.isArray(out.categories)).toBe(true);
    expect(out.categories.length).toBeGreaterThan(0);
    expect(Array.isArray(out.suggestedActions)).toBe(true);
    expect(out.suggestedActions.length).toBeGreaterThan(0);
    expect(out.sentimentSummary.positive).toBe(1);
    expect(out.sentimentSummary.negative).toBe(1);
    expect(out.sentimentSummary.neutral).toBe(1);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("supports sailboat, starfish and mad-sad-glad formats", async () => {
    const deps = makeDeps();
    for (const format of ["sailboat", "starfish", "mad-sad-glad"] as const) {
      const result = await retroEvidenceAndSentimentGathererHandler(
        { ...input, format },
        { dryRun: true },
        deps,
      );
      expect(result.ok).toBe(true);
      const confirmed = await retroEvidenceAndSentimentGathererHandler(
        { ...input, format },
        { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
        deps,
      );
      expect(confirmed.data!.result.format).toBe(format);
      expect(confirmed.data!.result.structuredPrompt.length).toBeGreaterThan(0);
    }
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await retroEvidenceAndSentimentGathererHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await retroEvidenceAndSentimentGathererHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      retroEvidenceAndSentimentGathererHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await retroEvidenceAndSentimentGathererHandler(
      { ...input, carryoverRatePct: 101 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
