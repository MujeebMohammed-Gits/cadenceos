// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 3: funding_and_milestone_billing_planner tool
//
// CapEx/OpEx splits, funding tranches, public sector spend controls, milestone
// invoicing schedule. Deterministic.
import { z } from "zod";
import {
  type HitlGuard,
  FundingMilestoneBillingPlannerInputSchema,
  type FundingMilestoneBillingPlannerInput,
  FundingMilestoneBillingPlannerOutputSchema,
  type FundingMilestoneBillingPlannerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  trancheCount: z.number().int().nonnegative(),
  milestoneCount: z.number().int().nonnegative(),
  totalBudget: z.number().nonnegative(),
  capexPct: z.number(),
  opexPct: z.number(),
});

type FundingToolData =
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
      result: FundingMilestoneBillingPlannerOutput;
    };

function statusFromDate(_dueDate: string, gateCriteria: string[]): "planned" | "released" | "withheld" {
  return gateCriteria.length > 0 ? "released" : "planned";
}

export async function fundingMilestoneBillingPlannerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: FundingToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "funding_and_milestone_billing_planner";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: FundingMilestoneBillingPlannerInput;
  try {
    parsed = FundingMilestoneBillingPlannerInputSchema.parse(input);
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
    const totalBudget = parsed.totalBudget;
    const fundingPlan = parsed.tranches.map((t) => ({
      tranche: t.name,
      amount: Math.round((totalBudget * t.pct) / 100 * 100) / 100,
      gateCriteria: t.gateCriteria,
      status: statusFromDate(new Date().toISOString(), t.gateCriteria) as "planned" | "released" | "withheld",
    }));

    const [capexPct, opexPct] = parsed.capexOpexSplit;
    const invoiceSchedule = parsed.milestones.map((m, i) => {
      const amount = Math.round((totalBudget * (i % 2 === 0 ? capexPct : opexPct)) / 100 * 100) / 100;
      return {
        milestone: m.name,
        amount,
        dueDate: m.date,
        type: (i % 2 === 0 ? "CapEx" : "OpEx") as "CapEx" | "OpEx",
      };
    });

    const output: FundingMilestoneBillingPlannerOutput = {
      fundingPlan,
      invoiceSchedule,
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
            trancheCount: parsed.tranches.length,
            milestoneCount: parsed.milestones.length,
            totalBudget,
            capexPct,
            opexPct,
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
        result: FundingMilestoneBillingPlannerOutputSchema.parse(output),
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
      error: { code: "funding-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
