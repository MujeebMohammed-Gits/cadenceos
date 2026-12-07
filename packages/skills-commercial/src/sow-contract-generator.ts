// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 1: sow_and_contract_generator tool
//
// Sector-tailored SOW / Call-Off Contract structure: deliverables, milestones,
// acceptance criteria, assumptions, out-of-scope, payment schedule, SLAs,
// change control. Output markdown consumable by @cadence-os/mcp-exporters
// (format: markdown) — docxPath omitted; the document_exporter tool produces
// the .docx/.pdf bytes.
import { z } from "zod";
import {
  type HitlGuard,
  SectorSchema,
  SowContractGeneratorInputSchema,
  type SowContractGeneratorInput,
  SowContractGeneratorOutputSchema,
  type SowContractGeneratorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  deliverableCount: z.number().int().nonnegative(),
  milestoneCount: z.number().int().nonnegative(),
  clauseCount: z.number().int().nonnegative(),
  estimatedTotal: z.number().nonnegative(),
});

const CLAUSES = [
  "Confidentiality",
  "Intellectual Property",
  "Liability and Indemnity",
  "Termination",
  "Change Control",
  "Warranties",
  "Governing Law and Disputes",
];

type SowToolData =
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
      result: SowContractGeneratorOutput;
    };

function sectorPreamble(sector: string | undefined): string {
  switch (sector) {
    case "public_gds":
      return "This Statement of Work is issued under the applicable public-sector framework and aligns with the UK Government Digital Service (GDS) Service Standard: digital by default, user-centered delivery, and transparent publishing of progress.";
    case "global_consulting":
      return "This Statement of Work is issued under the global consulting engagement terms and supports enterprise-scale delivery with stage-gate governance, benefit tracking, and executive reporting.";
    case "private_enterprise":
      return "This Statement of Work governs the commercial delivery engagement between the parties, with milestone-based payment and change control through the agreed project board.";
    default:
      return "This Statement of Work defines the scope, deliverables, and commercial terms for the delivery engagement.";
  }
}

function sowMarkdown(parsed: SowContractGeneratorInput): string {
  const sector = (parsed as { sector?: string }).sector;
  const totalEffortHours = parsed.wbs.wbs.reduce((sum, n) => sum + n.pertEffort, 0);
  const blendedRate = Object.entries(parsed.ratecard).reduce(
    (sum, [, rate]) => sum + rate,
    0,
  ) / Math.max(Object.keys(parsed.ratecard).length, 1);
  const estimatedTotal = Math.ceil(totalEffortHours / 8) * blendedRate;

  const deliverables = parsed.wbs.wbs
    .filter((n) => !n.parentId)
    .map((n) => `- ${n.name} — ${n.pertEffort.toFixed(1)} effort hours (PERT ${n.confidenceRange[0].toFixed(1)}–${n.confidenceRange[1].toFixed(1)})`);
  const milestones = parsed.wbs.wbs
    .filter((n) => n.parentId)
    .map((n) => `- ${n.name} — ${n.pertEffort.toFixed(1)} effort hours`);

  const clauses = [
    ...CLAUSES,
    sector === "public_gds" ? "GDS Service Standard Alignment" : undefined,
    sector === "global_consulting" ? "Executive Steering & Benefits Realisation" : undefined,
  ].filter(Boolean) as string[];

  return [
    `# Statement of Work — ${parsed.client}`,
    "",
    `**Parties:** ${parsed.parties.join(", ")}`,
    `**Governing law:** ${parsed.governingLaw}`,
    `**Sector profile:** ${sector ?? "neutral"}`,
    "",
    "## 1. Background",
    sectorPreamble(sector),
    "",
    "## 2. Scope of Work",
    "The Supplier shall deliver the work described in the attached Work Breakdown Structure (WBS),",
    "covering the deliverables and milestones below. Work outside this scope is treated as a change request.",
    "",
    "## 3. Deliverables",
    ...deliverables,
    "",
    "## 4. Milestones",
    ...milestones,
    "",
    "## 5. Acceptance Criteria",
    ...parsed.wbs.wbs.map((n) => `- ${n.name}: accepted upon delivery and verification against the agreed definition of done.`),
    "",
    "## 6. Assumptions",
    "- Requirements are stable and signed off by the client.",
    "- Client stakeholders are available for review within two business days.",
    "- Environments and data access are provisioned before each tranche starts.",
    "",
    "## 7. Out of Scope",
    "- Ongoing operations and support after acceptance (unless separately contracted).",
    "- Third-party licenses not listed in the ratecard.",
    "- Work arising from change requests not executed through Section 10.",
    "",
    "## 8. Payment Schedule",
    `- Estimated effort: ${totalEffortHours.toFixed(1)} hours at blended rate ${blendedRate.toFixed(2)} per day-equivalent.`,
    `- Estimated total: ${estimatedTotal.toFixed(2)}.`,
    "- Invoices issued monthly in arrears against accepted deliverables, payable within 30 days.",
    "",
    "## 9. Service Levels",
    "- Severity 1 incidents: response within 4 business hours, workaround within 24 hours.",
    "- Monthly delivery report issued within 5 business days of month end.",
    "",
    "## 10. Change Control Procedure",
    "All change requests are submitted in writing, assessed for effort/schedule/cost impact,",
    "approved by the project board, and logged in the change register before implementation.",
    "",
    "## 11. Clauses",
    ...clauses.map((c, i) => `- ${i + 1}. ${c}.`),
    "",
    `## 12. Terms`,
    parsed.terms,
    "",
    "## 13. Signatures",
    "",
    parsed.parties.map((p) => `________________________  ${p}  Date: ____________`).join("\n"),
    "",
  ].join("\n");
}

export async function sowContractGeneratorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: SowToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "sow_and_contract_generator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: SowContractGeneratorInput;
  try {
    parsed = SowContractGeneratorInputSchema.parse(input);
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
    const totalEffortHours = parsed.wbs.wbs.reduce((sum, n) => sum + n.pertEffort, 0);
    const deliverableCount = parsed.wbs.wbs.filter((n) => !n.parentId).length;
    const milestoneCount = parsed.wbs.wbs.filter((n) => n.parentId).length;

    const markdown = sowMarkdown(parsed);

    const output: SowContractGeneratorOutput = {
      sowMarkdown: markdown,
      docxPath: undefined,
      clauses: CLAUSES,
      changeControlProcedure:
        "Change requests are logged, impact-assessed (effort, schedule, cost), " +
        "approved by the project board, and baselined before implementation. " +
        "Emergency changes follow the fast-track approval path with retrospective ratification.",
      acceptanceCriteria: parsed.wbs.wbs.map((n) => `Deliverable "${n.name}" meets its definition of done and is accepted by the client.`),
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
            deliverableCount,
            milestoneCount,
            clauseCount: CLAUSES.length,
            estimatedTotal: Math.ceil(totalEffortHours / 8) *
              (Object.values(parsed.ratecard).reduce((a, b) => a + b, 0) /
                Math.max(Object.keys(parsed.ratecard).length, 1)),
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
        result: SowContractGeneratorOutputSchema.parse(output),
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
      error: { code: "sow-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
