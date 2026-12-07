// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 2: governance_and_compliance_auditor tool
//
// Deterministic rule packs for GDS 14-point Service Standard, PRINCE2 stage
// boundaries, MSP tranches/benefits, ISO 27001/9001, SOC 2 Type II, WCAG 2.2 AA.
// Keyword matching on artifact content → PASS/FAIL/PARTIAL per control.
import { z } from "zod";
import {
  type HitlGuard,
  ComplianceFrameworkSchema,
  GovernanceComplianceAuditorInputSchema,
  type GovernanceComplianceAuditorInput,
  GovernanceComplianceAuditorOutputSchema,
  type GovernanceComplianceAuditorOutput,
  AuditResultSchema,
  type AuditResult,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  controlCount: z.number().int().nonnegative(),
  passCount: z.number().int().nonnegative(),
  failCount: z.number().int().nonnegative(),
  partialCount: z.number().int().nonnegative(),
  overallScore: z.number().min(0).max(100),
});

type AuditorToolData =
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
      result: GovernanceComplianceAuditorOutput;
    };

function controlsFor(framework: string): Array<{ id: string; control: string; keywords: string[] }> {
  switch (framework) {
    case "gds_14_point":
      return [
        { id: "GDS1", control: "Understand user needs", keywords: ["user need", "research", "user"] },
        { id: "GDS2", control: "Do ongoing user research", keywords: ["ongoing research", "usability testing", "feedback"] },
        { id: "GDS3", control: "Agile and iterative delivery", keywords: ["agile", "iteration", "sprint"] },
        { id: "GDS4", control: "Build for inclusion", keywords: ["accessibility", "inclusive", "WCAG"] },
        { id: "GDS5", control: "Understand tools and systems", keywords: ["tool", "system", "integration"] },
        { id: "GDS6", control: "Make new things open", keywords: ["open", "code", "repository", "github"] },
        { id: "GDS7", control: "Use and contribute to open standards", keywords: ["standard", "open standard"] },
        { id: "GDS8", control: "Test the service", keywords: ["test", "testing", "quality assurance"] },
        { id: "GDS9", control: "Consistent experience", keywords: ["consistent", "design system", "GOV.UK"] },
        { id: "GDS10", control: "Encourage everyone to use the service", keywords: ["adoption", "usage", "take-up"] },
        { id: "GDS11", control: "Control the whole end-to-end service", keywords: ["end-to-end", "service", "journey"] },
        { id: "GDS12", control: "Assure the whole service", keywords: ["assurance", "review", "audit"] },
        { id: "GDS13", control: "Plan for retirement", keywords: ["retire", "sunset", "decommission"] },
        { id: "GDS14", control: "Make sure the service works on all devices", keywords: ["mobile", "device", "responsive"] },
      ];
    case "prince2":
      return [
        { id: "PR2_SB1", control: "Stage boundary authority", keywords: ["stage boundary", "authority", "gate"] },
        { id: "PR2_SB2", control: "Stage plan and tolerances", keywords: ["stage plan", "tolerance", "plan"] },
        { id: "PR2_SB3", control: "Highlight reporting", keywords: ["highlight report", "reporting", "status"] },
        { id: "PR2_SB4", control: "Risk register updated", keywords: ["risk register", "risk", "issue"] },
        { id: "PR2_SB5", control: "Benefits review plan", keywords: ["benefit", "benefits", "realisation"] },
      ];
    case "msp":
      return [
        { id: "MSP_T1", control: "Tranche entry criteria", keywords: ["tranche", "entry criteria", "gate"] },
        { id: "MSP_T2", control: "Benefits realisation plan", keywords: ["benefits realisation", "benefit", "KPI"] },
        { id: "MSP_T3", control: "Programme plan alignment", keywords: ["programme plan", "alignment", "blueprint"] },
        { id: "MSP_T4", control: "Risk and issue management", keywords: ["risk", "issue", "mitigation"] },
        { id: "MSP_T5", control: "Stakeholder engagement", keywords: ["stakeholder", "engagement", "communication"] },
      ];
    case "iso_27001":
      return [
        { id: "ISO_A5", control: "Information security policies", keywords: ["policy", "information security", "ISMS"] },
        { id: "ISO_A6", control: "Organization of information security", keywords: ["organization", "roles", "responsibilities"] },
        { id: "ISO_A8", control: "Asset management", keywords: ["asset", "inventory", "classification"] },
        { id: "ISO_A9", control: "Access control", keywords: ["access control", "authentication", "authorization"] },
        { id: "ISO_A12", control: "Operations security", keywords: ["operations", "backup", "monitoring", "logging"] },
        { id: "ISO_A16", control: "Incident management", keywords: ["incident", "incident management", "response"] },
      ];
    case "iso_9001":
      return [
        { id: "ISO_Q4", control: "Context of the organization", keywords: ["context", "stakeholder", "scope"] },
        { id: "ISO_Q5", control: "Leadership and commitment", keywords: ["leadership", "quality policy", "commitment"] },
        { id: "ISO_Q8", control: "Operation", keywords: ["operation", "process", "control"] },
        { id: "ISO_Q9", control: "Performance evaluation", keywords: ["evaluation", "audit", "measurement"] },
        { id: "ISO_Q10", control: "Improvement", keywords: ["improvement", "corrective", "nonconformity"] },
      ];
    case "soc2_type_ii":
      return [
        { id: "SOC_CC1", control: "Control environment", keywords: ["control environment", "governance", "code of conduct"] },
        { id: "SOC_CC6", control: "Logical and physical access", keywords: ["logical access", "physical access", "access control"] },
        { id: "SOC_CC7", control: "System operations", keywords: ["system operations", "monitoring", "change management"] },
        { id: "SOC_CC8", control: "Change management", keywords: ["change management", "change control", "deployment"] },
        { id: "SOC_A1", control: "Availability", keywords: ["availability", "uptime", "capacity"] },
        { id: "SOC_C1", control: "Confidentiality", keywords: ["confidentiality", "data classification"] },
      ];
    case "wcag_2_2_aa":
      return [
        { id: "WCAG_1.1", control: "Non-text content (alt text)", keywords: ["alt text", "alternative text", "non-text"] },
        { id: "WCAG_1.4", control: "Contrast and text resize", keywords: ["contrast", "resize", "text spacing"] },
        { id: "WCAG_2.1", control: "Keyboard accessible", keywords: ["keyboard", "focus", "shortcut"] },
        { id: "WCAG_2.4", control: "Navigable and readable", keywords: ["navigable", "heading", "label", "language"] },
        { id: "WCAG_4.1", control: "Compatible and parseable", keywords: ["parseable", "ARIA", "role", "compatible"] },
      ];
    default:
      return [];
  }
}

