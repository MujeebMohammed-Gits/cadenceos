// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 8: scope_creep_and_churn_guard
//
// Tracks mid-sprint scope additions, removals, and point re-estimates against
// sprint commitment baselines.
import { z } from "zod";
import {
  type HitlGuard,
  ScopeCreepAndChurnGuardInputSchema,
  type ScopeCreepAndChurnGuardInput,
  ScopeCreepAndChurnGuardOutputSchema,
  type ScopeCreepAndChurnGuardOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function guardScope(input: ScopeCreepAndChurnGuardInput): ScopeCreepAndChurnGuardOutput {
  const { initialCommitmentPoints, additions, removals, reEstimates } = input;

  const additionsPoints = additions.reduce((sum: number, a: { sizePoints: number }) => sum + a.sizePoints, 0);
  const removalsPoints = removals.reduce((sum: number, r: { sizePoints: number }) => sum + r.sizePoints, 0);
  const reEstimateDelta = reEstimates.reduce((sum: number, r: { oldPoints: number; newPoints: number }) => sum + (r.newPoints - r.oldPoints), 0);
  const netPointChange = additionsPoints - removalsPoints + reEstimateDelta;

  const scopeCreepPct =
    initialCommitmentPoints > 0 ? Math.round((additionsPoints / initialCommitmentPoints) * 100) : 0;
  const churnPct =
    initialCommitmentPoints > 0
      ? Math.round(((additionsPoints + removalsPoints) / initialCommitmentPoints) * 100)
      : 0;

  const withinBaseline = scopeCreepPct <= 10 && netPointChange <= 0;

  return {
    scopeCreepPct,
    churnPct,
    netPointChange,
    withinBaseline,
    additionsPoints,
    removalsPoints,
    reEstimateDelta,
  };
}

export async function scopeCreepAndChurnGuardHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { scopeCreepPct: number; churnPct: number; withinBaseline: boolean };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ScopeCreepAndChurnGuardOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "scope_creep_and_churn_guard";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ScopeCreepAndChurnGuardInput;
  try {
    parsed = ScopeCreepAndChurnGuardInputSchema.parse(input);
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
    const output = ScopeCreepAndChurnGuardOutputSchema.parse(guardScope(parsed));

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
            scopeCreepPct: output.scopeCreepPct,
            churnPct: output.churnPct,
            withinBaseline: output.withinBaseline,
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
        code: "scope-creep-and-churn-guard-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
