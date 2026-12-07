// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// (Phase 7 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-agile-delivery — HITL token enforcement for mutating tools
//
// Mirrors packages/skills-roadmaps-vsm/src/hitl.ts: dry_run issues single-use
// confirmation token + idempotency key; confirmed writes require both and
// reject replay by throwing.
import { type HitlGuard } from "@cadence-os/mcp-core";

export interface HitlWriteResult {
  dryRun: true;
  confirmationToken: string;
  idempotencyKey: string;
}

export interface HitlConfirmResult<T> {
  dryRun: false;
  confirmationToken: string;
  idempotencyKey: string;
  result: T;
}

export class HitlEnforcer {
  private readonly pendingConfirmationTokens = new Set<string>();
  private readonly consumedIdempotencyKeys = new Set<string>();

  enforce(
    guard: HitlGuard = { dryRun: true },
  ): HitlWriteResult | { dryRun: false; confirmationToken: string; idempotencyKey: string } {
    const { dryRun = true, confirmationToken, idempotencyKey } = guard;
    if (dryRun) {
      const token = crypto.randomUUID();
      const key = crypto.randomUUID();
      this.pendingConfirmationTokens.add(token);
      this.consumedIdempotencyKeys.add(key);
      return { dryRun: true, confirmationToken: token, idempotencyKey: key };
    }
    if (!confirmationToken || !this.pendingConfirmationTokens.has(confirmationToken)) {
      throw new Error("fresh confirmation token required");
    }
    if (!idempotencyKey || !this.consumedIdempotencyKeys.has(idempotencyKey)) {
      throw new Error("fresh idempotency key required");
    }
    this.pendingConfirmationTokens.delete(confirmationToken);
    this.consumedIdempotencyKeys.delete(idempotencyKey);
    return { dryRun: false, confirmationToken, idempotencyKey };
  }
}

export interface SkillsAgileDeliveryDeps {
  auditLogger: AuditLoggerPort;
  actorId: string;
}

export interface AuditLoggerPort {
  log(params: {
    actor: string;
    tool: string;
    input: unknown;
    output?: unknown;
    idempotencyKey?: string;
    dryRun: boolean;
    workspaceId: string;
  }): void;
}
