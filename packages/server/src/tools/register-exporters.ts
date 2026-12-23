// @cadence-os/mcp-server — register-exporters
//
// Domain-grouped tool registration for Modules 14–16 (Visual Workflow /
// Whiteboard & Diagram Engine; Document Export Engine; Agent Evaluation,
// Guardrails & Self-Audit; plus Module 15 RAG core tools).
//
// Registers:
//   knowledge_base_ingestor, precedent_and_clause_retriever,
//   project_memory_manager,
//   diagram_and_whiteboard_generator, document_exporter,
//   artifact_quality_and_compliance_evaluator, hallucination_and_citation_verifier
//
// Each tool follows the shared HITL dry_run + AuditLogger contract and is
// registered via the project's `registerTool` helper so `tsc -b` heap usage
// stays bounded across the ~100-tool server.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  KnowledgeBaseIngestorInputSchema,
  PrecedentAndClauseRetrieverInputSchema,
  ProjectMemoryManagerInputSchema,
  DiagramAndWhiteboardGeneratorInputSchema,
  DocumentExporterInputSchema,
  ArtifactQualityAndComplianceEvaluatorInputSchema,
  HallucinationAndCitationVerifierInputSchema,
} from "@cadence-os/mcp-core";
import {
  knowledgeBaseIngestorHandler,
  precedentAndClauseRetrieverHandler,
  projectMemoryManagerHandler,
  type KnowledgeBaseIngestorDeps,
  type PrecedentAndClauseRetrieverDeps,
  type ProjectMemoryManagerDeps,
} from "@cadence-os/mcp-rag";
import {
  generateDiagram,
  type DiagramAndWhiteboardGeneratorDeps,
  type DiagramAndWhiteboardGeneratorInput,
} from "@cadence-os/mcp-exporters";
import {
  documentExporterHandler,
  type DocumentExporterDeps,
} from "@cadence-os/mcp-exporters";
import {
  artifactQualityAndComplianceEvaluatorHandler,
  hallucinationAndCitationVerifierHandler,
  type SkillsEvalsDeps,
} from "@cadence-os/mcp-skills-evals";
import { HybridRetriever, JsonVectorStore, HashEmbedder, EpisodicMemoryStore } from "@cadence-os/mcp-rag";
import { AuditLogger } from "../security/audit-log.js";
import { registerTool } from "../lib/register-tool.js";

export interface ExportersDeps {
  server: McpServer;
  ragStore: JsonVectorStore;
  ragEmbedder: HashEmbedder;
  ragRetriever: HybridRetriever;
  ragMemory: EpisodicMemoryStore;
  auditLogger: AuditLogger;
  actorId: string;
  diagramDeps: DiagramAndWhiteboardGeneratorDeps;
  docExporterDeps: DocumentExporterDeps;
  evalsDeps: SkillsEvalsDeps;
}

export function registerExporterTools(deps: ExportersDeps): void {
  const {
    server,
    ragStore,
    ragEmbedder,
    ragRetriever,
    ragMemory,
    auditLogger,
    actorId,
    diagramDeps,
    docExporterDeps,
    evalsDeps,
  } = deps;

  const ragIngestorDeps: KnowledgeBaseIngestorDeps = {
    store: ragStore,
    embedder: ragEmbedder,
    auditLogger,
    actorId,
  };
  const ragRetrieverDeps: PrecedentAndClauseRetrieverDeps = {
    retriever: ragRetriever,
  };
  const ragMemoryDeps: ProjectMemoryManagerDeps = {
    memoryStore: ragMemory,
    auditLogger,
    actorId,
  };

  // Module 15: knowledge_base_ingestor
  registerTool(server,
    "knowledge_base_ingestor",
    "Ingests delivery knowledge documents into the RAG index with citation preservation (HITL dry_run).",
    KnowledgeBaseIngestorInputSchema.shape,
    async (input) => {
      const result = await knowledgeBaseIngestorHandler(input, { dryRun: true }, ragIngestorDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Knowledge Base Ingestor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 15: precedent_and_clause_retriever (read-only)
  registerTool(server,
    "precedent_and_clause_retriever",
    "Retrieves precedents and clauses via hybrid BM25+vector search with citations.",
    PrecedentAndClauseRetrieverInputSchema.shape,
    async (input) => {
      const result = await precedentAndClauseRetrieverHandler(input, {
        retriever: ragRetriever,
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Precedent and Clause Retriever",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 15: project_memory_manager
  registerTool(server,
    "project_memory_manager",
    "Stores cross-sprint project memory decisions with recency-weighted retrieval (HITL dry_run).",
    ProjectMemoryManagerInputSchema.shape,
    async (input) => {
      const result = await projectMemoryManagerHandler(input, { dryRun: true }, ragMemoryDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Project Memory Manager",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 14: diagram_and_whiteboard_generator (read-only)
  registerTool(server,
    "diagram_and_whiteboard_generator",
    "Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.",
    DiagramAndWhiteboardGeneratorInputSchema.shape,
    async (input) => {
      const result = await generateDiagram(input as DiagramAndWhiteboardGeneratorInput);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Diagram and Whiteboard Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 16: document_exporter (HITL dry_run + audit logging for local file writes)
  registerTool(server,
    "document_exporter",
    "Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.",
    DocumentExporterInputSchema.shape,
    async (input) => {
      const result = await documentExporterHandler(input, { dryRun: true }, docExporterDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Document Exporter",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 16: artifact_quality_and_compliance_evaluator
  registerTool(server,
    "artifact_quality_and_compliance_evaluator",
    "Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists (HITL dry_run).",
    ArtifactQualityAndComplianceEvaluatorInputSchema.shape,
    async (input) => {
      const result = await artifactQualityAndComplianceEvaluatorHandler(input, { dryRun: true }, evalsDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Artifact Quality and Compliance Evaluator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 16: hallucination_and_citation_verifier
  registerTool(server,
    "hallucination_and_citation_verifier",
    "Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims (HITL dry_run).",
    HallucinationAndCitationVerifierInputSchema.shape,
    async (input) => {
      const result = await hallucinationAndCitationVerifierHandler(input, { dryRun: true }, evalsDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
    {
      annotations: {
        title: "Hallucination and Citation Verifier",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
}
