// Tier 3 — Multi-step agent trajectory evals.
//
// Verifies tool delegation, dry_run HITL adherence, replay rejection, and
// audit-chain integrity across a chained artifact-evaluate → citation-verify
// workflow using the real Module 16 handlers.
import { describe, it, expect } from "vitest";
import { AuditLogger } from "../../packages/server/src/security/audit-log.js";

import {
  artifactQualityAndComplianceEvaluatorHandler,
} from "../../packages/skills-evals/src/artifact-quality-and-compliance-evaluator";
import {
  hallucinationAndCitationVerifierHandler,
} from "../../packages/skills-evals/src/hallucination-and-citation-verifier";

function deps() {
  return { auditLogger: new AuditLogger(), actorId: "eval-tier3" };
}

async function dryRun(handler: any, input: unknown, d: ReturnType<typeof deps>) {
  const result = await handler(input, { dryRun: true }, d);
  expect(result.ok).toBe(true);
  expect(result.data!.dryRun).toBe(true);
  expect(typeof result.data!.confirmationToken).toBe("string");
  expect(typeof result.data!.idempotencyKey).toBe("string");
  return result.data!;
}

async function confirm(handler: any, input: unknown, token: string, key: string, d: ReturnType<typeof deps>) {
  const result = await handler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, d);
  expect(result.ok).toBe(true);
  expect(result.data!.dryRun).toBe(false);
  return result.data!.result;
}

describe("Tier 3 — HITL adherence", () => {
  const artifactInput = {
    artifactId: "11111111-1111-1111-1111-111111111111",
    artifactType: "sow",
    content: "This statement of work defines the purpose, objectives, scope, acceptance criteria, risks, owners, and next steps for the delivery. It identifies stakeholders, sponsors, and end users, and includes data security, data protection, and accessibility considerations for the service. The document also covers change control, milestone gates, and quality acceptance criteria to support governance and audit.",
    sector: "public_gds",
    methodologies: ["prince2"],
    complianceFrameworks: ["gds_14_point", "wcag_2_2_aa"],
    workspaceId: "22222222-2222-2222-2222-222222222222",
  };

  it("dry_run issues single-use token + key; confirm consumes them; replay throws", async () => {
    const d = deps();
    const { confirmationToken, idempotencyKey } = await dryRun(
      artifactQualityAndComplianceEvaluatorHandler,
      artifactInput,
      d,
    );

    const result = await confirm(
      artifactQualityAndComplianceEvaluatorHandler,
      artifactInput,
      confirmationToken,
      idempotencyKey,
      d,
    );
    expect(result.passed).toBe(true);
    expect(result.overallScore).toBeGreaterThanOrEqual(70);
    expect(d.auditLogger.verifyChain()).toBe(true);

    // Replaying the same token/key must be rejected.
    await expect(
      confirm(
        artifactQualityAndComplianceEvaluatorHandler,
        artifactInput,
        confirmationToken,
        idempotencyKey,
        d,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("missing token on confirm throws fresh confirmation token required", async () => {
    const d = deps();
    await expect(
      confirm(
        artifactQualityAndComplianceEvaluatorHandler,
        artifactInput,
        "00000000-0000-0000-0000-000000000000",
        "00000000-0000-0000-0000-000000000000",
        d,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });
});

describe("Tier 3 — chained trajectory (evaluate → verify)", () => {
  it("delegates from artifact evaluation into citation verification with intact audit chain", async () => {
    const d = deps();
    const artifactInput = {
      artifactId: "33333333-3333-1111-1111-111111111111",
      artifactType: "charter",
      content: "Project charter for the platform migration. Budget £500,000, delivery by 2026-06-30, ticket PROJ-42. Stakeholder approval required.",
      sector: "private_enterprise",
      methodologies: ["scrum"],
      workspaceId: "44444444-4444-4444-4444-444444444444",
    };

    const { confirmationToken, idempotencyKey } = await dryRun(
      artifactQualityAndComplianceEvaluatorHandler,
      artifactInput,
      d,
    );
    const evalResult = await confirm(
      artifactQualityAndComplianceEvaluatorHandler,
      artifactInput,
      confirmationToken,
      idempotencyKey,
      d,
    );

    // Tool delegation: evaluation output feeds the verifier as a source output.
    const claimInput = {
      claimText: "The budget is £500,000 and delivery is due 2026-06-30 under ticket PROJ-42.",
      sourceOutputs: [{ evaluationId: evalResult.evaluationId, content: artifactInput.content }],
      entities: ["financial_figure", "date", "ticket_id"],
      workspaceId: artifactInput.workspaceId,
    };

    const { confirmationToken: vToken, idempotencyKey: vKey } = await dryRun(
      hallucinationAndCitationVerifierHandler,
      claimInput,
      d,
    );
    const verifyResult = await confirm(
      hallucinationAndCitationVerifierHandler,
      claimInput,
      vToken,
      vKey,
      d,
    );

    expect(verifyResult.overallVerdict).toBe("verified");
    expect(verifyResult.citationFidelity).toBe(1);
    expect(verifyResult.unsupportedCount).toBe(0);
    expect(d.auditLogger.verifyChain()).toBe(true);
  });
});
