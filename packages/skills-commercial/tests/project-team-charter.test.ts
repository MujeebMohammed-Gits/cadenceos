// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — project_and_team_charter_generator tests
import { describe, it, expect } from "vitest";
import { projectTeamCharterHandler } from "../src/project-team-charter";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

const input = {
  project: { id: "123e4567-e89b-42d3-a456-426614174000", name: "Platform Delivery", description: "Build a cloud-native platform", sponsor: "Exec Sponsor" },
  stakeholders: [
    { id: "123e4567-e89b-42d3-a456-426614174001", name: "Alice", role: "Product Owner", influence: 5, interest: 5 },
    { id: "123e4567-e89b-42d3-a456-426614174002", name: "Bob", role: "Developer", influence: 3, interest: 4 },
  ],
  methodology: "prince2",
  sector: "public_gds",
  teamTopologyPreference: "Two-pizza squad",
};

describe("project_and_team_charter_generator", () => {
  it("happy path produces charter + PRINCE2 PID + RACI", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await projectTeamCharterHandler(input, { dryRun: true }, deps);
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(typeof preview.data?.confirmationToken).toBe("string");
    expect(preview.data?.preview.activityCount).toBeGreaterThan(0);
    expect(preview.data?.preview.stakeholderCount).toBe(2);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await projectTeamCharterHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.charter).toContain("Project & Team Charter — Platform Delivery");
    expect(result.data?.result.charter).toContain("prince2");
    expect(result.data?.result.pid).toBeDefined();
    expect(result.data?.result.pid).toContain("PRINCE2 Project Initiation Document");
    expect(result.data?.result.raci.length).toBeGreaterThan(0);
    expect(result.data?.result.teamTopology).toBe("Two-pizza squad");
    expect(result.data?.result.workingAgreements.length).toBeGreaterThan(0);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("non-prince2 methodology omits PID", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await projectTeamCharterHandler({ ...input, methodology: "scrum" }, { dryRun: true }, deps);
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await projectTeamCharterHandler({ ...input, methodology: "scrum" }, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);
    expect(result.ok).toBe(true);
    expect(result.data?.result.pid).toBeUndefined();
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await projectTeamCharterHandler(input, { dryRun: true }, deps);
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await projectTeamCharterHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      projectTeamCharterHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await projectTeamCharterHandler(
      { project: { id: "", name: "", description: "", sponsor: "" }, stakeholders: [], methodology: "scrum" as const, sector: "public_gds" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
