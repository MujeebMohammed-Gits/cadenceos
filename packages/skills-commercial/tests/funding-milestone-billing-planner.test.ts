// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — funding_and_milestone_billing_planner tests
import { describe, it, expect } from "vitest";
import { fundingMilestoneBillingPlannerHandler } from "../src/funding-milestone-billing-planner";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("funding_and_milestone_billing_planner", () => {
  it("happy path computes tranches, CapEx/OpEx invoices", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await fundingMilestoneBillingPlannerHandler(
      {
        totalBudget: 1000000,
        tranches: [
          { name: "Tranche 1", pct: 30, gateCriteria: ["gate review passed"] },
          { name: "Tranche 2", pct: 70, gateCriteria: ["milestone 1 accepted"] },
        ],
        milestones: [
          { name: "M1", date: "2027-03-31T00:00:00Z", deliverable: "Alpha" },
          { name: "M2", date: "2027-06-30T00:00:00Z", deliverable: "Beta" },
        ],
        capexOpexSplit: [60, 40],
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.trancheCount).toBe(2);
    expect(preview.data?.preview.milestoneCount).toBe(2);
    expect(preview.data?.preview.totalBudget).toBe(1000000);
    expect(preview.data?.preview.capexPct).toBe(60);
    expect(preview.data?.preview.opexPct).toBe(40);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await fundingMilestoneBillingPlannerHandler(
      {
        totalBudget: 1000000,
        tranches: [
          { name: "Tranche 1", pct: 30, gateCriteria: ["gate review passed"] },
          { name: "Tranche 2", pct: 70, gateCriteria: ["milestone 1 accepted"] },
        ],
        milestones: [
          { name: "M1", date: "2027-03-31T00:00:00Z", deliverable: "Alpha" },
          { name: "M2", date: "2027-06-30T00:00:00Z", deliverable: "Beta" },
        ],
        capexOpexSplit: [60, 40],
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.fundingPlan.length).toBe(2);
    expect(result.data?.result.fundingPlan[0].amount).toBe(300000);
    expect(result.data?.result.fundingPlan[1].amount).toBe(700000);
    expect(result.data?.result.invoiceSchedule.length).toBe(2);
    expect(result.data?.result.invoiceSchedule[0].type).toBe("CapEx");
    expect(result.data?.result.invoiceSchedule[1].type).toBe("OpEx");
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await fundingMilestoneBillingPlannerHandler(
      { totalBudget: 500000, tranches: [{ name: "T1", pct: 100, gateCriteria: [] }], milestones: [], capexOpexSplit: [50, 50] },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await fundingMilestoneBillingPlannerHandler(
      { totalBudget: 500000, tranches: [{ name: "T1", pct: 100, gateCriteria: [] }], milestones: [], capexOpexSplit: [50, 50] },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      fundingMilestoneBillingPlannerHandler(
        { totalBudget: 500000, tranches: [{ name: "T1", pct: 100, gateCriteria: [] }], milestones: [], capexOpexSplit: [50, 50] },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await fundingMilestoneBillingPlannerHandler(
      { totalBudget: -1, tranches: [], milestones: [], capexOpexSplit: [0, 0] },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
