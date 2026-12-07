// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — backlog_hygiene_and_readiness_auditor tests
//
import { describe, it, expect } from "vitest";
import { backlogHygieneAndReadinessAuditorHandler } from "../src/backlog-hygiene-and-readiness-auditor";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  backlogItems: [
    { id: "11111111-1111-1111-1111-111111111111", title: "Login screen", description: "User login", size: 3, ac: true, priority: 1, estimate: 8, owner: "alice" },
    { id: "22222222-2222-2222-2222-222222222222", title: "Login screen", description: "User login", size: 1, ac: false, priority: 1, estimate: 0, owner: "" },
  ],
  dorChecklist: ["title is defined", "acceptance criteria are defined"],
};

describe("backlog_hygiene_and_readiness_auditor", () => {
  it("audits Definition of Ready and flags duplicates", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await backlogHygieneAndReadinessAuditorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await backlogHygieneAndReadinessAuditorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.dorResults.length).toBe(2);
    expect(out.dorResults[0].ready).toBe(true);
    expect(out.dorResults[1].ready).toBe(false);
    expect(out.readinessPct).toBe(50);
    expect(out.recommendations.some((r) => r.includes("duplicate"))).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await backlogHygieneAndReadinessAuditorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await backlogHygieneAndReadinessAuditorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      backlogHygieneAndReadinessAuditorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await backlogHygieneAndReadinessAuditorHandler(
      { ...input, backlogItems: [{ id: "x", title: "", description: "", size: 0, ac: false, priority: 0, estimate: 0, owner: "" }] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
