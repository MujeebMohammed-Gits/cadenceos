// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 3: ratecard_and_resource_cost_modeler tool
//
// Blended rate, role cost model, monthly burn (+ overhead), quote with gross
// margin %. Deterministic arithmetic.
import { z } from "zod";
import {
  type HitlGuard,
  RatecardResourceCostModelerInputSchema,
  type RatecardResourceCostModelerInput,
  RatecardResourceCostModelerOutputSchema,
  type RatecardResourceCostModelerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  roleCount: z.number().int().nonnegative(),
  blendedRate: z.number().nonnegative(),
  monthlyBurn: z.number().nonnegative(),
  grossMarginPct: z.number(),
});

type RatecardToolData =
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
      result: RatecardResourceCostModelerOutput;
    };

function workDaysPerMonth(): number {
  return 21.75;
}

export async function ratecardResourceCostModelerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: RatecardToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "ratecard_and_resource_cost_modeler";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: RatecardResourceCostModelerInput;
  try {
    parsed = RatecardResourceCostModelerInputSchema.parse(input);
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
    const daysPerMonth = workDaysPerMonth();
    const costModel = parsed.roles.map((role) => {
      const daysPerMonthEffective = (role.allocationPct / 100) * daysPerMonth;
      const monthlyCost = role.rate * daysPerMonthEffective;
      return { role: role.role, monthlyCost };
    });

    const totalMonthlyCost = costModel.reduce((sum, c) => sum + c.monthlyCost, 0);
    const weightedRateSum = parsed.roles.reduce(
      (sum, r) => sum + r.rate * r.allocationPct,
      0,
    );
    const totalAllocation = parsed.roles.reduce((sum, r) => sum + r.allocationPct, 0);
    const blendedRate = totalAllocation > 0 ? weightedRateSum / totalAllocation : 0;

    const overheadMultiplier = 1 + parsed.overheadPct / 100;
    const monthlyBurn = totalMonthlyCost * overheadMultiplier;

    const marginFraction = parsed.marginTargetPct / 100;
    const revenue =
      marginFraction >= 1 ? monthlyBurn * 2 : monthlyBurn / (1 - marginFraction);
    const cost = monthlyBurn;
    const grossMarginPct = revenue > 0 ? ((revenue - cost) / revenue) * 100 : 0;

    const output: RatecardResourceCostModelerOutput = {
      blendedRate,
      costModel,
      monthlyBurn,
      quote: { revenue, cost, grossMarginPct },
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
            roleCount: parsed.roles.length,
            blendedRate,
            monthlyBurn,
            grossMarginPct,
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
        result: RatecardResourceCostModelerOutputSchema.parse(output),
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
      error: { code: "ratecard-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
