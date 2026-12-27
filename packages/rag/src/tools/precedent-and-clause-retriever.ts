// @cadence-os/mcp-rag — Module 15: precedent_and_clause_retriever tool
//
// Read-only hybrid retrieval with metadata filters. Returns precedents with
// doc_id/section/page citations plus a clauses placeholder (clause store is
// a cloud-mode concern; local mode returns empty clauses).
import { z } from "zod";
import { sanitizeUntrusted } from "@cadence-os/mcp-core";
import {
  PrecedentAndClauseRetrieverInputSchema,
  type PrecedentAndClauseRetrieverInput,
  PrecedentAndClauseRetrieverOutputSchema,
  type PrecedentAndClauseRetrieverOutput,
  attentionWeighting,
  mmrDiversify,
  ebbinghausDecay,
} from "@cadence-os/mcp-core";
import type { HybridRetriever, RetrievedResult } from "../index.js";

export interface PrecedentAndClauseRetrieverDeps {
  retriever: HybridRetriever;
}

export async function precedentAndClauseRetrieverHandler(
  input: unknown,
  deps: PrecedentAndClauseRetrieverDeps,
): Promise<{
  ok: boolean;
  data?: PrecedentAndClauseRetrieverOutput;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const tool = "precedent_and_clause_retriever";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  try {
    const parsed = PrecedentAndClauseRetrieverInputSchema.parse(input);
    const { retriever } = deps;

    const results = await retriever.retrieve(parsed.query, {
      topK: parsed.topK,
      filter: {
        sector: parsed.sector,
        artifactType: parsed.artifactType,
        confidentiality: parsed.confidentiality,
      },
    });

    // Attention-weighted re-ranking of retrieved results (wires attention-retrieval into RAG).
    // Build deterministic pseudo-embeddings from snippet text for attention scoring.
    const pseudoEmbeddings = results.map((r) => {
      const hash = Array.from(r.snippet).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      return [hash % 100 / 100, (hash * 31) % 100 / 100, (hash * 7) % 100 / 100];
    });
    const queryEmbedding = [0.5, 0.5, 0.5];
    const attentionWeights = attentionWeighting(queryEmbedding, results.map((_, i) => ({ embedding: pseudoEmbeddings[i] })));

    // Ebbinghaus temporal decay applied to confidence (placeholder age = 0 days → no decay,
    // structure wired for when retrieval metadata includes last-accessed timestamps).
    const decayedResults = results.map((r, i) => ({
      ...r,
      confidence: ebbinghausDecay(r.confidence * attentionWeights[i], 0),
    }));

    // MMR diversification: select diverse subset for ranking stability.
    const mmrItems = decayedResults.map((r, i) => ({ id: `${r.docId}:${r.section}:${r.page}`, embedding: pseudoEmbeddings[i] }));
    const mmrSelected = mmrDiversify(queryEmbedding, mmrItems, 0.7, results.length);
    const mmrOrder = new Map(mmrSelected.map((id, idx) => [id, idx]));

    const precedents: PrecedentAndClauseRetrieverOutput["precedents"] = decayedResults
      .map((r): PrecedentAndClauseRetrieverOutput["precedents"][number] => ({
        docId: r.docId,
        section: r.section,
        page: r.page,
        snippet: sanitizeUntrusted(r.snippet).sanitized,
        confidence: r.confidence,
        citation: r.citation,
      }))
      .sort((a, b) => {
        const idA = `${a.docId}:${a.section}:${a.page}`;
        const idB = `${b.docId}:${b.section}:${b.page}`;
        return (mmrOrder.get(idA) ?? 999) - (mmrOrder.get(idB) ?? 999);
      });

    // Clause store is an Enterprise Cloud concern; local mode returns empty.
    const clauses: PrecedentAndClauseRetrieverOutput["clauses"] = [];

    return {
      ok: true,
      data: { precedents, clauses },
      meta,
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "retrieval-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
