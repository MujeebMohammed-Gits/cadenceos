// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — sow_and_contract_generator tests
import { describe, it, expect } from "vitest";
import { sowContractGeneratorHandler } from "../src/sow-contract-generator";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

const input = {
  wbs: {
    wbs: [
      { id: "n1", parentId: undefined, name: "Platform", effortOptimistic: 40, effortMostLikely: 80, effortPessimistic: 160, pertEffort: 86.67, confidenceRange: [86.67, 103.64] },
      { id: "n2", parentId: "n1", name: "API", effortOptimistic: 24, effortMostLikely: 48, effortPessimistic: 96, pertEffort: 52, confidenceRange: [52, 62.18] },
    ],
    totalEffortHours: 138.67,
    criticalPath: ["n1"],
  },
  ratecard: { Developer: 800, Designer: 600 },
  client: "Acme",
  parties: ["Acme Corp", "CadenceOS"],
  terms: "Net 30",
  governingLaw: "England and Wales",
  sector: "public_gds",
};

describe("sow_and_contract_generator", () => {
  it("happy path produces sector-tailored SOW markdown", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await sowContractGeneratorHandler(input, { dryRun: true }, deps);
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data?.preview.deliverableCount).toBe(1);
    expect(preview.data?.preview.milestoneCount).toBe(1);
    expect(preview.data?.preview.clauseCount).toBeGreaterThan(0);
    expect(preview.data?.preview.estimatedTotal).toBeGreaterThan(0);
    expect(auditLogger.verifyChain()).toBe(true);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await sowContractGeneratorHandler(
      input,
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.result.sowMarkdown).toContain("Statement of Work — Acme");
    expect(result.data?.result.sowMarkdown).toContain("GDS Service Standard");
    expect(result.data?.result.clauses.length).toBeGreaterThan(0);
    expect(result.data?.result.acceptanceCriteria.length).toBe(2);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("replay throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await sowContractGeneratorHandler(input, { dryRun: true }, deps);
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await sowContractGeneratorHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps);

    await expect(
      sowContractGeneratorHandler(input, { dryRun: false, confirmationToken: token, idempotencyKey: key }, deps),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await sowContractGeneratorHandler(
      { wbs: { wbs: [], totalEffortHours: 0, criticalPath: [] }, ratecard: {}, client: "", parties: [], terms: "", governingLaw: "", sector: "invalid-sector" as never },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
