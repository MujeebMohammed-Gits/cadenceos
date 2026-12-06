// @cadence-os/mcp-harness — Context-window & token budget manager
import { z } from "zod";

export const BudgetSnapshotSchema = z.object({
  tokensUsed: z.number().int().nonnegative(),
  tokensBudget: z.number().int().positive(),
  tokensRemaining: z.number().int().nonnegative(),
  pctUsed: z.number().min(0).max(100),
  nearBudget: z.boolean(),
  overBudget: z.boolean(),
});

export type BudgetSnapshot = z.infer<typeof BudgetSnapshotSchema>;

export class ContextBudgetManager {
  private tokenBudget: number;
  private tokensUsed: number;

  constructor(tokenBudget = 128000) {
    this.tokenBudget = tokenBudget;
    this.tokensUsed = 0;
  }

  consume(tokens: number): void {
    this.tokensUsed += Math.max(0, tokens);
  }

  reset(): void {
    this.tokensUsed = 0;
  }

  setBudget(tokens: number): void {
    this.tokenBudget = tokens;
  }

  snapshot(): BudgetSnapshot {
    const pctUsed = Math.round((this.tokensUsed / this.tokenBudget) * 100);
    return {
      tokensUsed: this.tokensUsed,
      tokensBudget: this.tokenBudget,
      tokensRemaining: Math.max(0, this.tokenBudget - this.tokensUsed),
      pctUsed,
      nearBudget: pctUsed >= 80 && pctUsed < 100,
      overBudget: this.tokensUsed > this.tokenBudget,
    };
  }

  canAfford(tokens: number): boolean {
    return this.tokensUsed + tokens <= this.tokenBudget;
  }
}
