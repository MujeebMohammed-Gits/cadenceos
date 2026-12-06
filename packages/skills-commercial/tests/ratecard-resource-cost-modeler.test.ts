// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — ratecard_and_resource_cost_modeler tests
import { describe, it, expect } from "vitest";
import { ratecardResourceCostModelerHandler } from "../src/ratecard-resource-cost-modeler";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("ratecard_and_resource_cost_modeler", () => {
  it("happy path computes blended rate, burn and margin", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await ratecardResourceCostModelerHandler(
      {
        roles: [
          { role: "Developer", rate: 800, allocationPct: 100 },
          { role: "Designer", rate: 600, allocationPct: 50 },
        ],
        onshoreOffshoreMix: 0.7,
        marginTargetPct: 30,
        overheadPct: 20,
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.roleCount).toBe(2);
    expect(preview.data?.preview.blendedRate).toBeGreaterThan(0);
    expect(preview.data?.preview.monthlyBurn).toBeGreaterThan(0);
    expect(preview.data?.preview.grossMarginPct).toBeCloseTo(30, 0);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await ratecardResourceCostModelerHandler(
      {
        roles: [
          { role: "Developer", rate: 800, allocationPct: 100 },
          { role: "Designer", rate: 600, allocationPct: 50 },
        ],
        onshoreOffshoreMix: 0.7,
        marginTargetPct: 30,
        overheadPct: 20,
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.costModel.length).toBe(2);
    expect(result.data?.result.costModel[0].monthlyCost).toBeCloseTo(800 * 21.75, 0);
    expect(result.data?.result.costModel[1].monthlyCost).toBeCloseTo(600 * 21.75 * 0.5, 0);
    expect(result.data?.result.monthlyBurn).toBeGreaterThan(0);
    expect(result.data?.result.quote.revenue).toBeGreaterThan(result.data?.result.quote.cost);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await ratecardResourceCostModelerHandler(
      { roles: [{ role: "Dev", rate: 500, allocationPct: 100 }], onshoreOffshoreMix: 0.5, marginTargetPct: 20, overheadPct: 10 },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await ratecardResourceCostModelerHandler(
      { roles: [{ role: "Dev", rate: 500, allocationPct: 100 }], onshoreOffshoreMix: 0.5, marginTargetPct: 20, overheadPct: 10 },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      ratecardResourceCostModelerHandler(
        { roles: [{ role: "Dev", rate: 500, allocationPct: 100 }], onshoreOffshoreMix: 0.5, marginTargetPct: 20, overheadPct: 10 },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await ratecardResourceCostModelerHandler(
      { roles: [{ role: "Dev", rate: "not-a-number" as any, allocationPct: 100 }], onshoreOffshoreMix: 0.5, marginTargetPct: 20, overheadPct: 10 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
