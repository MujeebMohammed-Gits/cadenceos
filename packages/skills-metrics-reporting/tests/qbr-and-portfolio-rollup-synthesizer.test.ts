// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — qbr_and_portfolio_rollup_synthesizer tests
//
import { describe, it, expect } from "vitest";
import { qbrAndPortfolioRollupSynthesizerHandler } from "../src/qbr-and-portfolio-rollup-synthesizer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  quarter: "Q1 2026",
  squads: [
    { id: "11111111-1111-1111-1111-111111111111", name: "Squad Alpha", kpis: { velocity: 30, quality: 90 } },
    { id: "22222222-2222-2222-2222-222222222222", name: "Squad Bravo", kpis: { velocity: 25, quality: 85 } },
  ],
  okrs: [
    {
      id: "33333333-3333-3333-3333-333333333333",
      objective: "Improve delivery speed",
      keyResults: [
        { id: "44444444-4444-4444-4444-444444444444", target: 50, current: 40, confidence: 80 },
        { id: "55555555-5555-5555-5555-555555555555", target: 100, current: 90, confidence: 90 },
      ],
    },
  ],
  dependencies: [
    { id: "66666666-6666-6666-6666-666666666666", from: "Squad Alpha", to: "Squad Bravo", type: "technical", risk: "HIGH" },
    { id: "77777777-7777-7777-7777-777777777777", from: "Squad Bravo", to: "Squad Alpha", type: "data", risk: "LOW" },
  ],
  budgetBurn: [
    { project: "Project X", planned: 100000, actual: 130000 },
    { project: "Project Y", planned: 50000, actual: 45000 },
  ],
  workspaceId: "00000000-0000-0000-0000-000000000000",
};

describe("qbr_and_portfolio_rollup_synthesizer", () => {
  it("aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await qbrAndPortfolioRollupSynthesizerHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await qbrAndPortfolioRollupSynthesizerHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.rollupId).toBeDefined();
    expect(out.quarter).toBe("Q1 2026");
    expect(out.okrProgress.length).toBe(1);
    expect(out.okrProgress[0].progressPct).toBeGreaterThan(0);
    expect(["ON_TRACK", "AT_RISK", "OFF_TRACK"]).toContain(out.okrProgress[0].status);
    expect(out.dependencyRisks.length).toBe(1);
    expect(out.dependencyRisks[0]).toContain("Squad Alpha");
    expect(out.budgetBurn.length).toBe(2);
    const overBudget = out.budgetBurn.find((b) => b.project === "Project X");
    expect(overBudget!.variancePct).toBe(30);
    expect(overBudget!.status).toBe("OFF_TRACK");
    expect(out.squadRollups.length).toBe(2);
    expect(typeof out.executiveSummary).toBe("string");
    expect(Array.isArray(out.recommendations)).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await qbrAndPortfolioRollupSynthesizerHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await qbrAndPortfolioRollupSynthesizerHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      qbrAndPortfolioRollupSynthesizerHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await qbrAndPortfolioRollupSynthesizerHandler(
      { ...input, quarter: "" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
