// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 7: team_capacity_and_roster_calculator
//
// Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor,
// BAU/support tax, and onboarding ramp-up curves.
import { z } from "zod";
import {
  type HitlGuard,
  TeamCapacityRosterCalculatorInputSchema,
  type TeamCapacityRosterCalculatorInput,
  TeamCapacityRosterCalculatorOutputSchema,
  type TeamCapacityRosterCalculatorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";
const HOURS_PER_DAY = 8;

function calculateCapacity(input: TeamCapacityRosterCalculatorInput): TeamCapacityRosterCalculatorOutput {
  const { teamMembers, pto, holidays, baUTaxPct, rampUpPct, sprintLengthDays } = input;

  const ptoByMember = new Map<string, number>();
  for (const p of pto) {
    ptoByMember.set(p.memberId, (ptoByMember.get(p.memberId) ?? 0) + p.days);
  }

  const holidayDays = holidays.length;

  const roster: z.infer<typeof TeamCapacityRosterCalculatorOutputSchema>["roster"][number][] = [];
  let grossCapacityHours = 0;
  let effectiveCapacityHours = 0;

  for (const member of teamMembers) {
    const memberPto = ptoByMember.get(member.id) ?? 0;
    const availableDays = Math.max(0, sprintLengthDays - memberPto - holidayDays);
    const baseCapacityHours = availableDays * HOURS_PER_DAY;
    const capacityHours = Math.max(
      0,
      Math.round(baseCapacityHours * (member.focusFactorPct / 100) * (1 - baUTaxPct / 100) * (1 - rampUpPct / 100)),
    );
    roster.push({ memberId: member.id, availableDays, capacityHours });
    grossCapacityHours += baseCapacityHours;
    effectiveCapacityHours += capacityHours;
  }

  return { grossCapacityHours, effectiveCapacityHours, roster };
}

export async function teamCapacityAndRosterCalculatorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { memberCount: number; grossCapacityHours: number; effectiveCapacityHours: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: TeamCapacityRosterCalculatorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "team_capacity_and_roster_calculator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: TeamCapacityRosterCalculatorInput;
  try {
    parsed = TeamCapacityRosterCalculatorInputSchema.parse(input);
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
    const output = TeamCapacityRosterCalculatorOutputSchema.parse(calculateCapacity(parsed));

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
            memberCount: output.roster.length,
            grossCapacityHours: output.grossCapacityHours,
            effectiveCapacityHours: output.effectiveCapacityHours,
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
        result: output,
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
      error: {
        code: "team-capacity-and-roster-calculator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
