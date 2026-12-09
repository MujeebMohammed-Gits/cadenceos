// @cadence-os/mcp-adapters — Universal Custom Connector Framework (declarative YAML/JSON REST/GraphQL/Webhook adapter)
import { z } from "zod";
import {
  AdapterAuth,
  BaseAdapter,
  type AuditLoggerPort,
  type CredentialProvider,
  type Fetch,
  type HitlGuard,
  type MutatingResult,
  type TrackerCommentInput,
  type TrackerCommentResult,
  type TrackerQueryInput,
  type TrackerQueryResult,
  type TrackerSyncInput,
  type TrackerSyncResult,
  type WorkTrackerPort,
} from "./adapter-base.js";

export const ConnectorSpecSchema = z.object({
  name: z.string(),
  type: z.enum(["rest", "graphql", "webhook"]),
  baseUrl: z.string().url().optional(),
  auth: z
    .object({
      type: z.enum(["none", "api-key", "bearer", "basic"]),
      headerName: z.string().optional(),
      headerValue: z.string().optional(),
    })
    .optional(),
  endpoints: z.array(
    z.object({
      id: z.string(),
      method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
      path: z.string(),
      requestSchema: z.record(z.string(), z.unknown()).optional(),
      responseSchema: z.record(z.string(), z.unknown()).optional(),
    })
  ),
});

export type ConnectorSpec = z.infer<typeof ConnectorSpecSchema>;

/** Convert a declarative ConnectorSpec auth block into an AdapterAuth for BaseAdapter. */
export function specAuthToAdapterAuth(auth: ConnectorSpec["auth"]): AdapterAuth {
  if (!auth) return { type: "none" };
  switch (auth.type) {
    case "none":
      return { type: "none" };
    case "bearer":
      return { type: "bearer", token: auth.headerValue ?? "" };
    case "api-key":
      return { type: "api-key", headerName: auth.headerName ?? "X-API-Key", apiKey: auth.headerValue ?? "" };
    case "basic":
      return { type: "basic", username: auth.headerName ?? "", password: auth.headerValue ?? "" };
  }
}

export class ConnectorRegistry {
  private specs: Map<string, ConnectorSpec> = new Map();

  register(spec: ConnectorSpec): void {
    ConnectorSpecSchema.parse(spec);
    this.specs.set(spec.name, spec);
  }

  unregister(name: string): boolean {
    return this.specs.delete(name);
  }

  get(name: string): ConnectorSpec | null {
    return this.specs.get(name) ?? null;
  }

  list(): ConnectorSpec[] {
    return Array.from(this.specs.values());
  }

  resolveEndpoint(specName: string, endpointId: string) {
    const spec = this.specs.get(specName);
    if (!spec) throw new Error(`Connector not found: ${specName}`);
    const endpoint = spec.endpoints.find((e) => e.id === endpointId);
    if (!endpoint) throw new Error(`Endpoint not found: ${endpointId}`);
    return { spec, endpoint };
  }
}

/** HTTP execution client for custom connectors. Implements WorkTrackerPort on top
 *  of a declarative ConnectorSpec (none / api-key / bearer / basic auth, endpoint
 *  templates, request body mapping, response path extraction). */
export class HttpCustomConnectorClient extends BaseAdapter implements WorkTrackerPort {
  readonly id: string;
  readonly type = "custom";
  private readonly spec: ConnectorSpec;
  private readonly registry: ConnectorRegistry;

  constructor(
    specName: string,
    registry: ConnectorRegistry,
    deps: {
      workspaceId: string;
      actorId: string;
      fetch?: Fetch;
      auditLogger?: AuditLoggerPort;
    },
  ) {
    const spec = registry.get(specName);
    if (!spec) throw new Error(`Connector spec not found: ${specName}`);
    super(
      {
        baseUrl: spec.baseUrl ?? "",
        auth: specAuthToAdapterAuth(spec.auth),
        workspaceId: deps.workspaceId,
        actorId: deps.actorId,
      },
      { fetch: deps.fetch, auditLogger: deps.auditLogger },
    );
    this.id = specName;
    this.spec = spec;
    this.registry = registry;
  }

  protected override authHeaders(): Record<string, string> {
    const a = this.spec.auth;
    if (!a) return {};
    switch (a.type) {
      case "bearer":
        return { Authorization: `Bearer ${a.headerValue ?? ""}` };
      case "api-key":
        return { [a.headerName ?? "X-API-Key"]: a.headerValue ?? "" };
      case "basic":
        return {
          Authorization: `Basic ${Buffer.from(`${a.headerName ?? ""}:${a.headerValue ?? ""}`).toString("base64")}`,
        };
      default:
        return {};
    }
  }

