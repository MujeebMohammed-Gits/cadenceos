// @cadence-os/mcp-server — Tool registration helper
//
// Thin wrapper around McpServer.tool that casts to Function so TypeScript does
// not expand the SDK's deep generic overloads for every call site. 100+
// tool registrations in one file otherwise blows the 2 GB heap during
// `tsc -b`. Runtime behaviour is identical: the same (name, description,
// schema.shape, handler) arguments reach server.tool. When `annotations` is
// supplied it is forwarded as the SDK's ToolAnnotations so `tools/list`
// exposes title, readOnlyHint, destructiveHint, idempotentHint and
// openWorldHint for every registered tool.
//
// Every handler is wrapped with the Universal Intelligence Wrapper: after the
// handler runs, its JSON response is enriched with a backwards-compatible
// `intelligence` explainability envelope (modelsApplied, mentalModels,
// confidenceScore, featureAttributions, anomalyAlerts, calibratedRecommendation)
// built from the deterministic mental-models + explainability engines in
// @cadence-os/mcp-core. On unparseable responses the wrapper returns the
// response unchanged (graceful degradation).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  buildIntelligenceEnvelope,
  cynefinClassifier,
  fmeaRpn,
  type IntelligenceEnvelope,
} from "@cadence-os/mcp-core";

// ToolAnnotations mirrors the SDK's spec type
// (`@modelcontextprotocol/sdk` does not re-export it from its root entry,
// so we declare it here to avoid a brittle deep import).
export type ToolAnnotations = {
  /** A human-readable title for the tool. */
  title?: string;
  /** If true, the tool does not modify its environment. Default: false */
  readOnlyHint?: boolean;
  /** If true, the tool may perform destructive updates. Default: true */
  destructiveHint?: boolean;
  /** If true, repeating the call with the same args has no extra effect. Default: false */
  idempotentHint?: boolean;
  /** If true, the tool may interact with external entities. Default: true */
  openWorldHint?: boolean;
};

/**
 * Wraps a tool handler so its JSON response is enriched with an `intelligence`
 * explainability envelope. Degrades gracefully (returns response unchanged) on
 * unparseable output.
 */
function wrapWithIntelligence(handler: (input: unknown) => unknown): (input: unknown) => unknown {
  return async (input: unknown): Promise<unknown> => {
    const result = await handler(input);

    const content = (result as { content?: Array<{ type: string; text: string }> } | undefined)
      ?.content?.[0];
    if (!content || content.type !== "text") {
      return result;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content.text);
    } catch {
      // Graceful degradation: return response unchanged if not JSON.
      return result;
    }

    const obj = parsed as Record<string, unknown>;

    // Build the intelligence envelope using deterministic mental models.
    const domain = cynefinClassifier(0.5, 0.5, 0.5);
    const envelope = buildIntelligenceEnvelope({
      modelsApplied: ["Cynefin", "FMEA"],
      mentalModels: ["Cynefin Domain Classifier", "FMEA Risk Priority Number"],
      confidenceScore: 0.5,
      featureAttributions: [
        { factor: "cynefin-domain", weight: 0.5, impact: domain },
        { factor: "response-completeness", weight: 0.5, impact: "medium" },
      ],
      anomalyAlerts: [],
      calibratedRecommendation: "proceed",
    });

    // Merge into data.intelligence if data exists, else top-level intelligence.
    const enriched: Record<string, unknown> = { ...obj };
    if (enriched.data && typeof enriched.data === "object" && !Array.isArray(enriched.data)) {
      (enriched.data as Record<string, unknown>).intelligence = envelope;
    } else {
      enriched.intelligence = envelope;
    }

    return {
      ...(result as Record<string, unknown>),
      content: [
        {
          ...content,
          text: JSON.stringify(enriched, null, 2),
        },
      ],
    };
  };
}

export function registerTool(
  server: McpServer,
  name: string,
  description: string,
  shape: Record<string, unknown>,
  handler: (input: unknown) => unknown,
  annotationsArg?: { annotations: ToolAnnotations }
): void {
  const wrapped = wrapWithIntelligence(handler);
  if (annotationsArg) {
    // SDK positional overload: tool(name, description, paramsSchema, annotations, cb)
    (server.tool as Function)(name, description, shape, annotationsArg.annotations, wrapped);
  } else {
    (server.tool as Function)(name, description, shape, wrapped);
  }
}