function assessControl(control: { id: string; control: string; keywords: string[] }, content: string): AuditResult {
  const lower = content.toLowerCase();
  const hits = control.keywords.filter((kw) => lower.includes(kw.toLowerCase()));
  let status: AuditResult["status"];
  let gap: string | undefined;
  let remediation: string | undefined;
  if (hits.length >= control.keywords.length) {
    status = "PASS";
  } else if (hits.length > 0) {
    status = "PARTIAL";
    gap = `Missing evidence for: ${control.keywords.filter((kw) => !lower.includes(kw.toLowerCase())).join(", ")}`;
    remediation = `Add documented evidence covering ${control.control} across the service lifecycle.`;
  } else {
    status = "FAIL";
    gap = `No evidence found for ${control.control}.`;
    remediation = `Introduce documented controls and artefacts for ${control.control}.`;
  }
  return {
    controlId: control.id,
    control: control.control,
    status,
    evidence: hits.length > 0 ? `Evidence found: ${hits.join(", ")}` : "No relevant artefact content detected.",
    gap,
    remediation,
  };
}

export async function governanceComplianceAuditorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: AuditorToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "governance_and_compliance_auditor";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: GovernanceComplianceAuditorInput;
  try {
    parsed = GovernanceComplianceAuditorInputSchema.parse(input);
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
    const controls = controlsFor(parsed.framework);
    const content = parsed.artifacts.map((a) => a.content).join(" ").toLowerCase();
    const urls = parsed.artifacts.map((a) => a.url ?? "").filter(Boolean).join(" ").toLowerCase();
    const allContent = content + " " + urls;

    const results = controls.map((c) => assessControl(c, allContent));

    const passCount = results.filter((r) => r.status === "PASS").length;
    const failCount = results.filter((r) => r.status === "FAIL").length;
    const partialCount = results.filter((r) => r.status === "PARTIAL").length;
    const overallScore =
      controls.length > 0
        ? Math.round(((passCount * 1 + partialCount * 0.5) / controls.length) * 100)
        : 100;

    const gateRecommendation =
      failCount > 0 ? "FAIL" : partialCount > 0 ? "CONDITIONAL_PASS" : "PASS";

    const output: GovernanceComplianceAuditorOutput = {
      results,
      overallScore,
      gateRecommendation,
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
            controlCount: results.length,
            passCount,
            failCount,
            partialCount,
            overallScore,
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
        result: GovernanceComplianceAuditorOutputSchema.parse(output),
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
      error: { code: "governance-audit-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
