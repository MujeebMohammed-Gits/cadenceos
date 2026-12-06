// @cadence-os/mcp-rag — Module 15 tool tests (HITL + AuditLogger)
import { describe, it, expect } from "vitest";
import { AuditLogger } from "../../server/src/security/audit-log";
import {
  knowledgeBaseIngestorHandler,
  type KnowledgeBaseIngestorDeps,
} from "../src/tools/knowledge-base-ingestor";
import {
  precedentAndClauseRetrieverHandler,
  type PrecedentAndClauseRetrieverDeps,
} from "../src/tools/precedent-and-clause-retriever";
import {
  projectMemoryManagerHandler,
  type ProjectMemoryManagerDeps,
} from "../src/tools/project-memory-manager";

const WS = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

function makeAuditLogger() {
  return new AuditLogger();
}

describe("Module 15 tools", () => {
  describe("knowledge_base_ingestor", () => {
    it("dry_run previews chunks to index without mutating", async () => {
      const store = { upsert: async () => {} } as unknown as never;
      const embedder = { embed: async () => [0.1, 0.2] } as unknown as never;
      const audit = makeAuditLogger();
      const deps: KnowledgeBaseIngestorDeps = { store, embedder, auditLogger: audit };

      const out = await knowledgeBaseIngestorHandler(
        {
          documents: [{ id: "d1", title: "T", content: "delivery governance policy", metadata: { client: "acme" } }],
          workspaceId: WS,
        },
        { dryRun: true },
        deps,
      );

      expect(out.ok).toBe(true);
      expect(out.data?.dryRun).toBe(true);
      expect(out.data?.confirmationToken).toBeDefined();
      expect(out.data?.idempotencyKey).toBeDefined();
      expect(out.data?.preview.chunksToIndex).toBeGreaterThan(0);
      // No mutation performed
      const entries = audit.getEntries();
      expect(entries.length).toBe(1);
      expect(entries[0].dryRun).toBe(true);
    });

    it("confirmed write indexes and audits; replay rejected", async () => {
      let upserted = 0;
      const store = {
        upsert: async () => { upserted++; },
      } as unknown as never;
      const embedder = {
        embed: async (t: string) => t.split(" ").map(() => 0.1),
      } as unknown as never;
      const audit = makeAuditLogger();
      const deps: KnowledgeBaseIngestorDeps = { store, embedder, auditLogger: audit };

      const preview = await knowledgeBaseIngestorHandler(
        {
          documents: [{ id: "d1", title: "T", content: "delivery governance policy", metadata: {} }],
          workspaceId: WS,
        },
        { dryRun: true },
        deps,
      );
      expect(preview.data?.dryRun).toBe(true);

      const confirmed = await knowledgeBaseIngestorHandler(
        {
          documents: [{ id: "d1", title: "T", content: "delivery governance policy", metadata: {} }],
          workspaceId: WS,
        },
        {
          dryRun: false,
          confirmationToken: preview.data!.confirmationToken,
          idempotencyKey: preview.data!.idempotencyKey,
        },
        deps,
      );
      expect(confirmed.ok).toBe(true);
      expect(confirmed.data?.dryRun).toBe(false);
      expect(upserted).toBeGreaterThan(0);

      // Audit recorded both dry_run and confirmed
      const entries = audit.getEntries();
      expect(entries.length).toBe(2);
      expect(entries[0].dryRun).toBe(true);
      expect(entries[1].dryRun).toBe(false);
      expect(audit.verifyChain()).toBe(true);

      // Replay with spent tokens rejected
      await expect(
        knowledgeBaseIngestorHandler(
          {
            documents: [{ id: "d1", title: "T", content: "delivery governance policy", metadata: {} }],
            workspaceId: WS,
          },
          {
            dryRun: false,
            confirmationToken: preview.data!.confirmationToken,
            idempotencyKey: preview.data!.idempotencyKey,
          },
          deps,
        ),
      ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
    });
  });

  describe("precedent_and_clause_retriever", () => {
    it("is read-only and returns citations", async () => {
      const retriever = {
        retrieve: async () => [
          { docId: "d1", section: "S1", page: 1, snippet: "governance", confidence: 0.9, citation: { docId: "d1", section: "S1", page: 1 } },
        ],
      } as unknown as never;
      const deps: PrecedentAndClauseRetrieverDeps = { retriever };

      const out = await precedentAndClauseRetrieverHandler(
        { query: "delivery governance", topK: 5 },
        deps,
      );

      expect(out.ok).toBe(true);
      expect(out.data?.precedents).toBeDefined();
      expect(out.data?.precedents[0].citation).toEqual({ docId: "d1", section: "S1", page: 1 });
    });

    it("returns empty on no results", async () => {
      const retriever = { retrieve: async () => [] } as unknown as never;
      const deps: PrecedentAndClauseRetrieverDeps = { retriever };

      const out = await precedentAndClauseRetrieverHandler(
        { query: "zzznope", topK: 5 },
        deps,
      );
      expect(out.data?.precedents).toEqual([]);
      expect(out.data?.clauses).toEqual([]);
    });
  });

  describe("project_memory_manager", () => {
    it("dry_run previews then confirmed stores; replay rejected", async () => {
      const memoryStore = { storeDecision: async () => ({ memoryId: "m1", stored: true, retrievableQuery: "q", crossSprintLinks: [] }) } as unknown as never;
      const audit = makeAuditLogger();
      const deps: ProjectMemoryManagerDeps = { memoryStore, auditLogger: audit };

      const preview = await projectMemoryManagerHandler(
        {
          decision: { title: "Adopt Scrum", rationale: "faster cadence", stakeholders: ["alice"], sprint: "S1", projectId: "p1" },
          workspaceId: WS,
        },
        { dryRun: true },
        deps,
      );
      expect(preview.data?.dryRun).toBe(true);
      expect(preview.data?.confirmationToken).toBeDefined();
      expect(preview.data?.idempotencyKey).toBeDefined();

      const confirmed = await projectMemoryManagerHandler(
        {
          decision: { title: "Adopt Scrum", rationale: "faster cadence", stakeholders: ["alice"], sprint: "S1", projectId: "p1" },
          workspaceId: WS,
        },
        {
          dryRun: false,
          confirmationToken: preview.data!.confirmationToken,
          idempotencyKey: preview.data!.idempotencyKey,
        },
        deps,
      );
      expect(confirmed.ok).toBe(true);
      expect(confirmed.data?.stored).toBe(true);

      const entries = audit.getEntries();
      expect(entries.length).toBe(2);
      expect(entries[0].dryRun).toBe(true);
      expect(entries[1].dryRun).toBe(false);
      expect(audit.verifyChain()).toBe(true);

      // Replay rejected
      await expect(
        projectMemoryManagerHandler(
          {
            decision: { title: "Adopt Scrum", rationale: "faster cadence", stakeholders: ["alice"], sprint: "S1", projectId: "p1" },
            workspaceId: WS,
          },
          {
            dryRun: false,
            confirmationToken: preview.data!.confirmationToken,
            idempotencyKey: preview.data!.idempotencyKey,
          },
          deps,
        ),
      ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
    });
  });
});
