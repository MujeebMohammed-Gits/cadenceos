// @cadence-os/mcp-adapters — Tests for HttpCustomConnectorClient + ConnectorRegistry
import { describe, it, expect, vi } from "vitest";
import {
  ConnectorRegistry,
  HttpCustomConnectorClient,
  specAuthToAdapterAuth,
  type ConnectorSpec,
} from "../src/connector-framework.js";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const WORKSPACE = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const ACTOR = "f47ac10b-58cc-4372-a567-0e02b2c3d480";

function makeClient(
  spec: ConnectorSpec,
  handler: (req: Request) => Promise<Response>,
  auditLogger = new AuditLogger(),
) {
  const registry = new ConnectorRegistry();
  registry.register(spec);
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input as string, init);
    return handler(req);
  }) as unknown as ReturnType<typeof vi.fn>;
  const client = new HttpCustomConnectorClient(spec.name, registry, {
    workspaceId: WORKSPACE,
    actorId: ACTOR,
    fetch,
    auditLogger,
  });
  return { client, fetch, auditLogger, registry };
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

const restSpec: ConnectorSpec = {
  name: "test-rest",
  type: "rest",
  baseUrl: "https://api.example.com/v1",
  auth: { type: "bearer", headerName: "Authorization", headerValue: "tok123" },
  endpoints: [
    { id: "list-issues", method: "GET", path: "/issues" },
    { id: "create-issue", method: "POST", path: "/issues" },
    { id: "update-issue", method: "PUT", path: "/issues/{id}" },
    { id: "delete-issue", method: "DELETE", path: "/issues/{id}" },
    { id: "add-comment", method: "POST", path: "/issues/{id}/comments" },
  ],
};

describe("specAuthToAdapterAuth", () => {
  it("converts none auth", () => {
    expect(specAuthToAdapterAuth(undefined)).toEqual({ type: "none" });
    expect(specAuthToAdapterAuth({ type: "none" })).toEqual({ type: "none" });
  });
  it("converts bearer auth", () => {
    expect(specAuthToAdapterAuth({ type: "bearer", headerValue: "abc" })).toEqual({
      type: "bearer",
      token: "abc",
    });
  });
  it("converts api-key auth", () => {
    expect(specAuthToAdapterAuth({ type: "api-key", headerName: "X-Key", headerValue: "abc" })).toEqual({
      type: "api-key",
      headerName: "X-Key",
      apiKey: "abc",
    });
  });
  it("converts basic auth", () => {
    expect(specAuthToAdapterAuth({ type: "basic", headerName: "user", headerValue: "pass" })).toEqual({
      type: "basic",
      username: "user",
      password: "pass",
    });
  });
});

describe("HttpCustomConnectorClient registry resolution", () => {
  it("throws on unknown spec name", () => {
    const registry = new ConnectorRegistry();
    expect(() => new HttpCustomConnectorClient("nope", registry, {
      workspaceId: WORKSPACE,
      actorId: ACTOR,
    })).toThrow(/Connector spec not found/);
  });

  it("resolves endpoint by exact id", () => {
    const { client } = makeClient(restSpec, async () => json([]));
    const endpoint = (client as any).resolveEndpoint("list-issues");
    expect(endpoint.id).toBe("list-issues");
    expect(endpoint.method).toBe("GET");
  });

  it("resolves endpoint by method fallback", () => {
    const { client } = makeClient(restSpec, async () => json([]));
    const endpoint = (client as any).resolveEndpoint("POST");
    expect(endpoint.method).toBe("POST");
  });

  it("throws when endpoint not found", () => {
    const { client } = makeClient(restSpec, async () => json([]));
    expect(() => (client as any).resolveEndpoint("nonexistent")).toThrow(/Endpoint not found/);
  });
});

