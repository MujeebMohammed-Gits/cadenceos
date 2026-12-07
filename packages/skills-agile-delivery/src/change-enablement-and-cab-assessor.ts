// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 10: change_enablement_and_cab_assessor
//
// Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness,
// blast radius, and backout plans.
import { z } from "zod";
import {
  type HitlGuard,
  ChangeEnablementAndCabAssessorInputSchema,
  type ChangeEnablementAndCabAssessorInput,
  ChangeEnablementAndCabAssessorOutputSchema,
  type ChangeEnablementAndCabAssessorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function assessChange(input: ChangeEnablementAndCabAssessorInput): ChangeEnablementAndCabAssessorOutput {
  const {
    changeType,
    affectedServices,
    blastRadius,
    backoutPlanExists,
    cabApproval,
    changeWindow,
  } = input;

  const approvedCount = cabApproval.filter((a: { approved: boolean }) => a.approved).length;
  const cabReady = approvedCount >= Math.ceil(cabApproval.length / 2) || cabApproval.length === 0;

  const backoutPlanValid = backoutPlanExists;

  let riskLevel: "LOW" | "MEDIUM" | "HIGH";
  if (changeType === "standard" && blastRadius === "localized") {
    riskLevel = "LOW";
  } else if (changeType === "emergency" || blastRadius === "global") {
    riskLevel = "HIGH";
  } else {
    riskLevel = "MEDIUM";
  }

  const changeCategory =
    changeType === "standard"
      ? "Standard change — pre-approved, low risk"
      : changeType === "emergency"
        ? "Emergency change — urgent, high impact"
        : "Normal change — requires CAB assessment";

  const blastRadiusAssessment =
    blastRadius === "localized"
      ? "Impact contained to a single service or team"
      : blastRadius === "regional"
        ? "Impact spans multiple services or teams"
        : "Impact is organization-wide or global";

  const recommendedApprovers = cabApproval
    .filter((a: { name: string; approved: boolean }) => !a.approved)
    .map((a: { name: string }) => a.name);

  return {
    changeCategory,
    cabReady,
    blastRadiusAssessment,
    backoutPlanValid: backoutPlanValid,
    recommendedApprovers,
    riskLevel,
  };
}

export async function changeEnablementAndCabAssessorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { changeCategory: string; cabReady: boolean; riskLevel: string };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ChangeEnablementAndCabAssessorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "change_enablement_and_cab_assessor";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ChangeEnablementAndCabAssessorInput;
  try {
    parsed = ChangeEnablementAndCabAssessorInputSchema.parse(input);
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
    const output = ChangeEnablementAndCabAssessorOutputSchema.parse(assessChange(parsed));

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
            changeCategory: output.changeCategory,
            cabReady: output.cabReady,
            riskLevel: output.riskLevel,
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
        code: "change-enablement-and-cab-assessor-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
