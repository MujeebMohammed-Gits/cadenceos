// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — budget_and_evm_controller tests
import { describe, it, expect } from "vitest";
import { budgetEvmControllerHandler } from "../src/budget-evm-controller";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("budget_and_evm_controller", () => {
  it("happy path computes full EVM formula set", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await budgetEvmControllerHandler(
      { pv: 100000, ev: 120000, ac: 110000, bac: 500000, periodLabel: "Q3" },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.cv).toBe(10000);
    expect(preview.data?.preview.sv).toBe(20000);
    expect(preview.data?.preview.cpi).toBeCloseTo(120000 / 110000, 4);
    expect(preview.data?.preview.spi).toBe(1.2);
    expect(["ON_TRACK", "AT_RISK", "OFF_TRACK"]).toContain(preview.data?.preview.status);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await budgetEvmControllerHandler(
      { pv: 100000, ev: 120000, ac: 110000, bac: 500000, periodLabel: "Q3" },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.cv).toBe(10000);
    expect(result.data?.result.sv).toBe(20000);
    expect(result.data?.result.cpi).toBeCloseTo(1.0909, 3);
    expect(result.data?.result.spi).toBe(1.2);
    expect(result.data?.result.eac).toBeCloseTo(500000 / (120000 / 110000), 0);
    expect(result.data?.result.etc).toBeCloseTo(result.data!.result.eac! - 110000, 0);
    expect(result.data?.result.vac).toBeCloseTo(500000 - result.data!.result.eac!, 0);
    expect(result.data?.result.tcpi).toBeCloseTo((500000 - 120000) / (500000 - 110000), 3);
    expect(result.data?.result.status).toBe("ON_TRACK");
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("zero AC guards CPI to null", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await budgetEvmControllerHandler(
      { pv: 100000, ev: 120000, ac: 0, bac: 500000, periodLabel: "Q3" },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await budgetEvmControllerHandler(
      { pv: 100000, ev: 120000, ac: 0, bac: 500000, periodLabel: "Q3" },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.result.cpi).toBeNull();
    expect(result.data?.result.eac).toBeNull();
    expect(result.data?.result.status).toBe("OFF_TRACK");
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await budgetEvmControllerHandler(
      { pv: 100, ev: 90, ac: 95, bac: 1000, periodLabel: "Q1" },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await budgetEvmControllerHandler(
      { pv: 100, ev: 90, ac: 95, bac: 1000, periodLabel: "Q1" },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      budgetEvmControllerHandler(
        { pv: 100, ev: 90, ac: 95, bac: 1000, periodLabel: "Q1" },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await budgetEvmControllerHandler(
      { pv: "not-a-number" as never, ev: 0, ac: 0, bac: 0, periodLabel: "Q1" },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
