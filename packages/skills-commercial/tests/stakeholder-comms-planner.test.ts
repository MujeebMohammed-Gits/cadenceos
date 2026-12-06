// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — stakeholder_and_comms_planner tests
import { describe, it, expect } from "vitest";
import { stakeholderCommsPlannerHandler } from "../src/stakeholder-comms-planner";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("stakeholder_and_comms_planner", () => {
  it("happy path builds power/interest matrix and cadence", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await stakeholderCommsPlannerHandler(
      {
        stakeholders: [
          { id: "123e4567-e89b-42d3-a456-426614174001", name: "Exec", role: "Sponsor", influence: 5, interest: 5 },
          { id: "123e4567-e89b-42d3-a456-426614174002", name: "User", role: "End user", influence: 2, interest: 4 },
          { id: "123e4567-e89b-42d3-a456-426614174003", name: "Vendor", role: "Supplier", influence: 4, interest: 2 },
          { id: "123e4567-e89b-42d3-a456-426614174004", name: "Observer", role: "Auditor", influence: 1, interest: 1 },
        ],
        projectPhases: ["Discovery", "Alpha", "Beta"],
        commsCadence: {},
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.stakeholderCount).toBe(4);
    expect(preview.data?.preview.manageCloselyCount).toBe(1);
    expect(preview.data?.preview.keepSatisfiedCount).toBe(1);
    expect(preview.data?.preview.keepInformedCount).toBe(1);
    expect(preview.data?.preview.monitorCount).toBe(1);
    expect(preview.data?.preview.commsPlanCount).toBe(4);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await stakeholderCommsPlannerHandler(
      {
        stakeholders: [
          { id: "123e4567-e89b-42d3-a456-426614174001", name: "Exec", role: "Sponsor", influence: 5, interest: 5 },
          { id: "123e4567-e89b-42d3-a456-426614174002", name: "User", role: "End user", influence: 2, interest: 4 },
          { id: "123e4567-e89b-42d3-a456-426614174003", name: "Vendor", role: "Supplier", influence: 4, interest: 2 },
          { id: "123e4567-e89b-42d3-a456-426614174004", name: "Observer", role: "Auditor", influence: 1, interest: 1 },
        ],
        projectPhases: ["Discovery", "Alpha", "Beta"],
        commsCadence: {},
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.commsPlan.length).toBe(4);
    expect(result.data?.result.raciOverlap.length).toBeGreaterThan(0);
    expect(result.data?.result.commsPlan[0].channel).toBe("Face-to-face / video call");
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await stakeholderCommsPlannerHandler(
      { stakeholders: [{ id: "00000000-0000-0000-0000-000000000003", name: "X", role: "r", influence: 1, interest: 1 }], projectPhases: ["A"], commsCadence: {} },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await stakeholderCommsPlannerHandler(
      { stakeholders: [{ id: "00000000-0000-0000-0000-000000000003", name: "X", role: "r", influence: 1, interest: 1 }], projectPhases: ["A"], commsCadence: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      stakeholderCommsPlannerHandler(
        { stakeholders: [{ id: "00000000-0000-0000-0000-000000000003", name: "X", role: "r", influence: 1, interest: 1 }], projectPhases: ["A"], commsCadence: {} },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await stakeholderCommsPlannerHandler(
      { stakeholders: [{ id: 123 as any, name: "X", influence: 1, interest: 1 }], projectPhases: [], commsCadence: {} },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
