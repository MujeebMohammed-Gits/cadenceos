import { describe, it, expect } from "vitest";
import { ContextBudgetManager } from "../src/context-budget";

describe("ContextBudgetManager", () => {
  it("starts with full budget remaining", () => {
    const b = new ContextBudgetManager(1000);
    const snap = b.snapshot();
    expect(snap.tokensUsed).toBe(0);
    expect(snap.tokensBudget).toBe(1000);
    expect(snap.tokensRemaining).toBe(1000);
    expect(snap.pctUsed).toBe(0);
    expect(snap.overBudget).toBe(false);
  });

  it("tracks consumption and pct used", () => {
    const b = new ContextBudgetManager(1000);
    b.consume(250);
    const snap = b.snapshot();
    expect(snap.tokensUsed).toBe(250);
    expect(snap.pctUsed).toBe(25);
    expect(snap.nearBudget).toBe(false);
  });

  it("flags nearBudget at >=80%", () => {
    const b = new ContextBudgetManager(1000);
    b.consume(800);
    expect(b.snapshot().nearBudget).toBe(true);
  });

  it("flags overBudget when exceeding budget", () => {
    const b = new ContextBudgetManager(1000);
    b.consume(1001);
    expect(b.snapshot().overBudget).toBe(true);
    expect(b.canAfford(1)).toBe(false);
  });

  it("canAfford checks remaining capacity", () => {
    const b = new ContextBudgetManager(100);
    b.consume(60);
    expect(b.canAfford(30)).toBe(true);
    expect(b.canAfford(50)).toBe(false);
  });

  it("reset clears consumption", () => {
    const b = new ContextBudgetManager(100);
    b.consume(50);
    b.reset();
    expect(b.snapshot().tokensUsed).toBe(0);
  });
});
