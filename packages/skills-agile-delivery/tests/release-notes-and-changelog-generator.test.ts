// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — release_notes_and_changelog_generator tests
//
import { describe, it, expect } from "vitest";
import { releaseNotesAndChangelogGeneratorHandler } from "../src/release-notes-and-changelog-generator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  mergedPRs: [
    { id: "11111111-1111-1111-1111-111111111111", number: 1, title: "New feature", author: "33333333-3333-3333-3333-333333333333", mergedAt: new Date().toISOString(), labels: ["feature"] },
    { id: "22222222-2222-2222-2222-222222222222", number: 2, title: "Breaking change", author: "44444444-4444-4444-4444-444444444444", mergedAt: new Date().toISOString(), labels: ["breaking", "fix"] },
  ],
  completedTickets: [
    { id: "55555555-5555-5555-5555-555555555555", title: "Add export", type: "feature", sizePoints: 5 },
    { id: "66666666-6666-6666-6666-666666666666", title: "Fix crash", type: "bug", sizePoints: 2 },
  ],
  version: "1.2.0",
  releaseDate: new Date().toISOString(),
};

describe("release_notes_and_changelog_generator", () => {
  it("generates changelog, ops notes, and customer release notes", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await releaseNotesAndChangelogGeneratorHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await releaseNotesAndChangelogGeneratorHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.changelog.length).toBeGreaterThan(0);
    expect(out.opsNotes.length).toBeGreaterThan(0);
    expect(out.customerReleaseNotes.length).toBeGreaterThan(0);
    expect(out.breakingChanges.length).toBe(1);
    expect(out.featureCount).toBe(1);
    expect(out.bugFixCount).toBe(1);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await releaseNotesAndChangelogGeneratorHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await releaseNotesAndChangelogGeneratorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      releaseNotesAndChangelogGeneratorHandler(
        input,
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await releaseNotesAndChangelogGeneratorHandler(
      { ...input, version: "" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
