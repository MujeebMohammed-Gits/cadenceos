// @cadence-os/mcp-rag — Module 15: project_memory_manager tool
//
// Stores cross-sprint project memory decisions with HITL dry_run guard and
// audit logging. dry_run previews; confirmed write persists via
// EpisodicMemoryStore and records a hash-chained audit entry.
import { z } from "zod";
import {
  type HitlGuard,
  ProjectMemoryManagerInputSchema,
  type ProjectMemoryManagerInput,
  ProjectMemoryManagerOutputSchema,
  type ProjectMemoryManagerOutput,
} from "@cadence-os/mcp-core";
import type { EpisodicMemoryStore } from "../index.js";
import { HitlEnforcer, type AuditLoggerPort } from "./hitl.js";

const enforcer = new HitlEnforcer();

export interface ProjectMemoryManagerDeps {
  memoryStore: EpisodicMemoryStore;
  auditLogger: AuditLoggerPort;
  actorId: string;
}

export async function projectMemoryManagerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: ProjectMemoryManagerDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { wouldStore: boolean; decision: ProjectMemoryManagerInput["decision"] };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    stored: boolean;
    retrievableQuery: string;
    crossSprintLinks: string[];
    memoryId: string;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { memoryStore, auditLogger, actorId } = deps;
  const tool = "project_memory_manager";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ProjectMemoryManagerInput;
  try {
    parsed = ProjectMemoryManagerInputSchema.parse(input);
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

  // HITL enforcement errors (replay, invalid tokens) must propagate.
  const write = enforcer.enforce(guard);

  try {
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
          preview: { wouldStore: true, decision: parsed.decision },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    const result = await memoryStore.storeDecision(parsed.decision, parsed.workspaceId);

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output: result,
      idempotencyKey: write.idempotencyKey,
      dryRun: false,
      workspaceId: parsed.workspaceId,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        stored: result.stored,
        retrievableQuery: result.retrievableQuery,
        crossSprintLinks: result.crossSprintLinks,
        memoryId: result.memoryId,
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "memory-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
