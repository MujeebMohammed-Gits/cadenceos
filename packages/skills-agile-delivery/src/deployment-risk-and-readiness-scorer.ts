// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 9: deployment_risk_and_readiness_scorer
//
// Scores release risk by diff size, critical module churn, test coverage
// delta, and rollback readiness.
import { z } from "zod";
import {
  type HitlGuard,
  DeploymentRiskAndReadinessScorerInputSchema,
  type DeploymentRiskAndReadinessScorerInput,
  DeploymentRiskAndReadinessScorerOutputSchema,
  type DeploymentRiskAndReadinessScorerOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function scoreRisk(input: DeploymentRiskAndReadinessScorerInput): DeploymentRiskAndReadinessScorerOutput {
  const {
    diffSizeLines,
    criticalModuleCount,
    testCoverageDeltaPct,
    rollbackPlanExists,
    featureFlagsCount,
  } = input;

  let riskScore = 0;
  const riskFactors: string[] = [];

  if (diffSizeLines > 1000) {
    riskScore += 25;
    riskFactors.push(`Large diff: ${diffSizeLines} lines changed`);
  } else if (diffSizeLines > 500) {
    riskScore += 10;
    riskFactors.push(`Moderate diff: ${diffSizeLines} lines changed`);
  }

  if (criticalModuleCount > 3) {
    riskScore += 25;
    riskFactors.push(`High critical module churn: ${criticalModuleCount} modules`);
  } else if (criticalModuleCount > 0) {
    riskScore += 10;
    riskFactors.push(`Critical module churn: ${criticalModuleCount} modules`);
  }

  if (testCoverageDeltaPct < -5) {
    riskScore += 20;
    riskFactors.push(`Test coverage decreased by ${Math.abs(testCoverageDeltaPct)}%`);
  } else if (testCoverageDeltaPct < 0) {
    riskScore += 5;
    riskFactors.push(`Test coverage decreased slightly`);
  }

  if (!rollbackPlanExists) {
    riskScore += 20;
    riskFactors.push("No rollback plan");
  }

  if (featureFlagsCount > 10) {
    riskScore += 10;
    riskFactors.push(`Many feature flags: ${featureFlagsCount}`);
  }

  riskScore = Math.min(100, riskScore);

  let riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  if (riskScore >= 70) riskLevel = "CRITICAL";
  else if (riskScore >= 40) riskLevel = "HIGH";
  else if (riskScore >= 15) riskLevel = "MEDIUM";
  else riskLevel = "LOW";

  const readinessChecklist: z.infer<typeof DeploymentRiskAndReadinessScorerOutputSchema>["readinessChecklist"][number][] = [
    { item: "Rollback plan exists", passed: rollbackPlanExists },
    { item: "Test coverage not degraded", passed: testCoverageDeltaPct >= -5 },
    { item: "Diff size within limits", passed: diffSizeLines <= 1000 },
    { item: "Critical modules controlled", passed: criticalModuleCount <= 3 },
    { item: "Feature flags manageable", passed: featureFlagsCount <= 10 },
  ];

  return { riskScore, riskLevel, riskFactors, readinessChecklist };
}

export async function deploymentRiskAndReadinessScorerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { riskScore: number; riskLevel: string; riskFactorCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: DeploymentRiskAndReadinessScorerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "deployment_risk_and_readiness_scorer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: DeploymentRiskAndReadinessScorerInput;
  try {
    parsed = DeploymentRiskAndReadinessScorerInputSchema.parse(input);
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
    const output = DeploymentRiskAndReadinessScorerOutputSchema.parse(scoreRisk(parsed));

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
            riskScore: output.riskScore,
            riskLevel: output.riskLevel,
            riskFactorCount: output.riskFactors.length,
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
        code: "deployment-risk-and-readiness-scorer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
