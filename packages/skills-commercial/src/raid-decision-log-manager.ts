// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 2: raid_and_decision_log_manager tool
//
// CRUD + probability × impact scoring + mitigation playbooks for Risks,
// Assumptions, Issues, Dependencies; ADR list. HITL-guarded on write.
import { z } from "zod";
import {
  type HitlGuard,
  RaidDecisionLogManagerInputSchema,
  type RaidDecisionLogManagerInput,
  RaidDecisionLogManagerOutputSchema,
  type RaidDecisionLogManagerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  entryCount: z.number().int().nonnegative(),
  riskCount: z.number().int().nonnegative(),
  assumptionCount: z.number().int().nonnegative(),
  issueCount: z.number().int().nonnegative(),
  dependencyCount: z.number().int().nonnegative(),
  adrCount: z.number().int().nonnegative(),
});

type RaidToolData =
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
      result: RaidDecisionLogManagerOutput;
    };

function mitigationFor(entry: { type: string; impact: number; probability: number }): string {
  const score = entry.impact * entry.probability;
  if (score >= 16) {
    return "Immediate mitigation plan; assign owner; review weekly; escalate to programme board.";
  }
  if (score >= 9) {
    return "Mitigation plan within 2 weeks; owner assigned; review each sprint.";
  }
  if (score >= 4) {
    return "Monitor; reassess at each stage boundary or PI planning.";
  }
  return "Accept and log; no active mitigation required.";
}

export async function raidDecisionLogManagerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: RaidToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "raid_and_decision_log_manager";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: RaidDecisionLogManagerInput;
  try {
    parsed = RaidDecisionLogManagerInputSchema.parse(input);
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
    const entries = parsed.raidEntries ?? [];
    const risks = entries.filter((e) => e.type === "risk");
    const assumptions = entries.filter((e) => e.type === "assumption");
    const issues = entries.filter((e) => e.type === "issue");
    const dependencies = entries.filter((e) => e.type === "dependency");

    const raidLog = [
      "# RAID & Decision Log",
      "",
      "## Summary",
      `- Risks: ${risks.length}`,
      `- Assumptions: ${assumptions.length}`,
      `- Issues: ${issues.length}`,
      `- Dependencies: ${dependencies.length}`,
      `- ADRs referenced: ${(parsed.adrIds ?? []).length}`,
      "",
      "## Open Risks (score = probability × impact)",
      ...risks
        .sort((a, b) => b.impact * b.probability - a.impact * a.probability)
        .map((e, i) => `- R${i + 1}. ${e.title} — score ${e.impact * e.probability} (P${e.probability} × I${e.impact}), owner: ${e.owner}, status: ${e.status}. Mitigation: ${mitigationFor(e)}`),
      "",
      "## Assumptions",
      ...assumptions.map((e) => `- ${e.title}: ${e.description} (owner: ${e.owner}, ${e.status})`),
      "",
      "## Issues",
      ...issues.map((e) => `- ${e.title}: ${e.description} (owner: ${e.owner}, ${e.status})`),
      "",
      "## Dependencies",
      ...dependencies.map((e) => `- ${e.title}: ${e.description} (owner: ${e.owner}, ${e.status})`),
      "",
      "## ADRs",
      ...(parsed.adrIds ?? []).map((id) => `- ADR ${id}`),
      "",
    ].join("\n");

    const openRisks = risks
      .filter((e) => e.status !== "closed")
      .map((e, i) => ({
        id: crypto.randomUUID(),
        risk: e.title,
        score: e.impact * e.probability,
        mitigation: mitigationFor(e),
      }));

    const output: RaidDecisionLogManagerOutput = {
      raidLog,
      decisions: [],
      openRisks,
      overdueActions: issues.filter((e) => e.status !== "closed").map((e) => e.title),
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
            entryCount: entries.length,
            riskCount: risks.length,
            assumptionCount: assumptions.length,
            issueCount: issues.length,
            dependencyCount: dependencies.length,
            adrCount: parsed.adrIds?.length ?? 0,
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
        result: RaidDecisionLogManagerOutputSchema.parse(output),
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
      error: { code: "raid-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
