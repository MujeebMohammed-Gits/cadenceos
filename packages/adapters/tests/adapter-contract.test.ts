// @cadence-os/mcp-adapters — Shared adapter contract tests
//
// Every native adapter (Jira, Azure DevOps, GitHub, Asana) is exercised against
// a mocked `fetch` so the suite runs offline in CI. The contract covers:
//   * read operations return typed records
//   * mutating operations enforce dry_run -> confirmation token + idempotency key
//   * confirmed writes with single-use tokens succeed; replay is rejected
//   * dry_run performs no upstream mutation
//   * retry backoff on 5xx then success
//   * 429 rate-limit waits then succeeds
//   * circuit breaker opens after consecutive failures
//   * audit log entries are recorded (dry_run + confirmed) when an AuditLoggerPort is injected
//   * pagination follows cursor/startAt/offset until exhausted
import { describe, it, expect, vi } from "vitest";
import {
  JiraAdapter,
  type JiraCreateIssueInput,
} from "../src/jira";
import {
  AzureDevOpsAdapter,
  type AzureDevOpsCreateWorkItemInput,
} from "../src/azure-devops";
import {
  GitHubAdapter,
  type GitHubCreateIssueInput,
  type GitHubCreatePullInput,
  type GitHubCreateDeploymentInput,
} from "../src/github";
import {
  AsanaAdapter,
  type AsanaCreateTaskInput,
} from "../src/asana";
import { AuditLogger } from "../../server/src/security/audit-log";

const WORKSPACE = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const ACTOR = "f47ac10b-58cc-4372-a567-0e02b2c3d480";

