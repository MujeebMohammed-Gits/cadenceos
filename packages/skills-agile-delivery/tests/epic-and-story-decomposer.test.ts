// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — epic_and_story_decomposer tests
//
import { describe, it, expect } from "vitest";
import { epicStoryDecomposerHandler } from "../src/epic-and-story-decomposer";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  initiative: "Online citizen self-service portal",
  methodology: "scrum" as const,
  userPersonas: [
    { name: "Citizen", goal: "apply for benefits", pain: "long wait times" },
    { name: "Caseworker", goal: "review applications", pain: "manual data entry" },
  ],
};

describe("epic_and_story_decomposer", () => {
  it("decomposes initiative into epics, features, stories, subtasks", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await epicStoryDecomposerHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await epicStoryDecomposerHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.epics.length).toBeGreaterThan(0);
    expect(out.features.length).toBeGreaterThan(0);
    expect(out.stories.length).toBeGreaterThan(0);
    expect(out.subtasks.length).toBeGreaterThan(0);

    const moscoWValues = new Set(out.stories.map((s) => s.moscoW));
    expect([...moscoWValues].some((v) => ["M", "S", "C", "W"].includes(v))).toBe(true);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await epicStoryDecomposerHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await epicStoryDecomposerHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      epicStoryDecomposerHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await epicStoryDecomposerHandler(
      { ...input, methodology: "invalid" as any },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
