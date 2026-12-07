// @cadence-os/mcp-server — Streamable HTTP transport (enterprise mode)
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHTTP.js";
import { z } from "zod";
import {
  TraceMetaSchema,
  ArtifactQualityAndComplianceEvaluatorInputSchema,
  HallucinationAndCitationVerifierInputSchema,
} from "@cadence-os/mcp-core";
import {
  artifactQualityAndComplianceEvaluatorHandler,
  hallucinationAndCitationVerifierHandler,
  type SkillsEvalsDeps,
} from "@cadence-os/mcp-skills-evals";
import { AuditLogger } from "../security/audit-log.js";
import { registerTool } from "../lib/register-tool.js";

export function createStreamableHttpServer() {
  const server = new McpServer({
    name: "@cadence-os/mcp-server",
    version: "0.1.0",
  });

  registerTool(server,
    "cadenceos_capabilities",
    "Returns CadenceOS server capabilities, transport mode, and supported modules.",
    {},
    async () => {
      const meta: z.infer<typeof TraceMetaSchema> = {
        tool: "cadenceos_capabilities",
        version: "0.1.0",
        traceId: crypto.randomUUID(),
        dryRun: true,
        tokensUsed: 0,
      };
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                data: {
                  transport: "streamable-http",
                  server: "@cadence-os/mcp-server",
                  version: "0.1.0",
                  modules: [
                    "artifact_quality_and_compliance_evaluator",
                    "hallucination_and_citation_verifier",
                  ],
                  features: ["delivery-profile", "hitl-guard", "audit-log", "tenant-isolation"],
                },
                meta,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // Shared Module 16 deps (CLI mode: zero-dependency local audit logger).
  const auditLogger = new AuditLogger();
  const CLI_ACTOR = "cli-local";

  const evalsDeps: SkillsEvalsDeps = {
    auditLogger,
    actorId: CLI_ACTOR,
  };

  // Module 16: artifact_quality_and_compliance_evaluator (HITL dry_run + audit logging)
  registerTool(server,
    "artifact_quality_and_compliance_evaluator",
    "Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists (HITL dry_run).",
    ArtifactQualityAndComplianceEvaluatorInputSchema.shape,
    async (input) => {
      const result = await artifactQualityAndComplianceEvaluatorHandler(input, { dryRun: true }, evalsDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // Module 16: hallucination_and_citation_verifier (HITL dry_run + audit logging)
  registerTool(server,
    "hallucination_and_citation_verifier",
    "Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims (HITL dry_run).",
    HallucinationAndCitationVerifierInputSchema.shape,
    async (input) => {
      const result = await hallucinationAndCitationVerifierHandler(input, { dryRun: true }, evalsDeps);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  return { server };
}
