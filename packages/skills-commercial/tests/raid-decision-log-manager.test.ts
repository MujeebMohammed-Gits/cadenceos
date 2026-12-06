// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — raid_and_decision_log_manager tests
import { describe, it, expect } from "vitest";
import { raidDecisionLogManagerHandler } from "../src/raid-decision-log-manager";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("raid_and_decision_log_manager", () => {
  it("happy path scores risks and builds RAID log", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await raidDecisionLogManagerHandler(
      {
        raidEntries: [
          { type: "risk", title: "Vendor delay", description: "Vendor may slip", owner: "PM", impact: 5, probability: 4, status: "open" },
          { type: "issue", title: "Env not ready", description: "Env missing", owner: "Ops", impact: 3, probability: 5, status: "open" },
          { type: "assumption", title: "API stable", description: "Third-party API stable", owner: "Lead", impact: 2, probability: 2, status: "open" },
          { type: "dependency", title: "Identity provider", description: "IdP integration needed", owner: "Sec", impact: 4, probability: 3, status: "open" },
        ],
        adrIds: ["adr-1"],
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.entryCount).toBe(4);
    expect(preview.data?.preview.riskCount).toBe(1);
    expect(preview.data?.preview.issueCount).toBe(1);
    expect(preview.data?.preview.adrCount).toBe(1);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await raidDecisionLogManagerHandler(
      {
        raidEntries: [
          { type: "risk", title: "Vendor delay", description: "Vendor may slip", owner: "PM", impact: 5, probability: 4, status: "open" },
          { type: "issue", title: "Env not ready", description: "Env missing", owner: "Ops", impact: 3, probability: 5, status: "open" },
        ],
        adrIds: ["adr-1"],
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.raidLog).toContain("RAID & Decision Log");
    expect(result.data?.result.openRisks.length).toBe(1);
    expect(result.data?.result.openRisks[0].score).toBe(20);
    expect(result.data?.result.overdueActions.length).toBe(1);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await raidDecisionLogManagerHandler(
      { raidEntries: [{ type: "risk", title: "r", description: "d", owner: "o", impact: 1, probability: 1, status: "open" }] },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await raidDecisionLogManagerHandler(
      { raidEntries: [{ type: "risk", title: "r", description: "d", owner: "o", impact: 1, probability: 1, status: "open" }] },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      raidDecisionLogManagerHandler(
        { raidEntries: [{ type: "risk", title: "r", description: "d", owner: "o", impact: 1, probability: 1, status: "open" }] },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await raidDecisionLogManagerHandler(
      { raidEntries: [{ type: "bogus" as any, title: "r", description: "d", owner: "o", impact: 1, probability: 1, status: "open" }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
