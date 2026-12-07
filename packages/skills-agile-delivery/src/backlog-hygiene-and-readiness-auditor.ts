// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 6: backlog_hygiene_and_readiness_auditor
//
// Enforces Definition of Ready (DoR), flags stale items, missing estimates,
// orphan tasks, and duplicates.
import { z } from "zod";
import {
  type HitlGuard,
  BacklogHygieneReadinessAuditorInputSchema,
  type BacklogHygieneReadinessAuditorInput,
  BacklogHygieneReadinessAuditorOutputSchema,
  type BacklogHygieneReadinessAuditorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const DEFAULT_DOR = [
  "title is defined",
  "description is defined",
  "acceptance criteria are defined",
  "size estimate is provided",
  "priority is assigned",
  "owner is assigned",
];

function auditBacklog(input: BacklogHygieneReadinessAuditorInput): BacklogHygieneReadinessAuditorOutput {
  const { backlogItems, dorChecklist } = input;
  const checklist = dorChecklist.length > 0 ? dorChecklist : DEFAULT_DOR;

  const dorResults: z.infer<typeof BacklogHygieneReadinessAuditorOutputSchema>["dorResults"][number][] = [];
  const recommendations: string[] = [];
  const seenTitles = new Map<string, string[]>();

  for (const item of backlogItems) {
    const missing: string[] = [];
    if (!item.title.trim()) missing.push("title is defined");
    if (!item.description.trim()) missing.push("description is defined");
    if (!item.ac) missing.push("acceptance criteria are defined");
    if (!item.size) missing.push("size estimate is provided");
    if (!item.priority) missing.push("priority is assigned");
    if (!item.owner.trim()) missing.push("owner is assigned");

    for (const check of checklist) {
      const lower = check.toLowerCase();
      if (lower.includes("estimate") && !item.size) {
        if (!missing.includes("size estimate is provided")) missing.push("size estimate is provided");
      }
      if (lower.includes("owner") && !item.owner.trim()) {
        if (!missing.includes("owner is assigned")) missing.push("owner is assigned");
      }
    }

    const ready = missing.length === 0;
    dorResults.push({ itemId: item.id, ready, missing });

    const key = item.title.toLowerCase().trim();
    const existing = seenTitles.get(key);
    if (existing) {
      existing.push(item.id);
      recommendations.push(`Possible duplicate backlog item: "${item.title}" (ids ${existing.join(", ")})`);
    } else {
      seenTitles.set(key, [item.id]);
    }

    if (item.estimate === 0) {
      recommendations.push(`Item "${item.title}" has no estimate — flagged as stale`);
    }
  }

  const readyCount = dorResults.filter((r) => r.ready).length;
  const readinessPct =
    backlogItems.length > 0 ? Math.round((readyCount / backlogItems.length) * 100) : 100;

  if (readinessPct < 100) {
    recommendations.push(`${backlogItems.length - readyCount} item(s) are not Definition of Ready`);
  }

  return { dorResults, readinessPct, recommendations };
}

export async function backlogHygieneAndReadinessAuditorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { itemCount: number; readyCount: number; readinessPct: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: BacklogHygieneReadinessAuditorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "backlog_hygiene_and_readiness_auditor";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: BacklogHygieneReadinessAuditorInput;
  try {
    parsed = BacklogHygieneReadinessAuditorInputSchema.parse(input);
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
    const output = BacklogHygieneReadinessAuditorOutputSchema.parse(auditBacklog(parsed));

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
            itemCount: output.dorResults.length,
            readyCount: output.dorResults.filter((r) => r.ready).length,
            readinessPct: output.readinessPct,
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
        code: "backlog-hygiene-and-readiness-auditor-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
