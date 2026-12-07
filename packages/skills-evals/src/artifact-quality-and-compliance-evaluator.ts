// Fact-Forcing Gate header: see packages/skills-evals/package.json
// @cadence-os/mcp-skills-evals — Module 16: artifact_quality_and_compliance_evaluator
//
// Grades generated SOWs, stories, charters, and steering reports against sector
// rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists.
import { z } from "zod";
import {
  type HitlGuard,
  ArtifactQualityAndComplianceEvaluatorInputSchema,
  type ArtifactQualityAndComplianceEvaluatorInput,
  ArtifactQualityAndComplianceEvaluatorOutputSchema,
  type ArtifactQualityAndComplianceEvaluatorOutput,
  DeliveryProfileEngine,
  type Sector,
  type Methodology,
  type ComplianceFramework,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsEvalsDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-000000000000";

function buildTerminology(
  sector?: Sector,
  methodologies?: Methodology[],
): Record<string, string> {
  const engine = new DeliveryProfileEngine({
    sector: sector ?? "private_enterprise",
    methodologies: methodologies ?? ["scrum"],
  });
  return {
    artifact: engine.resolveTerminology("artifact"),
    review: engine.resolveTerminology("review"),
    cadence: engine.resolveTerminology("cadence"),
    timebox: engine.resolveTerminology("timebox"),
    daily: engine.resolveTerminology("daily"),
    retrospective: engine.resolveTerminology("retrospective"),
    planning: engine.resolveTerminology("planning"),
  };
}

// Evidence-grade mapping keyed by overall score.
function gradeFor(score: number): EvidenceGrade {
  return score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
}

type EvidenceGrade = "A" | "B" | "C" | "D" | "F";

function computeEvaluation(
  input: ArtifactQualityAndComplianceEvaluatorInput,
): ArtifactQualityAndComplianceEvaluatorOutput {
  const { artifactType, content, sector, methodologies, complianceFrameworks } = input;

  const lower = content.toLowerCase();
  const wordCount = content.split(/\s+/).filter(Boolean).length;

  // Completeness checklist — sector-agnostic baseline checks, weighted by artifact type.
  const baseChecks = [
    { id: "purpose", checked: /purpose|objective|goal/.test(lower), detail: "States the purpose / objective of the artifact." },
    { id: "audience", checked: /audience|stakeholder|sponsor|user/.test(lower), detail: "Identifies intended audience or stakeholders." },
    { id: "scope", checked: /scope|in scope|out of scope|boundary/.test(lower), detail: "Defines scope boundaries clearly." },
    { id: "acceptance", checked: /acceptance|acceptance criteria|definition of done/.test(lower), detail: "Includes acceptance criteria or definition of done." },
    { id: "risks", checked: /risk|issue|dependency|assumption/.test(lower), detail: "Lists risks, issues, dependencies, or assumptions." },
    { id: "next-steps", checked: /next step|action|owner|due date|timeline/.test(lower), detail: "Identifies next steps with owners and dates." },
  ];

  const completenessChecklist = baseChecks.map((c, i) => ({
    id: `check-${i + 1}`,
    checked: c.checked,
    detail: c.detail,
  }));

  const checksPassed = completenessChecklist.filter((c) => c.checked).length;
  const completenessScore = Math.round((checksPassed / completenessChecklist.length) * 100);

  // Compliance results against active frameworks (deterministic keyword proxies).
  const frameworks = (complianceFrameworks ?? []).filter(
    (f): f is ComplianceFramework =>
      f === "gds_14_point" || f === "iso_27001" || f === "iso_9001" || f === "soc2_type_ii" || f === "wcag_2_2_aa",
  );

  const complianceResults: { framework: ComplianceFramework; ruleId: string; passed: boolean; detail: string }[] = [];
  for (const fw of frameworks) {
    const rules = complianceRuleChecks(fw, lower);
    for (const r of rules) {
      complianceResults.push(r);
    }
  }

  const compliancePassed = complianceResults.filter((r) => r.passed).length;
  const complianceTotal = complianceResults.length;
  const complianceScore = complianceTotal > 0 ? Math.round((compliancePassed / complianceTotal) * 100) : 100;

  // Overall score blends completeness (60%) and compliance (40%), bounded by length sanity.
  let overallScore = Math.round(completenessScore * 0.6 + complianceScore * 0.4);
  if (wordCount < 50) overallScore = Math.min(overallScore, 60); // too short to be high quality
  overallScore = Math.min(100, Math.max(0, overallScore));

  const grade = gradeFor(overallScore);
  const passed = overallScore >= 70;

  const recommendations: string[] = [];
  if (!completenessChecklist.find((c) => c.id === "check-1")?.checked)
    recommendations.push("Add a clear purpose / objective statement");
  if (!completenessChecklist.find((c) => c.id === "check-4")?.checked)
    recommendations.push("Include explicit acceptance criteria or definition of done");
  if (!completenessChecklist.find((c) => c.id === "check-5")?.checked)
    recommendations.push("Document risks, issues, dependencies, and assumptions");
  if (complianceResults.length > 0 && compliancePassed < complianceTotal)
    recommendations.push("Remediate failed compliance rule checks before submission");
  if (wordCount < 50) recommendations.push("Expand content — artifact is too short for reliable evaluation");
  if (recommendations.length === 0)
    recommendations.push("Artifact meets baseline quality and compliance checks");

  return {
    evaluationId: crypto.randomUUID(),
    artifactId: input.artifactId,
    artifactType,
    overallScore,
    grade,
    passed,
    completenessChecklist,
    complianceResults,
    recommendations,
    terminology: buildTerminology(sector, methodologies),
  };
}

function complianceRuleChecks(
  fw: ComplianceFramework,
  lower: string,
): { framework: ComplianceFramework; ruleId: string; passed: boolean; detail: string }[] {
  const probes: Record<string, [RegExp, string][]> = {
    gds_14_point: [
      [/user need|user research|accessible|accessibility|data secure|data protection|performance/, "gds-core"],
    ],
    iso_27001: [
      [/information security|access control|asset management|change management|operations security/, "iso-a"],
    ],
    iso_9001: [
      [/customer focus|leadership|improvement|process approach|evidence-based/, "iso-q"],
    ],
    soc2_type_ii: [
      [/control environment|risk assessment|monitoring|logical and physical access|system operations/, "soc2-cc"],
    ],
    wcag_2_2_aa: [
      [/non-text content|captions|keyboard accessible|navigable|readable|compatible/, "wcag"],
    ],
  };
  const list = probes[fw] ?? [];
  return list.map(([re, ruleId]) => ({
    framework: fw,
    ruleId,
    passed: re.test(lower),
    detail: `${fw}: ${ruleId} check ${re.test(lower) ? "passed" : "not evidenced"}`,
  }));
}

export async function artifactQualityAndComplianceEvaluatorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsEvalsDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { evaluationId: string; overallScore: number; grade: string; passed: boolean };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ArtifactQualityAndComplianceEvaluatorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "artifact_quality_and_compliance_evaluator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ArtifactQualityAndComplianceEvaluatorInput;
  try {
    parsed = ArtifactQualityAndComplianceEvaluatorInputSchema.parse(input);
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
    const output = ArtifactQualityAndComplianceEvaluatorOutputSchema.parse(computeEvaluation(parsed));

    if (write.dryRun) {
      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: parsed.workspaceId,
      });
      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            evaluationId: output.evaluationId,
            overallScore: output.overallScore,
            grade: output.grade,
            passed: output.passed,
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
      idempotencyKey: write.idempotencyKey,
      workspaceId: parsed.workspaceId,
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
        code: "artifact-quality-and-compliance-evaluator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
