// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 3: cost_of_delay_and_roi_calculator tool
//
// WSJF, CD3, NPV, IRR/payback period, ROI%. Deterministic financial formulas.
import { z } from "zod";
import {
  type HitlGuard,
  CostOfDelayRoiCalculatorInputSchema,
  type CostOfDelayRoiCalculatorInput,
  CostOfDelayRoiCalculatorOutputSchema,
  type CostOfDelayRoiCalculatorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  wsjf: z.number(),
  cd3: z.number(),
  npv: z.number(),
  paybackPeriod: z.number().nullable(),
  roiPct: z.number(),
});

type RoiToolData =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: z.infer<typeof PreviewSchema>;
    }
  | {
      dryRun: false;
      confirmationToken: string;
      idempotencyKey: string;
      result: CostOfDelayRoiCalculatorOutput;
    };

function npv(valuePerPeriod: number, delayPeriods: number, investment: number, cashflows: Array<{ period: number; amount: number }>, discountRate: number): number {
  let total = -investment;
  for (const cf of cashflows) {
    total += cf.amount / Math.pow(1 + discountRate, cf.period);
  }
  return total;
}

function paybackPeriod(investment: number, cashflows: Array<{ period: number; amount: number }>): number | null {
  if (investment <= 0) return null;
  let cumulative = 0;
  const sorted = [...cashflows].sort((a, b) => a.period - b.period);
  for (const cf of sorted) {
    cumulative += cf.amount;
    if (cumulative >= investment) return cf.period;
  }
  return null;
}

export async function costOfDelayRoiCalculatorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: RoiToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "cost_of_delay_and_roi_calculator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: CostOfDelayRoiCalculatorInput;
  try {
    parsed = CostOfDelayRoiCalculatorInputSchema.parse(input);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "validation-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }

  const write = enforcer.enforce(guard);

  try {
    const { valuePerPeriod, delayPeriods, investment, cashflows, discountRate } = parsed;

    // WSJF = cost of delay / job size; unit job size → wsjf = value per period.
    const wsjf = valuePerPeriod;

    // CD3 = cost of delay / delay^3.
    const cd3 = delayPeriods > 0 ? valuePerPeriod / Math.pow(delayPeriods, 3) : valuePerPeriod;

    const totalReturn = cashflows.reduce((sum, cf) => sum + cf.amount, 0);
    const npvValue = npv(valuePerPeriod, delayPeriods, investment, cashflows, discountRate);
    const payback = paybackPeriod(investment, cashflows);
    const roiPct = investment > 0 ? ((totalReturn - investment) / investment) * 100 : 0;

    const output: CostOfDelayRoiCalculatorOutput = {
      wsjf,
      cd3,
      npv: npvValue,
      paybackPeriod: payback,
      roiPct,
    };

    if (write.dryRun) {
      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: DEFAULT_WORKSPACE_ID,
      });
      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            wsjf,
            cd3,
            npv: npvValue,
            paybackPeriod: payback,
            roiPct,
          },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output,
      dryRun: false,
      workspaceId: DEFAULT_WORKSPACE_ID,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        result: CostOfDelayRoiCalculatorOutputSchema.parse(output),
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    if (
      (err as Error).message === "fresh confirmation token required" ||
      (err as Error).message === "fresh idempotency key required"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: { code: "roi-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
