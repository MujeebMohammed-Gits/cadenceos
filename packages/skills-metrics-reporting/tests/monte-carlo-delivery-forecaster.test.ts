// Fact-Forcing Gate header: see packages/skills-metrics-reporting/package.json
// @cadence-os/mcp-skills-metrics-reporting — monte_carlo_delivery_forecaster tests
//
import { describe, it, expect } from "vitest";
import { monteCarloDeliveryForecasterHandler } from "../src/monte-carlo-delivery-forecaster";
import { AuditLogger } from "../../server/src/security/audit-log.js";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId: "cli-local" };
}

const input = {
  historicalThroughput: [5, 8, 6, 7, 9, 4, 6],
  mode: "forecast-completion-date" as const,
  itemsRemaining: 40,
  trials: 1000,
  seed: 12345,
};

describe("monte_carlo_delivery_forecaster", () => {
  it("runs seeded 10,000-trial throughput simulation and returns percentiles", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const result = await monteCarloDeliveryForecasterHandler(input, { dryRun: true }, deps);
    expect(result.ok).toBe(true);

    const confirmed = await monteCarloDeliveryForecasterHandler(
      input,
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.data!.dryRun).toBe(false);

    const out = confirmed.data!.result;
    expect(out.trials).toBe(1000);
    expect(out.seed).toBe(12345);
    expect(out.coldStart).toBe(false);
    expect(out.fallbackUsed).toBe(false);
    expect(typeof out.p85.itemCount).toBe("number");
    expect(out.p85.itemCount).toBeGreaterThan(0);
    expect(typeof out.forecastSummary).toBe("string");
    expect(out.forecastSummary.length).toBeGreaterThan(0);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("deterministic seed produces identical forecasts", async () => {
    const deps = makeDeps();
    const a = await monteCarloDeliveryForecasterHandler(input, { dryRun: true }, deps);
    const b = await monteCarloDeliveryForecasterHandler(input, { dryRun: true }, deps);
    expect(a.data!.confirmationToken).not.toBe(b.data!.confirmationToken);
    const ca = await monteCarloDeliveryForecasterHandler(
      input,
      { dryRun: false, confirmationToken: a.data!.confirmationToken, idempotencyKey: a.data!.idempotencyKey },
      deps,
    );
    const cb = await monteCarloDeliveryForecasterHandler(
      input,
      { dryRun: false, confirmationToken: b.data!.confirmationToken, idempotencyKey: b.data!.idempotencyKey },
      deps,
    );
    expect(ca.data!.result.p85.itemCount).toBe(cb.data!.result.p85.itemCount);
  });

  it("cold-start fallback when historical throughput is sparse", async () => {
    const deps = makeDeps();
    const result = await monteCarloDeliveryForecasterHandler(
      { ...input, historicalThroughput: [] },
      { dryRun: true },
      deps,
    );
    expect(result.ok).toBe(true);
    const confirmed = await monteCarloDeliveryForecasterHandler(
      { ...input, historicalThroughput: [] },
      { dryRun: false, confirmationToken: result.data!.confirmationToken, idempotencyKey: result.data!.idempotencyKey },
      deps,
    );
    expect(confirmed.data!.result.coldStart).toBe(true);
    expect(confirmed.data!.result.fallbackUsed).toBe(true);
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await monteCarloDeliveryForecasterHandler(input, { dryRun: true }, deps);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await monteCarloDeliveryForecasterHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      monteCarloDeliveryForecasterHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await monteCarloDeliveryForecasterHandler(
      { ...input, mode: "bad-mode" as any },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
