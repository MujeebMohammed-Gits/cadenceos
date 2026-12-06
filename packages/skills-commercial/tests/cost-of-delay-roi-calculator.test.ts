// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — cost_of_delay_and_roi_calculator tests
import { describe, it, expect } from "vitest";
import { costOfDelayRoiCalculatorHandler } from "../src/cost-of-delay-roi-calculator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("cost_of_delay_and_roi_calculator", () => {
  it("happy path computes WSJF, CD3, NPV, payback, ROI", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await costOfDelayRoiCalculatorHandler(
      {
        valuePerPeriod: 10000,
        delayPeriods: 3,
        investment: 50000,
        cashflows: [
          { period: 1, amount: 20000 },
          { period: 2, amount: 20000 },
          { period: 3, amount: 20000 },
        ],
        discountRate: 0.1,
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.wsjf).toBe(10000);
    expect(preview.data?.preview.cd3).toBeCloseTo(10000 / 27, 2);
    expect(preview.data?.preview.paybackPeriod).toBe(3);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await costOfDelayRoiCalculatorHandler(
      {
        valuePerPeriod: 10000,
        delayPeriods: 3,
        investment: 50000,
        cashflows: [
          { period: 1, amount: 20000 },
          { period: 2, amount: 20000 },
          { period: 3, amount: 20000 },
        ],
        discountRate: 0.1,
      },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.wsjf).toBe(10000);
    expect(result.data?.result.cd3).toBeCloseTo(10000 / Math.pow(3, 3), 4);
    const expectedNPV = -50000 + 20000 / 1.1 + 20000 / 1.1 ** 2 + 20000 / 1.1 ** 3;
    expect(result.data?.result.npv).toBeCloseTo(expectedNPV, 0);
    expect(result.data?.result.paybackPeriod).toBe(3);
    expect(result.data?.result.roiPct).toBeCloseTo(((60000 - 50000) / 50000) * 100, 0);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("zero delay avoids divide-by-zero for CD3", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await costOfDelayRoiCalculatorHandler(
      { valuePerPeriod: 5000, delayPeriods: 0, investment: 10000, cashflows: [{ period: 1, amount: 15000 }], discountRate: 0.05 },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await costOfDelayRoiCalculatorHandler(
      { valuePerPeriod: 5000, delayPeriods: 0, investment: 10000, cashflows: [{ period: 1, amount: 15000 }], discountRate: 0.05 },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.result.cd3).toBe(5000);
    expect(result.data?.result.roiPct).toBeCloseTo(50, 0);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await costOfDelayRoiCalculatorHandler(
      { valuePerPeriod: 1000, delayPeriods: 1, investment: 100, cashflows: [{ period: 1, amount: 200 }], discountRate: 0.1 },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await costOfDelayRoiCalculatorHandler(
      { valuePerPeriod: 1000, delayPeriods: 1, investment: 100, cashflows: [{ period: 1, amount: 200 }], discountRate: 0.1 },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      costOfDelayRoiCalculatorHandler(
        { valuePerPeriod: 1000, delayPeriods: 1, investment: 100, cashflows: [{ period: 1, amount: 200 }], discountRate: 0.1 },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await costOfDelayRoiCalculatorHandler(
      { valuePerPeriod: "not-a-number" as never, delayPeriods: 1, investment: 100, cashflows: [], discountRate: 0.1 },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
