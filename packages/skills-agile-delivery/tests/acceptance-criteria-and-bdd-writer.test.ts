// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — acceptance_criteria_and_bdd_writer tests
//
import { describe, it, expect } from "vitest";
import { acceptanceCriteriaBddWriterHandler } from "../src/acceptance-criteria-and-bdd-writer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  story: {
    id: "11111111-1111-1111-1111-111111111111",
    title: "Submit application",
    description: "Citizen submits a benefits application online",
  },
  nfrs: [
    { type: "performance", requirement: "Response under 2s" },
    { type: "security", requirement: "OIDC authentication" },
    { type: "accessibility", requirement: "WCAG 2.2 AA compliant" },
  ],
};

describe("acceptance_criteria_and_bdd_writer", () => {
  it("generates Gherkin scenarios and NFRs", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await acceptanceCriteriaBddWriterHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await acceptanceCriteriaBddWriterHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.gherkin.length).toBe(3);
    expect(out.gherkin.every((g) => g.given.length > 0 && g.when.length > 0 && g.then.length > 0)).toBe(true);
    expect(out.nfrTestabilityScore).toBeGreaterThanOrEqual(0);
    expect(out.nfrTestabilityScore).toBeLessThanOrEqual(100);
    expect(out.automatable).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await acceptanceCriteriaBddWriterHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await acceptanceCriteriaBddWriterHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      acceptanceCriteriaBddWriterHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await acceptanceCriteriaBddWriterHandler(
      { ...input, nfrs: [{ type: "invalid" as any, requirement: "x" }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
