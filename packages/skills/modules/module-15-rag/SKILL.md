# Module 15 — Knowledge Base & RAG (Ingestor, Retriever, Memory)

Tools: `knowledge_base_ingestor`, `precedent_and_clause_retriever`,
`project_memory_manager`.

Purpose: Ingest delivery knowledge docs into RAG index with citation
preservation; hybrid BM25+vector retrieval with metadata tenant isolation;
store cross-sprint project memory decisions with recency-weighted retrieval.

knowledge_base_ingestor input: documents, workspaceId, dryRun,
confirmationToken, idempotencyKey. precedent_and_clause_retriever: read-only,
returns RetrievedResult[] (docId/section/page/snippet/confidence/citation).
HITL + audit-logged on mutating tools.
