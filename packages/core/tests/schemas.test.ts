import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  WbsNodeSchema,
  BudgetEvmControllerOutputSchema,
  HitlGuardSchema,
  SectorSchema,
  MethodologySchema,
} from "../src/schemas";

describe("shared Zod schemas", () => {
  it("WbsNode validates PERT effort fields", () => {
    const node = WbsNodeSchema.parse({
      id: "n1",
      name: "Design phase",
      effortOptimistic: 10,
      effortMostLikely: 20,
      effortPessimistic: 40,
      pertEffort: 21.67,
      confidenceRange: [15, 30],
    });
    expect(node.pertEffort).toBeCloseTo(21.67, 1);
  });

  it("BudgetEvmControllerOutput computes CV/SV", () => {
    const output = BudgetEvmControllerOutputSchema.parse({
      cv: 1000,
      sv: -500,
      cpi: 1.25,
      spi: 0.8,
      eac: 96000,
      etc: 76000,
      vac: 4000,
      tcpi: 1.1,
      status: "AT_RISK",
    });
    expect(output.cv).toBe(1000);
    expect(output.sv).toBe(-500);
    expect(output.status).toBe("AT_RISK");
  });

  it("HitlGuard defaults dryRun to true", () => {
    const g = HitlGuardSchema.parse({});
    expect(g.dryRun).toBe(true);
    expect(g.confirmationToken).toBeUndefined();
    expect(g.idempotencyKey).toBeUndefined();
  });

  it("HitlGuard accepts confirmation + idempotency", () => {
    const g = HitlGuardSchema.parse({
      dryRun: false,
      confirmationToken: "tok-123",
      idempotencyKey: "idem-456",
    });
    expect(g.dryRun).toBe(false);
    expect(g.confirmationToken).toBe("tok-123");
    expect(g.idempotencyKey).toBe("idem-456");
  });

  it("Sector enum accepts all four values", () => {
    expect(() => SectorSchema.parse("public_gds")).not.toThrow();
    expect(() => SectorSchema.parse("private_enterprise")).not.toThrow();
    expect(() => SectorSchema.parse("global_consulting")).not.toThrow();
    expect(() => SectorSchema.parse("custom")).not.toThrow();
    expect(() => SectorSchema.parse("bogus")).toThrow();
  });

  it("Methodology enum accepts all ten values", () => {
    const methods = ["scrum", "kanban", "xp", "crystal", "safe", "less", "prince2", "msp", "agilepm", "itil4"];
    for (const m of methods) {
      expect(() => MethodologySchema.parse(m)).not.toThrow();
    }
  });
});
