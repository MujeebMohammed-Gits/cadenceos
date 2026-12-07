// @cadence-os/mcp-rag — Module 15: knowledge_base_ingestor tool
//
// Ingests delivery knowledge documents with HITL dry_run guard and audit
// logging. dry_run previews chunks to index without mutating; confirmed
// write requires single-use confirmation token + idempotency key.
import { z } from "zod";
import {
  type HitlGuard,
  KnowledgeBaseIngestorInputSchema,
  type KnowledgeBaseIngestorInput,
  KnowledgeBaseIngestorOutputSchema,
  type KnowledgeBaseIngestorOutput,
} from "@cadence-os/mcp-core";
import type { Embedder, VectorStore } from "../index.js";
import { HitlEnforcer, type AuditLoggerPort } from "./hitl.js";
import { chunkWithOverlap } from "../ingestion/chunker.js";
import { ingestKnowledgeBase } from "../ingestion/pipeline.js";

const enforcer = new HitlEnforcer();

const PreviewSchema = z.object({
  chunksToIndex: z.number().int().nonnegative(),
  docs: z.array(z.object({ id: z.string(), title: z.string() })),
});

export interface KnowledgeBaseIngestorDeps {
  store: VectorStore;
  embedder: Embedder;
  auditLogger: AuditLoggerPort;
  actorId: string;
}

type IngestorToolData =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: { chunksToIndex: number; docs: Array<{ id: string; title: string }> };
    }
  | {
      dryRun: false;
      confirmationToken: string;
      idempotencyKey: string;
      result: KnowledgeBaseIngestorOutput;
    };

export async function knowledgeBaseIngestorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: KnowledgeBaseIngestorDeps,
): Promise<{
  ok: boolean;
  data?: IngestorToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { store, embedder, auditLogger, actorId } = deps;
  const tool = "knowledge_base_ingestor";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: KnowledgeBaseIngestorInput;
  try {
    parsed = KnowledgeBaseIngestorInputSchema.parse(input);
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

  // HITL enforcement errors (replay, invalid tokens) must propagate —
  // callers use .rejects.toThrow() for them.
  const write = enforcer.enforce(guard);

  try {
    if (write.dryRun) {
      let chunksToIndex = 0;
      const docs: Array<{ id: string; title: string }> = [];
      for (const doc of parsed.documents) {
        const chunks = chunkWithOverlap(doc.content, {
          docId: doc.id,
          section: "S1",
          page: 1,
          metadata: doc.metadata,
        });
        chunksToIndex += chunks.length;
        docs.push({ id: doc.id, title: doc.title });
      }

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
          preview: { chunksToIndex, docs },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    const result = await ingestKnowledgeBase(store, embedder, {
      documents: parsed.documents,
      workspaceId: parsed.workspaceId,
      dryRun: false,
    });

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
        result,
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "ingestion-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
