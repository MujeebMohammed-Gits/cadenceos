// @cadence-os/mcp-adapters — Tests for createAdaptersFromEnv factory + HITL flow
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { writeFileSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import {
  createAdaptersFromEnv,
  listActiveConnectors,
  type WorkTrackerPort,
} from "../src/factory.js";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const WORKSPACE = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const ACTOR = "f47ac10b-58cc-4372-a567-0e02b2c3d480";

const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv } as Record<string, string | undefined>;
});

afterEach(() => {
  process.env = originalEnv;
});

function cleanEnv() {
  for (const key of [
    "JIRA_BASE_URL", "JIRA_API_TOKEN", "JIRA_EMAIL", "JIRA_TOKEN",
    "AZDO_ORG_URL", "AZDO_PAT", "AZDO_PROJECT",
    "GITHUB_TOKEN", "GITHUB_OWNER", "GITHUB_BASE_URL",
    "ASANA_TOKEN", "ASANA_WORKSPACE_GID", "ASANA_BASE_URL",
    "CADENCEOS_CUSTOM_CONNECTORS", "CADENCE_WORKSPACE_ID",
  ]) {
    delete process.env[key];
  }
}

describe("createAdaptersFromEnv fallback", () => {
  it("falls back to MockSandbox when no credentials are set", () => {
    cleanEnv();
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.size).toBe(1);
    expect(adapters.has("mock")).toBe(true);
    const mock = adapters.get("mock");
    expect(mock?.type).toBe("mock");
  });

  it("reports MockSandbox as active connector", () => {
    cleanEnv();
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    const info = listActiveConnectors(adapters);
    expect(info.length).toBe(1);
    expect(info[0].name).toBe("mock");
    expect(info[0].configured).toBe(true);
  });
});

describe("createAdaptersFromEnv Jira", () => {
  it("instantiates Jira adapter with basic auth (email + apiToken)", () => {
    cleanEnv();
    process.env.JIRA_BASE_URL = "https://acme.atlassian.net/rest/api/3";
    process.env.JIRA_EMAIL = "user@acme.com";
    process.env.JIRA_API_TOKEN = "atlas-tok";
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("jira")).toBe(true);
    const jira = adapters.get("jira");
    expect(jira?.type).toBe("jira");
    expect(jira?.id).toBe("jira");
  });

  it("instantiates Jira adapter with bearer token", () => {
    cleanEnv();
    process.env.JIRA_BASE_URL = "https://acme.atlassian.net/rest/api/3";
    process.env.JIRA_TOKEN = "jira-bearer-tok";
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("jira")).toBe(true);
  });
});

describe("createAdaptersFromEnv Azure DevOps", () => {
  it("instantiates Azure DevOps adapter with PAT", () => {
    cleanEnv();
    process.env.AZDO_ORG_URL = "https://dev.azure.com/acme";
    process.env.AZDO_PAT = "ado-pat";
    process.env.AZDO_PROJECT = "Acme";
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("azure-devops")).toBe(true);
    const azdo = adapters.get("azure-devops");
    expect(azdo?.type).toBe("azure-devops");
  });
});

describe("createAdaptersFromEnv GitHub", () => {
  it("instantiates GitHub adapter with token", () => {
    cleanEnv();
    process.env.GITHUB_TOKEN = "ghp_tok";
    process.env.GITHUB_OWNER = "acme";
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("github")).toBe(true);
    const gh = adapters.get("github");
    expect(gh?.type).toBe("github");
  });
});

describe("createAdaptersFromEnv Asana", () => {
  it("instantiates Asana adapter with token", () => {
    cleanEnv();
    process.env.ASANA_TOKEN = "asa_tok";
    process.env.ASANA_WORKSPACE_GID = "123456789";
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("asana")).toBe(true);
    const asana = adapters.get("asana");
    expect(asana?.type).toBe("asana");
  });
});