  /** Resolve an endpoint by exact id, or fall back to the first endpoint matching
   *  the hint (method name or id substring). */
  private resolveEndpoint(hint: string): { id: string; method: string; path: string } {
    const exact = this.spec.endpoints.find((e) => e.id === hint);
    if (exact) return exact;
    const upper = hint.toUpperCase();
    const byMethod = this.spec.endpoints.find((e) => e.method === upper);
    if (byMethod) return byMethod;
    const bySubstring = this.spec.endpoints.find((e) => e.id.includes(hint));
    if (bySubstring) return bySubstring;
    throw new Error(`Endpoint not found for hint: ${hint}`);
  }

  /** Build the request path for an endpoint, substituting {id} with itemId if present. */
  private endpointPath(endpoint: { path: string }, itemId?: string): string {
    let path = endpoint.path;
    if (itemId) path = path.replace(/\{id\}/g, itemId);
    return path;
  }

  /** Extract an array of items from a query response object. */
  private extractItems(response: unknown): unknown[] {
    if (Array.isArray(response)) return response;
    const obj = response as Record<string, unknown>;
    for (const [key, value] of Object.entries(obj)) {
      if (Array.isArray(value)) return value;
    }
    return [response];
  }

  async queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult> {
    const endpoint = this.resolveEndpoint(input.query ?? "list");
    const path = this.endpointPath(endpoint);
    const result = await this.request<unknown>(path, { method: "GET" });
    const items = this.extractItems(result);
    return {
      tracker: "custom",
      items,
      total: items.length,
    };
  }

  async syncWorkItems(
    input: TrackerSyncInput,
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<TrackerSyncResult>> {
    const write = this.guardWrite(guard);
    const methodMap: Record<string, string> = {
      create: "POST",
      update: "PUT",
      transition: "PATCH",
      delete: "DELETE",
    };
    const method = methodMap[input.operation];
    const endpointId = `${input.operation}-${input.itemId ?? "item"}`;
    let endpoint: { id: string; method: string; path: string } | undefined;
    try {
      endpoint = this.resolveEndpoint(endpointId);
    } catch {
      endpoint = this.spec.endpoints.find((e) => e.method === method);
    }
    if (!endpoint) {
      throw new Error(`No ${method} endpoint found for operation ${input.operation} on connector ${this.id}`);
    }
    const path = this.endpointPath(endpoint, input.itemId);
    const preview = {
      operation: input.operation as "create" | "update" | "delete",
      wouldAffect: { connector: this.id, endpoint: endpoint.id, path, payload: input.payload },
    };
    if (write.dryRun) {
      this.audit("custom.syncWorkItems", input, undefined, {
        dryRun: true,
        workspaceId: this.workspaceId,
      });
      return {
        dryRun: true,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        preview,
      };
    }
    const result = await this.request<unknown>(path, {
      method,
      body: JSON.stringify(input.payload),
    }, {
      idempotencyKey: write.idempotencyKey,
      confirmationToken: write.confirmationToken,
    });
    this.audit("custom.syncWorkItems", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return {
      dryRun: false,
      result: { tracker: "custom", operation: input.operation, itemId: input.itemId, result },
    };
  }

  async postStatusComment(
    input: TrackerCommentInput,
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<TrackerCommentResult>> {
    const write = this.guardWrite(guard);
    const endpoint = this.spec.endpoints.find(
      (e) => e.id.toLowerCase().includes("comment") || e.method === "POST",
    );
    if (!endpoint) {
      throw new Error(`No comment endpoint found for connector ${this.id}`);
    }
    const path = this.endpointPath(endpoint, input.itemId);
    const preview = {
      operation: "create" as const,
      wouldAffect: { connector: this.id, endpoint: endpoint.id, itemId: input.itemId, comment: input.comment },
    };
    if (write.dryRun) {
      this.audit("custom.postStatusComment", input, undefined, {
        dryRun: true,
        workspaceId: this.workspaceId,
      });
      return {
        dryRun: true,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        preview,
      };
    }
    const body = JSON.stringify({ itemId: input.itemId, comment: input.comment });
    const result = await this.request<unknown>(path, { method: "POST", body }, {
      idempotencyKey: write.idempotencyKey,
      confirmationToken: write.confirmationToken,
    });
    this.audit("custom.postStatusComment", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return {
      dryRun: false,
      result: { tracker: "custom", itemId: input.itemId, posted: true },
    };
  }
}
