// @cadence-os/mcp-server — Immutable append-only audit log
import { z } from "zod";
import { createHash } from "crypto";

export const AuditEntrySchema = z.object({
  id: z.string().uuid(),
  timestamp: z.string().datetime(),
  actor: z.string(),
  tool: z.string(),
  inputHash: z.string(),
  outputHash: z.string().optional(),
  idempotencyKey: z.string().optional(),
  dryRun: z.boolean(),
  workspaceId: z.string().uuid(),
  previousHash: z.string().optional(),
});

export type AuditEntry = z.infer<typeof AuditEntrySchema>;

export class AuditLogger {
  private entries: AuditEntry[] = [];
  private previousHash: string | null = null;

  log(params: {
    actor: string;
    tool: string;
    input: unknown;
    output?: unknown;
    idempotencyKey?: string;
    dryRun: boolean;
    workspaceId: string;
  }): AuditEntry {
    const inputHash = createHash("sha256")
      .update(JSON.stringify(params.input))
      .digest("hex");
    const outputHash = params.output
      ? createHash("sha256").update(JSON.stringify(params.output)).digest("hex")
      : undefined;

    const entry: AuditEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      actor: params.actor,
      tool: params.tool,
      inputHash,
      outputHash,
      idempotencyKey: params.idempotencyKey,
      dryRun: params.dryRun,
      workspaceId: params.workspaceId,
      previousHash: this.previousHash ?? undefined,
    };

    this.previousHash = createHash("sha256")
      .update(
        `${entry.timestamp}|${entry.actor}|${entry.tool}|${entry.inputHash}|${entry.previousHash ?? ""}`
      )
      .digest("hex");

    this.entries.push(entry);
    return entry;
  }

  getEntries(): AuditEntry[] {
    return [...this.entries];
  }

  getEntriesByWorkspace(workspaceId: string): AuditEntry[] {
    return this.entries.filter((e) => e.workspaceId === workspaceId);
  }

  getEntriesByTool(tool: string): AuditEntry[] {
    return this.entries.filter((e) => e.tool === tool);
  }

  verifyChain(): boolean {
    let expectedPrevious: string | null = null;
    for (const entry of this.entries) {
      if (entry.previousHash !== (expectedPrevious ?? undefined)) {
        return false;
      }
      const hash: string = createHash("sha256")
        .update(
          `${entry.timestamp}|${entry.actor}|${entry.tool}|${entry.inputHash}|${entry.previousHash ?? ""}`
        )
        .digest("hex");
      expectedPrevious = hash;
    }
    return true;
  }

  clear(): void {
    this.entries = [];
    this.previousHash = null;
  }
}