describe("createAdaptersFromEnv Custom Connectors", () => {
  it("loads custom connector specs from CADENCEOS_CUSTOM_CONNECTORS paths", () => {
    cleanEnv();
    const specPath = join(tmpdir(), "cadenceos-test-custom.json");
    writeFileSync(specPath, JSON.stringify({
      name: "my-custom",
      type: "rest",
      baseUrl: "https://api.custom.example.com/v1",
      auth: { type: "api-key", headerName: "X-API-Key", headerValue: "custom-key" },
      endpoints: [
        { id: "list-items", method: "GET", path: "/items" },
        { id: "create-item", method: "POST", path: "/items" },
      ],
    }));
    process.env.CADENCEOS_CUSTOM_CONNECTORS = specPath;
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("custom:my-custom")).toBe(true);
    const custom = adapters.get("custom:my-custom");
    expect(custom?.type).toBe("custom");
    rmSync(specPath, { force: true });
  });

  it("skips invalid spec paths without crashing", () => {
    cleanEnv();
    process.env.CADENCEOS_CUSTOM_CONNECTORS = "/tmp/nonexistent-spec.json";
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.has("mock")).toBe(true);
    errorSpy.mockRestore();
  });
});

describe("createAdaptersFromEnv multiple adapters", () => {
  it("instantiates all adapters when all credentials are present", () => {
    cleanEnv();
    process.env.JIRA_BASE_URL = "https://acme.atlassian.net/rest/api/3";
    process.env.JIRA_API_TOKEN = "atlas-tok";
    process.env.JIRA_EMAIL = "user@acme.com";
    process.env.AZDO_ORG_URL = "https://dev.azure.com/acme";
    process.env.AZDO_PAT = "ado-pat";
    process.env.GITHUB_TOKEN = "ghp_tok";
    process.env.ASANA_TOKEN = "asa_tok";
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.size).toBe(4);
    expect(adapters.has("jira")).toBe(true);
    expect(adapters.has("azure-devops")).toBe(true);
    expect(adapters.has("github")).toBe(true);
    expect(adapters.has("asana")).toBe(true);
    expect(adapters.has("mock")).toBe(false);
  });
});

describe("Factory adapters implement WorkTrackerPort (HITL flow)", () => {
  it("mock tracker dry_run -> confirmed -> replay rejection", async () => {
    cleanEnv();
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    const mock = adapters.get("mock")! as WorkTrackerPort;

    const queryResult = await mock.queryWorkItems({ tracker: "mock", query: "task" });
    expect(queryResult.tracker).toBe("mock");

    const preview = await mock.syncWorkItems({
      tracker: "mock",
      operation: "create",
      payload: { name: "Task 1" },
    });
    expect(preview.dryRun).toBe(true);
    expect(preview.confirmationToken).toBeDefined();
    expect(preview.idempotencyKey).toBeDefined();

    const confirmed = await mock.syncWorkItems(
      { tracker: "mock", operation: "create", payload: { name: "Task 1" } },
      { confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey, dryRun: false },
    );
    expect(confirmed.dryRun).toBe(false);

    await expect(
      mock.syncWorkItems(
        { tracker: "mock", operation: "create", payload: { name: "Task 1" } },
        { confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey, dryRun: false },
      ),
    ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
  });

  it("mock tracker postStatusComment dry_run -> confirmed", async () => {
    cleanEnv();
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    const mock = adapters.get("mock")! as WorkTrackerPort;

    const preview = await mock.postStatusComment({
      tracker: "mock",
      itemId: "t1",
      comment: "standup summary",
    });
    expect(preview.dryRun).toBe(true);

    const confirmed = await mock.postStatusComment(
      { tracker: "mock", itemId: "t1", comment: "standup summary" },
      { confirmationToken: preview.confirmationToken, idempotencyKey: preview.idempotencyKey, dryRun: false },
    );
    expect(confirmed.dryRun).toBe(false);
    expect(confirmed.result.posted).toBe(true);
  });

  it("missing tracker name returns no adapter", () => {
    cleanEnv();
    const adapters = createAdaptersFromEnv(process.env, { workspaceId: WORKSPACE, actorId: ACTOR });
    expect(adapters.get("nonexistent")).toBeUndefined();
  });
});
