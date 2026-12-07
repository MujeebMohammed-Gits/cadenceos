// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 8: aging_wip_and_blocker_detector
//
// Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers.
import { z } from "zod";
import {
  type HitlGuard,
  AgingWipAndBlockerDetectorInputSchema,
  type AgingWipAndBlockerDetectorInput,
  AgingWipAndBlockerDetectorOutputSchema,
  type AgingWipAndBlockerDetectorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function hoursSince(iso: string): number {
  return Math.max(0, (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60));
}

function detectAging(input: AgingWipAndBlockerDetectorInput): AgingWipAndBlockerDetectorOutput {
  const { workItems, cycleTimeSlaHours, blockers } = input;

  const agingItems: z.infer<typeof AgingWipAndBlockerDetectorOutputSchema>["agingItems"][number][] = [];
  for (const item of workItems) {
    const ageHours = hoursSince(item.enteredStatusAt);
    if (ageHours > cycleTimeSlaHours) {
      agingItems.push({
        itemId: item.id,
        title: item.title,
        cycleTimeHours: item.cycleTimeHours,
        slaHours: cycleTimeSlaHours,
        overByHours: Math.round((ageHours - cycleTimeSlaHours) * 100) / 100,
        assigneeId: item.assigneeId,
      });
    }
  }

  const unacknowledgedBlockers: z.infer<typeof AgingWipAndBlockerDetectorOutputSchema>["unacknowledgedBlockers"][number][] = [];
  const escalations: string[] = [];

  for (const blocker of blockers) {
    if (!blocker.acknowledged) {
      const ageHours = blocker.acknowledgedAt
        ? hoursSince(blocker.acknowledgedAt)
        : hoursSince(new Date().toISOString());
      unacknowledgedBlockers.push({
        blockerId: blocker.id,
        workItemId: blocker.workItemId,
        description: blocker.description,
        ageHours: Math.round(ageHours * 100) / 100,
      });
      if (ageHours > 24) {
        escalations.push(`Blocker ${blocker.id} unacknowledged for ${Math.round(ageHours)}h — escalate`);
      }
    }
  }

  if (agingItems.length > 0) {
    escalations.push(`${agingItems.length} item(s) exceed cycle-time SLA of ${cycleTimeSlaHours}h`);
  }

  return { agingItems, unacknowledgedBlockers, escalations };
}

export async function agingWipAndBlockerDetectorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { agingItemCount: number; unacknowledgedBlockerCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: AgingWipAndBlockerDetectorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "aging_wip_and_blocker_detector";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: AgingWipAndBlockerDetectorInput;
  try {
    parsed = AgingWipAndBlockerDetectorInputSchema.parse(input);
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
    const output = AgingWipAndBlockerDetectorOutputSchema.parse(detectAging(parsed));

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
            agingItemCount: output.agingItems.length,
            unacknowledgedBlockerCount: output.unacknowledgedBlockers.length,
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
        code: "aging-wip-and-blocker-detector-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