describe("HttpCustomConnectorClient queryWorkItems", () => {
  it("queries list endpoint and extracts items array", async () => {
    let calls = 0;
    const { client, fetch } = makeClient(restSpec, async (req) => {
      calls++;
      expect(req.method).toBe("GET");
      expect(req.url).toContain("/issues");
      return json({ items: [{ id: 1, name: "A" }, { id: 2, name: "B" }] });
    });
    const result = await client.queryWorkItems({ tracker: "test-rest", query: "list-issues" });
    expect(result.tracker).toBe("custom");
    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(2);
    expect(calls).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("extracts first array value from object response", async () => {
    const { client } = makeClient(restSpec, async () => json({ data: [{ id: 1 }] }));
    const result = await client.queryWorkItems({ tracker: "test-rest", query: "list-issues" });
    expect(result.items).toHaveLength(1);
  });

  it("wraps scalar response in array", async () => {
    const { client } = makeClient(restSpec, async () => json({ id: 1 }));
    const result = await client.queryWorkItems({ tracker: "test-rest", query: "list-issues" });
    expect(result.items).toHaveLength(1);
  });
});

describe("HttpCustomConnectorClient syncWorkItems HITL", () => {
  it("dry_run issues tokens and performs no mutation", async () => {
    let upstream = 0;
    const { client, fetch } = makeClient(restSpec, async () => {
      upstream++;
      return json({ id: 42 });
    });
    const preview = await client.syncWorkItems({
      tracker: "test-rest",
      operation: "create",
      payload: { title: "New issue" },
    });
    expect(preview.dryRun).toBe(true);
    expect(preview.confirmationToken).toBeDefined();
    expect(preview.idempotencyKey).toBeDefined();
    expect(upstream).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("confirmed write succeeds; replay rejected", async () => {
    let mutations = 0;
    const { client, fetch } = makeClient(restSpec, async () => {
      mutations++;
      return json({ id: 42 });
    });
    const preview = await client.syncWorkItems({
      tracker: "test-rest",
      operation: "create",
      payload: { title: "New issue" },
    });
    const confirmed = await client.syncWorkItems(
      {
        tracker: "test-rest",
        operation: "create",
        payload: { title: "New issue" },
      },
      {
        confirmationToken: preview.confirmationToken,
        idempotencyKey: preview.idempotencyKey,
        dryRun: false,
      },
    );
    expect(confirmed.dryRun).toBe(false);
    expect(mutations).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    await expect(
      client.syncWorkItems(
        {
          tracker: "test-rest",
          operation: "create",
          payload: { title: "New issue" },
        },
        {
          confirmationToken: preview.confirmationToken,
          idempotencyKey: preview.idempotencyKey,
          dryRun: false,
        },
      ),
    ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
  });

  it("update uses PUT endpoint with {id} substitution", async () => {
    let capturedPath = "";
    const { client } = makeClient(restSpec, async (req) => {
      capturedPath = new URL(req.url as string).pathname;
      return json({ id: 1 });
    });
    const preview = await client.syncWorkItems({
      tracker: "test-rest",
      operation: "update",
      itemId: "abc-123",
      payload: { title: "updated" },
    });
    await client.syncWorkItems(
      { tracker: "test-rest", operation: "update", itemId: "abc-123", payload: { title: "updated" } },
      { confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey, dryRun: false },
    );
    expect(capturedPath).toBe("/v1/issues/abc-123");
  });
});

describe("HttpCustomConnectorClient postStatusComment HITL", () => {
  it("dry_run then confirmed comment post", async () => {
    let mutations = 0;
    const { client, fetch } = makeClient(restSpec, async () => {
      mutations++;
      return json({ id: "c1" });
    });
    const preview = await client.postStatusComment({
      tracker: "test-rest",
      itemId: "abc-123",
      comment: "hello",
    });
    expect(preview.dryRun).toBe(true);
    expect(mutations).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
    const confirmed = await client.postStatusComment(
      { tracker: "test-rest", itemId: "abc-123", comment: "hello" },
      { confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey, dryRun: false },
    );
    expect(confirmed.dryRun).toBe(false);
    expect(confirmed.result.posted).toBe(true);
    expect(mutations).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("audit log records dry_run and confirmed writes", async () => {
    const auditLogger = new AuditLogger();
    const { client } = makeClient(restSpec, async () => json({ id: 1 }), auditLogger);
    const preview = await client.syncWorkItems({
      tracker: "test-rest",
      operation: "create",
      payload: { title: "x" },
    });
    await client.syncWorkItems(
      { tracker: "test-rest", operation: "create", payload: { title: "x" } },
      { confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey, dryRun: false },
    );
    const entries = auditLogger.getEntries();
    expect(entries.length).toBe(2);
    expect(entries[0].dryRun).toBe(true);
    expect(entries[1].dryRun).toBe(false);
    expect(auditLogger.verifyChain()).toBe(true);
  });
});

describe("HttpCustomConnectorClient auth types", () => {
  it("supports api-key auth headers", async () => {
    let xApiKey = "";
    const spec: ConnectorSpec = {
      name: "api-key-spec",
      type: "rest",
      baseUrl: "https://api.example.com",
      auth: { type: "api-key", headerName: "X-API-Key", headerValue: "key123" },
      endpoints: [{ id: "list", method: "GET", path: "/items" }],
    };
    const { client } = makeClient(spec, async (req) => {
      xApiKey = req.headers.get("x-api-key") ?? "";
      return json([]);
    });
    await client.queryWorkItems({ tracker: "api-key-spec", query: "list" });
    expect(xApiKey).toBe("key123");
  });

  it("supports basic auth headers", async () => {
    let authHeader = "";
    const spec: ConnectorSpec = {
      name: "basic-spec",
      type: "rest",
      baseUrl: "https://api.example.com",
      auth: { type: "basic", headerName: "user", headerValue: "pass" },
      endpoints: [{ id: "list", method: "GET", path: "/items" }],
    };
    const { client } = makeClient(spec, async (req) => {
      authHeader = req.headers.get("authorization") ?? "";
      return json([]);
    });
    await client.queryWorkItems({ tracker: "basic-spec", query: "list" });
    expect(authHeader).toBe(`Basic ${Buffer.from("user:pass").toString("base64")}`);
  });
});