function makeAdapter<T extends { new (...a: unknown[]): unknown }>(
  Ctor: new (config: unknown, deps?: { fetch?: unknown }) => T,
  config: unknown,
  handler: (req: Request) => Promise<Response>,
  auditLogger = new AuditLogger(),
) {
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input as string, init);
    return handler(req);
  }) as unknown as ReturnType<typeof vi.fn>;
  return { adapter: new Ctor(config as never, { fetch, auditLogger }), fetch, auditLogger };
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("JiraAdapter contract", () => {

  it("getProjects returns typed records", async () => {
    const { adapter, fetch } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => json([{ id: "10000", key: "PROJ", name: "Project" }]),
    );
    const projects = await adapter.getProjects();
    expect(projects).toHaveLength(1);
    expect(projects[0].key).toBe("PROJ");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("searchIssues paginates via startAt until isLast", async () => {
    const calls: string[] = [];
    const { adapter } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async (req) => {
        calls.push(req.url);
        const startAt = Number(new URL(req.url).searchParams.get("startAt"));
        const issues = startAt === 0 ? [{ id: "1", key: "P-1", fields: {} }] : [];
        return json({ issues, startAt, maxResults: 1, total: 1, isLast: startAt > 0 });
      },
    );
    const issues = await adapter.listAllIssues({ jql: "project = P" });
    expect(issues).toHaveLength(1);
    expect(calls).toHaveLength(2);
  });

  it("createIssue dry_run issues tokens and performs no mutation", async () => {
    let upstream = 0;
    const { adapter, fetch } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => {
        upstream++;
        return json({ id: "10001", key: "P-2" });
      },
    );
    const input: JiraCreateIssueInput = { fields: { summary: "x" } };
    const preview = await adapter.createIssue(input);
    expect(preview.dryRun).toBe(true);
    expect(preview.confirmationToken).toBeDefined();
    expect(preview.idempotencyKey).toBeDefined();
    expect(upstream).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("createIssue confirmed write succeeds; replay rejected", async () => {
    const { adapter, fetch } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => json({ id: "10001", key: "P-2" }),
    );
    const input: JiraCreateIssueInput = { fields: { summary: "x" } };
    const preview = await adapter.createIssue(input);
    const confirmed = await adapter.createIssue(input, {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    expect(confirmed.dryRun).toBe(false);
    expect(confirmed.result.key).toBe("P-2");
    await expect(
      adapter.createIssue(input, {
        confirmationToken: preview.confirmationToken,
        idempotencyKey: preview.idempotencyKey,
        dryRun: false,
      }),
    ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("retry backoff on 5xx then success", async () => {
    let attempts = 0;
    const { adapter } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => {
        attempts++;
        if (attempts < 3) return new Response("", { status: 500 });
        return json([{ id: "1", key: "P-1", name: "P" }]);
      },
    );
    const projects = await adapter.getProjects();
    expect(projects).toHaveLength(1);
    expect(attempts).toBe(3);
  });

  it("429 rate limit waits then succeeds", async () => {
    let attempts = 0;
    const { adapter } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => {
        attempts++;
        if (attempts === 1)
          return new Response("", { status: 429, headers: { "retry-after": "0" } });
        return json([{ id: "1", key: "P-1", name: "P" }]);
      },
    );
    const projects = await adapter.getProjects();
    expect(projects).toHaveLength(1);
    expect(attempts).toBe(2);
  });

  it("circuit breaker opens after consecutive failures", async () => {
    const { adapter } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => new Response("", { status: 500 }),
    );
    for (let i = 0; i < 4; i++) await expect(adapter.getProjects()).rejects.toThrow();
    await expect(adapter.getProjects()).rejects.toThrow(/circuit breaker open/i);
  });

  it("audit log records dry_run and confirmed writes", async () => {
    const auditLogger = new AuditLogger();
    const { adapter } = makeAdapter(
      JiraAdapter,
      {
        baseUrl: "https://acme.atlassian.net/rest/api/3",
        auth: { type: "basic", email: "a@b.com", apiToken: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => json({ id: "10001", key: "P-2" }),
      auditLogger,
    );
    const input: JiraCreateIssueInput = { fields: { summary: "x" } };
    const preview = await adapter.createIssue(input);
    await adapter.createIssue(input, {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    const entries = auditLogger.getEntries();
    expect(entries.length).toBe(2);
    expect(entries[0].dryRun).toBe(true);
    expect(entries[1].dryRun).toBe(false);
    expect(auditLogger.verifyChain()).toBe(true);
  });
});

describe("AzureDevOpsAdapter contract", () => {
  it("createWorkItem dry_run then confirmed", async () => {
    let upstream = 0;
    const { adapter } = makeAdapter(
      AzureDevOpsAdapter,
      {
        organization: "acme",
        auth: { type: "basic", username: "x", password: "pat" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => {
        upstream++;
        return json({ id: 42, fields: { "System.Title": "Task" } });
      },
    );
    const input: AzureDevOpsCreateWorkItemInput = {
      project: "Acme",
      type: "Task",
      fields: { "System.Title": "Task" },
    };
    const preview = await adapter.createWorkItem(input);
    expect(preview.dryRun).toBe(true);
    expect(upstream).toBe(0);
    const confirmed = await adapter.createWorkItem(input, {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    expect(confirmed.dryRun).toBe(false);
    expect(confirmed.result.id).toBe(42);
  });

  it("queryWorkItems hydrates work items", async () => {
    const calls: string[] = [];
    const { adapter } = makeAdapter(
      AzureDevOpsAdapter,
      {
        organization: "acme",
        auth: { type: "bearer", token: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async (req) => {
        calls.push(req.url);
        if (req.url.includes("/wiql")) return json({ workItems: [{ id: 1 }, { id: 2 }], queryType: "list" });
        return json({ value: [{ id: 1, fields: {} }, { id: 2, fields: {} }], count: 2 });
      },
    );
    const items = await adapter.queryWorkItems("Select [System.Id] From WorkItems");
    expect(items).toHaveLength(2);
    expect(calls).toHaveLength(2);
  });

  it("deleteWorkItem replay rejected", async () => {
    const { adapter } = makeAdapter(
      AzureDevOpsAdapter,
      {
        organization: "acme",
        auth: { type: "bearer", token: "tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => new Response(null, { status: 204 }),
    );
    const preview = await adapter.deleteWorkItem(1);
    await adapter.deleteWorkItem(1, {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    await expect(
      adapter.deleteWorkItem(1, {
        confirmationToken: preview.confirmationToken,
        idempotencyKey: preview.idempotencyKey,
        dryRun: false,
      }),
    ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
  });
});

describe("GitHubAdapter contract", () => {
  it("createIssue then mergePullRequest enforced by HITL", async () => {
    let mutations = 0;
    const { adapter } = makeAdapter(
      GitHubAdapter,
      {
        owner: "acme",
        auth: { type: "bearer", token: "ghp_tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => {
        mutations++;
        return json({ number: 7, id: 1, state: "open", title: "t", body: null });
      },
    );
    const issue: GitHubCreateIssueInput = { repo: "web", title: "t", body: "b" };
    const preview = await adapter.createIssue(issue);
    expect(preview.dryRun).toBe(true);
    expect(mutations).toBe(0);
    await adapter.createIssue(issue, {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    expect(mutations).toBe(1);

    const pr: GitHubCreatePullInput = { repo: "web", title: "p", head: "feat", base: "main" };
    const prPreview = await adapter.createPullRequest(pr);
    expect(prPreview.dryRun).toBe(true);
    const merged = await adapter.mergePullRequest("web", 1, undefined, {
      confirmationToken: prPreview.confirmationToken,
      idempotencyKey: prPreview.idempotencyKey,
      dryRun: false,
    });
    expect(merged.dryRun).toBe(false);
  });

  it("createDeployment dry_run preview carries expected wouldAffect", async () => {
    const { adapter } = makeAdapter(
      GitHubAdapter,
      {
        owner: "acme",
        auth: { type: "bearer", token: "ghp_tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => json({ id: 9, sha: "abc", ref: "main", task: "deploy", status: "pending" }),
    );
    const dep: GitHubCreateDeploymentInput = { repo: "web", ref: "main", environment: "production" };
    const preview = await adapter.createDeployment(dep);
    expect(preview.dryRun).toBe(true);
    expect(preview.preview.wouldAffect.created.environment).toBe("production");
    expect(preview.preview.wouldAffect.created.ref).toBe("main");
  });

  it("listProjectsV2ForOwner uses GraphQL", async () => {
    const urls: string[] = [];
    const { adapter } = makeAdapter(
      GitHubAdapter,
      {
        owner: "acme",
        auth: { type: "bearer", token: "ghp_tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async (req) => {
        urls.push(req.url);
        return json({
          data: { user: { projectsV2: { nodes: [{ id: "PV2_1", title: "Roadmap", shortDescription: null }] } } },
        });
      },
    );
    const projects = await adapter.listProjectsV2ForOwner("acme");
    expect(projects).toHaveLength(1);
    expect(projects[0].title).toBe("Roadmap");
    expect(urls.some((u) => u.endsWith("/graphql"))).toBe(true);
  });
});

describe("AsanaAdapter contract", () => {
  it("listAllTasks follows next_page.offset pagination", async () => {
    const pages: string[] = [];
    const { adapter } = makeAdapter(
      AsanaAdapter,
      {
        auth: { type: "bearer", token: "asa_tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async (req) => {
        pages.push(req.url);
        const offset = new URL(req.url).searchParams.get("offset");
        if (!offset) {
          return json({
            data: [{ gid: "t1", name: "Task 1" }],
            next_page: { offset: "page2" },
          });
        }
        return json({ data: [{ gid: "t2", name: "Task 2" }] });
      },
    );
    const tasks = await adapter.listAllTasks({ project: "p1" });
    expect(tasks).toHaveLength(2);
    expect(pages).toHaveLength(2);
  });

  it("createTask confirmed then replay rejected", async () => {
    let mutations = 0;
    const { adapter } = makeAdapter(
      AsanaAdapter,
      {
        auth: { type: "bearer", token: "asa_tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => {
        mutations++;
        return json({ data: { gid: "t1", name: "Task 1" } });
      },
    );
    const input: AsanaCreateTaskInput = { data: { name: "Task 1" } };
    const preview = await adapter.createTask(input);
    expect(preview.dryRun).toBe(true);
    expect(mutations).toBe(0);
    await adapter.createTask(input, {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    expect(mutations).toBe(1);
    await expect(
      adapter.createTask(input, {
        confirmationToken: preview.confirmationToken,
        idempotencyKey: preview.idempotencyKey,
        dryRun: false,
      }),
    ).rejects.toThrow(/fresh confirmation token|fresh idempotency key/);
  });

  it("addComment audit entry recorded", async () => {
    const auditLogger = new AuditLogger();
    const { adapter } = makeAdapter(
      AsanaAdapter,
      {
        auth: { type: "bearer", token: "asa_tok" },
        workspaceId: WORKSPACE,
        actorId: ACTOR,
      },
      async () => json({ data: { id: "s1" } }),
      auditLogger,
    );
    const preview = await adapter.addComment("t1", "hello");
    await adapter.addComment("t1", "hello", {
      confirmationToken: preview.confirmationToken,
      idempotencyKey: preview.idempotencyKey,
      dryRun: false,
    });
    expect(auditLogger.getEntries().length).toBe(2);
    expect(auditLogger.verifyChain()).toBe(true);
  });
});
