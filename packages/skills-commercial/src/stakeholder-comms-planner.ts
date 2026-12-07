// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 2: stakeholder_and_comms_planner tool
//
// Power/Interest matrix + communication cadence plan; RACI overlap flags.
import { z } from "zod";
import {
  type HitlGuard,
  StakeholderCommsPlannerInputSchema,
  type StakeholderCommsPlannerInput,
  StakeholderCommsPlannerOutputSchema,
  type StakeholderCommsPlannerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  stakeholderCount: z.number().int().nonnegative(),
  keepSatisfiedCount: z.number().int().nonnegative(),
  manageCloselyCount: z.number().int().nonnegative(),
  keepInformedCount: z.number().int().nonnegative(),
  monitorCount: z.number().int().nonnegative(),
  commsPlanCount: z.number().int().nonnegative(),
});

type CommsToolData =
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
      result: StakeholderCommsPlannerOutput;
    };

function quadrant(influence: number, interest: number): string {
  if (influence >= 4 && interest >= 4) return "Manage Closely";
  if (influence >= 4) return "Keep Satisfied";
  if (interest >= 4) return "Keep Informed";
  return "Monitor";
}

function cadenceFor(q: string): string {
  switch (q) {
    case "Manage Closely": return "Weekly 1:1 + steering committee attendance.";
    case "Keep Satisfied": return "Fortnightly briefing; monthly steering update.";
    case "Keep Informed": return "Monthly newsletter + sprint demo invite.";
    default: return "Quarterly update on request.";
  }
}

function channelFor(q: string): string {
  switch (q) {
    case "Manage Closely": return "Face-to-face / video call";
    case "Keep Satisfied": return "Email briefing + shared dashboard";
    case "Keep Informed": return "Email newsletter";
    default: return "Portal / intranet";
  }
}

export async function stakeholderCommsPlannerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: CommsToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "stakeholder_and_comms_planner";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: StakeholderCommsPlannerInput;
  try {
    parsed = StakeholderCommsPlannerInputSchema.parse(input);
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
    const now = new Date();
    const commsPlan = parsed.stakeholders.map((s, i) => {
      const q = quadrant(s.influence, s.interest);
      return {
        stakeholderId: s.id,
        channel: channelFor(q),
        frequency: cadenceFor(q),
        owner: s.role ?? "Project Manager",
        template: `${q} stakeholder update — ${parsed.projectPhases.join(" > ")}`,
        nextDue: new Date(now.getTime() + (i + 1) * 86400000).toISOString(),
      };
    });

    const counts = {
      manageClosely: commsPlan.filter(
        (p) => p.channel === "Face-to-face / video call",
      ).length,
      keepSatisfied: commsPlan.filter(
        (p) => p.channel === "Email briefing + shared dashboard",
      ).length,
      keepInformed: commsPlan.filter(
        (p) => p.channel === "Email newsletter",
      ).length,
      monitor: commsPlan.filter(
        (p) => p.channel === "Portal / intranet",
      ).length,
    };

    const raciOverlap = parsed.stakeholders
      .filter((s) => s.influence >= 4 && s.interest >= 4)
      .map((s) => `${s.name} — high influence AND high interest; single point of failure risk.`);

    const output: StakeholderCommsPlannerOutput = {
      commsPlan,
      raciOverlap,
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
            stakeholderCount: parsed.stakeholders.length,
            keepSatisfiedCount: counts.keepSatisfied,
            manageCloselyCount: counts.manageClosely,
            keepInformedCount: counts.keepInformed,
            monitorCount: counts.monitor,
            commsPlanCount: commsPlan.length,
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
        result: StakeholderCommsPlannerOutputSchema.parse(output),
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
      error: { code: "comms-plan-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
