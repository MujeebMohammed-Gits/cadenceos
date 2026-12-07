// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 9: dod_and_gate_compliance_verifier
//
// Verifies Definition of Done: automated tests, peer review approvals,
// SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation.
import { z } from "zod";
import {
  type HitlGuard,
  DodAndGateComplianceVerifierInputSchema,
  type DodAndGateComplianceVerifierInput,
  DodAndGateComplianceVerifierOutputSchema,
  type DodAndGateComplianceVerifierOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function verifyDod(input: DodAndGateComplianceVerifierInput): DodAndGateComplianceVerifierOutput {
  const {
    workItem,
    automatedTestsPassed,
    testCoveragePct,
    peerReviewApproved,
    sastScanPassed,
    dastScanPassed,
    complianceEvidence,
    documentationComplete,
  } = input;

  const gateResults: z.infer<typeof DodAndGateComplianceVerifierOutputSchema>["gateResults"][number][] = [
    { gate: "Automated tests passed", passed: automatedTestsPassed, evidence: "CI test suite" },
    { gate: "Test coverage >= 80%", passed: testCoveragePct >= 80, evidence: `${testCoveragePct}% coverage` },
    { gate: "Peer review approved", passed: peerReviewApproved, evidence: "PR approvals" },
    { gate: "SAST scan passed", passed: sastScanPassed, evidence: "Static analysis report" },
    { gate: "DAST scan passed", passed: dastScanPassed, evidence: "Dynamic analysis report" },
    { gate: "Documentation complete", passed: documentationComplete, evidence: "README/API docs" },
  ];

  const missingEvidence: string[] = [];
  for (const ev of complianceEvidence) {
    if (!ev.valid) {
      missingEvidence.push(`${ev.framework}: ${ev.evidenceId}`);
    }
  }

  const allGatesPassed =
    automatedTestsPassed &&
    testCoveragePct >= 80 &&
    peerReviewApproved &&
    sastScanPassed &&
    dastScanPassed &&
    documentationComplete &&
    missingEvidence.length === 0;

  const complianceScore = Math.round(
    (gateResults.filter((g) => g.passed).length / gateResults.length) * 100,
  );

  return {
    dodPassed: allGatesPassed,
    gateResults,
    missingEvidence,
    complianceScore,
  };
}

export async function dodAndGateComplianceVerifierHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { dodPassed: boolean; complianceScore: number; gateCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: DodAndGateComplianceVerifierOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "dod_and_gate_compliance_verifier";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: DodAndGateComplianceVerifierInput;
  try {
    parsed = DodAndGateComplianceVerifierInputSchema.parse(input);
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
    const output = DodAndGateComplianceVerifierOutputSchema.parse(verifyDod(parsed));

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
            dodPassed: output.dodPassed,
            complianceScore: output.complianceScore,
            gateCount: output.gateResults.length,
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
        code: "dod-and-gate-compliance-verifier-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
