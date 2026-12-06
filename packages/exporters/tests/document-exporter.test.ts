// @cadence-os/mcp-exporters — document_exporter tool tests (HITL dry_run + audit)
import { describe, it, expect } from "vitest";
import { documentExporterHandler } from "../src/document-exporter";
import { AuditLogger } from "@cadence-os/mcp-server";
import { HitlEnforcer } from "../src/hitl";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

describe("document_exporter handler", () => {
  it("dry_run returns token + key and writes NO file", async () => {
    const auditLogger = new AuditLogger();
    const result = await documentExporterHandler(
      {
        format: "docx",
        fileName: "sow.docx",
        workspaceId,
        content: { title: "SOW", sections: [{ heading: "Scope", body: "Build it" }] },
      },
      { dryRun: true },
      makeDeps(auditLogger),
    );

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.data?.dryRun).toBe(true);
    expect(typeof result.data?.confirmationToken).toBe("string");
    expect(typeof result.data?.idempotencyKey).toBe("string");
    expect(result.data?.preview.wouldExport).toBe(true);
    expect(result.data?.preview.format).toBe("docx");
    expect(result.data?.preview.fileName).toBe("sow.docx");
    // audit recorded the dry-run
    expect(auditLogger.getEntriesByTool("document_exporter").length).toBe(1);
    expect(auditLogger.getEntriesByTool("document_exporter")[0].dryRun).toBe(true);
    // verifyChain still valid
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("confirmed write creates file and verifies audit chain", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    // dry_run first to obtain a fresh token + key
    const preview = await documentExporterHandler(
      {
        format: "markdown",
        fileName: "notes.md",
        workspaceId,
        content: { title: "Notes", sections: [{ body: "hello" }] },
      },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    // confirmed write
    const result = await documentExporterHandler(
      {
        format: "markdown",
        fileName: "notes.md",
        workspaceId,
        content: { title: "Notes", sections: [{ body: "hello" }] },
        dryRun: false,
        confirmationToken: token,
        idempotencyKey: key,
      },
      deps,
    );

    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data?.filePath).toContain("notes.md");
    expect(result.data?.size).toBeGreaterThan(0);
    expect(result.data?.format).toBe("markdown");
    // audit chain verifies
    expect(auditLogger.verifyChain()).toBe(true);
    const entries = auditLogger.getEntriesByTool("document_exporter");
    expect(entries.some((e) => e.dryRun === false)).toBe(true);
  });

  it("replay of confirmation token throws", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await documentExporterHandler(
      { format: "json", fileName: "a.json", workspaceId, content: { x: 1 } },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    // first confirmed write consumes the token + key
    await documentExporterHandler(
      { format: "json", fileName: "a.json", workspaceId, content: { x: 1 }, dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    // replay the same token + key → should throw
    await expect(
      documentExporterHandler(
        { format: "json", fileName: "b.json", workspaceId, content: { x: 2 }, dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow();
  });

  it("invalid input returns ok:false validation-error", async () => {
    const result = await documentExporterHandler(
      { format: "docx", fileName: "a.docx", workspaceId, content: { title: 123 as unknown as string } },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });

  it("HitlEnforcer rejects fresh-token and idempotency-key replay", () => {
    const enforcer = new HitlEnforcer();
    const dry = enforcer.enforce({ dryRun: true });
    expect(dry.dryRun).toBe(true);

    // bad confirmation token
    expect(() => enforcer.enforce({ dryRun: false, confirmationToken: "nope", idempotencyKey: dry.idempotencyKey })).toThrow(
      "fresh confirmation token required",
    );
    // bad idempotency key
    expect(() => enforcer.enforce({ dryRun: false, confirmationToken: dry.confirmationToken, idempotencyKey: "nope" })).toThrow(
      "fresh idempotency key required",
    );
  });
});
