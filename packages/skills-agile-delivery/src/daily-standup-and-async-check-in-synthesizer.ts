// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 8: daily_standup_and_async_check_in_synthesizer
//
// Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into
// blocker-first standup updates.
import { z } from "zod";
import {
  type HitlGuard,
  DailyStandupAndAsyncCheckInSynthesizerInputSchema,
  type DailyStandupAndAsyncCheckInSynthesizerInput,
  DailyStandupAndAsyncCheckInSynthesizerOutputSchema,
  type DailyStandupAndAsyncCheckInSynthesizerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function synthesizeStandup(input: DailyStandupAndAsyncCheckInSynthesizerInput): DailyStandupAndAsyncCheckInSynthesizerOutput {
  const { prs, ciRuns, ticketTransitions, teamMembers } = input;

  const prByAuthor = new Map<string, typeof prs>();
  for (const pr of prs) {
    const arr = prByAuthor.get(pr.author) ?? [];
    arr.push(pr);
    prByAuthor.set(pr.author, arr);
  }

  const ciFailures: z.infer<typeof DailyStandupAndAsyncCheckInSynthesizerOutputSchema>["ciFailures"][number][] = [];

  const standupUpdates: z.infer<typeof DailyStandupAndAsyncCheckInSynthesizerOutputSchema>["standupUpdates"][number][] = [];
  const blockers: z.infer<typeof DailyStandupAndAsyncCheckInSynthesizerOutputSchema>["blockers"][number][] = [];

  for (const member of teamMembers) {
    const memberPrs = prByAuthor.get(member.id) ?? [];
    const yesterday = memberPrs
      .filter((p: { status: string; number: number; title: string }) => p.status === "merged")
      .map((p: { number: number; title: string }) => `merged PR #${p.number}: ${p.title}`)
      .join("; ") || "No merged PRs";
    const today = memberPrs
      .filter((p: { status: string; number: number; title: string }) => p.status === "open")
      .map((p: { number: number; title: string }) => `working on PR #${p.number}: ${p.title}`)
      .join("; ") || "No open PRs";

    const memberBlockers: string[] = [];
    for (const pr of memberPrs) {
      if (pr.ciStatus === "failing") {
        memberBlockers.push(`PR #${pr.number} CI failing`);
        ciFailures.push({
          pipeline: "ci",
          durationMinutes: 0,
          relatedWorkItemId: pr.linkedWorkItemId,
        });
      }
      if (!pr.linkedWorkItemId) {
        memberBlockers.push(`PR #${pr.number} not linked to a work item`);
      }
    }

    standupUpdates.push({
      memberId: member.id,
      memberName: member.name,
      yesterday,
      today,
      blockers: memberBlockers,
    });

    if (memberBlockers.length > 0) {
      blockers.push({
        id: crypto.randomUUID(),
        description: memberBlockers.join("; "),
        ownerId: member.id,
        severity: "medium",
        acknowledged: false,
      });
    }
  }

  for (const run of ciRuns) {
    if (run.status === "failing") {
      ciFailures.push({ pipeline: run.pipeline, durationMinutes: run.durationMinutes });
    }
  }

  const prStatus = prs.map((p: { number: number; title: string; author: string; status: string; ciStatus: string; linkedWorkItemId?: string | undefined }) => ({
    prNumber: p.number,
    title: p.title,
    author: p.author,
    status: p.status,
    ciStatus: p.ciStatus,
    linkedWorkItemId: p.linkedWorkItemId,
  }));

  return { standupUpdates, blockers, ciFailures, prStatus };
}

export async function dailyStandupAndAsyncCheckInSynthesizerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { memberCount: number; blockerCount: number; ciFailureCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: DailyStandupAndAsyncCheckInSynthesizerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "daily_standup_and_async_check_in_synthesizer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: DailyStandupAndAsyncCheckInSynthesizerInput;
  try {
    parsed = DailyStandupAndAsyncCheckInSynthesizerInputSchema.parse(input);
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
    const output = DailyStandupAndAsyncCheckInSynthesizerOutputSchema.parse(synthesizeStandup(parsed));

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
            memberCount: output.standupUpdates.length,
            blockerCount: output.blockers.length,
            ciFailureCount: output.ciFailures.length,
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
        code: "daily-standup-and-async-check-in-synthesizer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
