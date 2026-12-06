import { describe, it, expect, beforeEach } from "vitest";
import { AuditLogger } from "../src/security/audit-log";

describe("AuditLogger", () => {
  let logger: AuditLogger;

  beforeEach(() => {
    logger = new AuditLogger();
  });

  it("logs an entry with hash chain", () => {
    const entry = logger.log({
      actor: "user-1",
      tool: "rfp_tender_deconstructor",
      input: { rfpText: "sample rfp" },
      output: { sections: [] },
      dryRun: true,
      workspaceId: "w1",
    });
    expect(entry.actor).toBe("user-1");
    expect(entry.tool).toBe("rfp_tender_deconstructor");
    expect(entry.dryRun).toBe(true);
    expect(entry.workspaceId).toBe("w1");
    expect(entry.inputHash).toBeDefined();
    expect(entry.previousHash).toBeUndefined();
  });

  it("chains hashes across entries", () => {
    logger.log({
      actor: "a1",
      tool: "tool-a",
      input: { x: 1 },
      dryRun: false,
      workspaceId: "w1",
    });
    const second = logger.log({
      actor: "a2",
      tool: "tool-b",
      input: { y: 2 },
      dryRun: false,
      workspaceId: "w1",
    });
    expect(second.previousHash).toBeDefined();
    expect(logger.verifyChain()).toBe(true);
  });

  it("detects tampered chain", () => {
    logger.log({
      actor: "a1",
      tool: "tool-a",
      input: { x: 1 },
      dryRun: false,
      workspaceId: "w1",
    });
    const entries = logger.getEntries();
    (entries as any)[0].previousHash = "tampered";
    expect(logger.verifyChain()).toBe(false);
  });

  it("filters entries by workspace", () => {
    logger.log({
      actor: "a1",
      tool: "tool-a",
      input: {},
      dryRun: false,
      workspaceId: "w1",
    });
    logger.log({
      actor: "a2",
      tool: "tool-b",
      input: {},
      dryRun: false,
      workspaceId: "w2",
    });
    expect(logger.getEntriesByWorkspace("w1").length).toBe(1);
    expect(logger.getEntriesByWorkspace("w2").length).toBe(1);
    expect(logger.getEntriesByWorkspace("w3").length).toBe(0);
  });

  it("filters entries by tool", () => {
    logger.log({
      actor: "a1",
      tool: "rfp_tender_deconstructor",
      input: {},
      dryRun: false,
      workspaceId: "w1",
    });
    logger.log({
      actor: "a2",
      tool: "wbs_and_effort_estimator",
      input: {},
      dryRun: false,
      workspaceId: "w1",
    });
    expect(logger.getEntriesByTool("rfp_tender_deconstructor").length).toBe(1);
  });
});
