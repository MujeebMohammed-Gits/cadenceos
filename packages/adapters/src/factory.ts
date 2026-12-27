// @cadence-os/mcp-adapters — Environment-driven adapter factory
//
// Reads tracker credentials from process.env and instantiates the matching
// native adapters (Jira, Azure DevOps, GitHub, Asana) plus any declarative
// custom connectors (CADENCEOS_CUSTOM_CONNECTORS). Falls back to MockSandbox
// when no credentials are set, so local dry-runs always work.
import { readFileSync } from "fs";
import { sanitizeUntrusted } from "@cadence-os/mcp-core";
import { pagerank, fmeaRpn } from "@cadence-os/mcp-core";
import {
  type WorkTrackerPort,
  type TrackerQueryInput,
  type TrackerQueryResult,
  type TrackerSyncInput,
  type TrackerSyncResult,
  type TrackerCommentInput,
  type TrackerCommentResult,
  type HitlGuard,
  type MutatingResult,
  type AuditLoggerPort,
} from "./adapter-base.js";

/**
 * Recursively sanitizes every string value in an unknown-typed object so that
 * untrusted external tracker content (titles, descriptions, comments, fields)
 * is stripped of control/zero-width characters and injection markers, and
 * wrapped in UNTRUSTED_DATA delimiters before reaching the host LLM.
 */
function sanitizeUnknown(value: unknown): unknown {
  if (typeof value === "string") {
    return sanitizeUntrusted(value).sanitized;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeUnknown);
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[key] = sanitizeUnknown(val);
    }
    return result;
  }
  return value;
}

/**
 * Risk-prioritizes work items using PageRank centrality × FMEA RPN.
 * Builds a sequential graph from item order, computes PageRank for
 * structural importance, and FMEA RPN from severity/occurrence/detection
 * fields when present. Returns items re-ordered by combined risk score.
 */
function prioritizeWorkItems(items: unknown[]): unknown[] {
  if (items.length === 0) {
    return items;
  }

  const ids = items.map((_, i) => `item-${i}`);
  const edges: { from: string; to: string }[] = [];
  for (let i = 1; i < ids.length; i++) {
    edges.push({ from: ids[i - 1], to: ids[i] });
  }

  const ranks = pagerank(ids, edges, 0.85, 50);

  const fmeaItems = items.map((item) => {
    const obj = item as Record<string, unknown>;
    const severity = Number(obj.severity ?? obj.priority ?? 3);
    const occurrence = Number(obj.occurrence ?? 3);
    const detection = Number(obj.detection ?? 3);
    return { severity, occurrence, detection };
  });

  const { rpn } = fmeaRpn(fmeaItems);

  const scored = items.map((item, i) => ({
    item,
    score: (ranks[ids[i]] ?? 0) * (rpn[i] ?? 0),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}
import { JiraAdapter, type JiraCreateIssueInput } from "./jira.js";
import { AzureDevOpsAdapter, type AzureDevOpsCreateWorkItemInput } from "./azure-devops.js";
import { GitHubAdapter, type GitHubCreateIssueInput, type GitHubCreatePullInput } from "./github.js";
import { AsanaAdapter, type AsanaCreateTaskInput } from "./asana.js";
import { HttpCustomConnectorClient, ConnectorRegistry, type ConnectorSpec, ConnectorSpecSchema } from "./connector-framework.js";
import { MockSandboxProvider } from "./mock-sandbox.js";

export interface TrackerConnectorInfo {
  name: string;
  type: string;
  configured: boolean;
}

export interface CreateAdaptersFromEnvOpts {
  workspaceId?: string;
  actorId?: string;
  auditLogger?: AuditLoggerPort;
}

/** Wrapper: adapts JiraAdapter to WorkTrackerPort. */
class JiraTracker implements WorkTrackerPort {
  readonly id = "jira";
  readonly type = "jira";
  constructor(
    private readonly adapter: JiraAdapter,
    private readonly workspaceId: string,
    private readonly actorId: string,
  ) {}

  async queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult> {
    const result = await this.adapter.searchIssues({ jql: input.query, maxResults: input.maxResults });
    const jiraItems = result.issues.map(sanitizeUnknown);
    return { tracker: "jira", items: prioritizeWorkItems(jiraItems), total: result.total };
  }

  async syncWorkItems(input: TrackerSyncInput, guard: HitlGuard): Promise<MutatingResult<TrackerSyncResult>> {
    switch (input.operation) {
      case "create": {
        const created = await this.adapter.createIssue(input.payload as unknown as JiraCreateIssueInput, guard);
        if (created.dryRun) return { dryRun: true, confirmationToken: created.confirmationToken, idempotencyKey: created.idempotencyKey, preview: created.preview };
        return { dryRun: false, result: { tracker: "jira", operation: "create", itemId: created.result.key, result: created.result } };
      }
      case "update": {
        const updated = await this.adapter.updateIssue(input.itemId!, input.payload, guard);
        if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
        return { dryRun: false, result: { tracker: "jira", operation: "update", itemId: input.itemId, result: updated.result } };
      }
      case "transition": {
        const transitioned = await this.adapter.transitionIssue(input.itemId!, input.payload as { id: string }, guard);
        if (transitioned.dryRun) return { dryRun: true, confirmationToken: transitioned.confirmationToken, idempotencyKey: transitioned.idempotencyKey, preview: transitioned.preview };
        return { dryRun: false, result: { tracker: "jira", operation: "transition", itemId: input.itemId, result: transitioned.result } };
      }
      case "delete": {
        const deleted = await this.adapter.deleteIssue(input.itemId!, guard);
        if (deleted.dryRun) return { dryRun: true, confirmationToken: deleted.confirmationToken, idempotencyKey: deleted.idempotencyKey, preview: deleted.preview };
        return { dryRun: false, result: { tracker: "jira", operation: "delete", itemId: input.itemId, result: deleted.result } };
      }
    }
  }

  async postStatusComment(input: TrackerCommentInput, guard: HitlGuard): Promise<MutatingResult<TrackerCommentResult>> {
    const commented = await this.adapter.addComment(input.itemId, input.comment, guard);
    if (commented.dryRun) return { dryRun: true, confirmationToken: commented.confirmationToken, idempotencyKey: commented.idempotencyKey, preview: commented.preview };
    return { dryRun: false, result: { tracker: "jira", itemId: input.itemId, posted: true } };
  }
}

/** Wrapper: adapts AzureDevOpsAdapter to WorkTrackerPort. */
class AzureDevOpsTracker implements WorkTrackerPort {
  readonly id = "azure-devops";
  readonly type = "azure-devops";
  constructor(
    private readonly adapter: AzureDevOpsAdapter,
    private readonly workspaceId: string,
    private readonly actorId: string,
  ) {}

  async queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult> {
    const items = await this.adapter.queryWorkItems(input.query!);
    const azdoItems = items.map(sanitizeUnknown);
    return { tracker: "azure-devops", items: prioritizeWorkItems(azdoItems), total: items.length };
  }

  async syncWorkItems(input: TrackerSyncInput, guard: HitlGuard): Promise<MutatingResult<TrackerSyncResult>> {
    switch (input.operation) {
      case "create": {
        const created = await this.adapter.createWorkItem(input.payload as unknown as AzureDevOpsCreateWorkItemInput, guard);
        if (created.dryRun) return { dryRun: true, confirmationToken: created.confirmationToken, idempotencyKey: created.idempotencyKey, preview: created.preview };
        return { dryRun: false, result: { tracker: "azure-devops", operation: "create", itemId: String(created.result.id), result: created.result } };
      }
      case "update": {
        const updated = await this.adapter.updateWorkItem(input.itemId!, input.payload as unknown as { op: string; path: string; value?: unknown }[], guard);
        if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
        return { dryRun: false, result: { tracker: "azure-devops", operation: "update", itemId: input.itemId, result: updated.result } };
      }
      case "delete": {
        const deleted = await this.adapter.deleteWorkItem(input.itemId!, guard);
        if (deleted.dryRun) return { dryRun: true, confirmationToken: deleted.confirmationToken, idempotencyKey: deleted.idempotencyKey, preview: deleted.preview };
        return { dryRun: false, result: { tracker: "azure-devops", operation: "delete", itemId: input.itemId, result: deleted.result } };
      }
      case "transition": {
        const updated = await this.adapter.updateWorkItem(input.itemId!, [
          { op: "add", path: "/fields/System.State", value: input.payload.state },
        ], guard);
        if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
        return { dryRun: false, result: { tracker: "azure-devops", operation: "transition", itemId: input.itemId, result: updated.result } };
      }
    }
  }

  async postStatusComment(input: TrackerCommentInput, guard: HitlGuard): Promise<MutatingResult<TrackerCommentResult>> {
    const updated = await this.adapter.updateWorkItem(input.itemId, [
      { op: "add", path: "/fields/System.History", value: input.comment },
    ], guard);
    if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
    return { dryRun: false, result: { tracker: "azure-devops", itemId: input.itemId, posted: true } };
  }
}

/** Wrapper: adapts GitHubAdapter to WorkTrackerPort. */
class GitHubTracker implements WorkTrackerPort {
  readonly id = "github";
  readonly type = "github";
  constructor(
    private readonly adapter: GitHubAdapter,
    private readonly workspaceId: string,
    private readonly actorId: string,
  ) {}

  async queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult> {
    const repo = input.payload?.repo as string ?? "repo";
    const items = await this.adapter.listIssues(repo);
    const ghItems = items.map(sanitizeUnknown);
    return { tracker: "github", items: prioritizeWorkItems(ghItems), total: items.length };
  }

  async syncWorkItems(input: TrackerSyncInput, guard: HitlGuard): Promise<MutatingResult<TrackerSyncResult>> {
    const repo = (input.payload.repo as string) ?? "repo";
    switch (input.operation) {
      case "create": {
        const created = await this.adapter.createIssue(input.payload as unknown as GitHubCreateIssueInput, guard);
        if (created.dryRun) return { dryRun: true, confirmationToken: created.confirmationToken, idempotencyKey: created.idempotencyKey, preview: created.preview };
        return { dryRun: false, result: { tracker: "github", operation: "create", itemId: String(created.result.number), result: created.result } };
      }
      case "update": {
        const updated = await this.adapter.updateIssue(repo, Number(input.itemId), input.payload as unknown as { title?: string; body?: string; state?: string }, guard);
        if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
        return { dryRun: false, result: { tracker: "github", operation: "update", itemId: input.itemId, result: updated.result } };
      }
      case "delete": {
        const closed = await this.adapter.updateIssue(repo, Number(input.itemId), { state: "closed" }, guard);
        if (closed.dryRun) return { dryRun: true, confirmationToken: closed.confirmationToken, idempotencyKey: closed.idempotencyKey, preview: closed.preview };
        return { dryRun: false, result: { tracker: "github", operation: "delete", itemId: input.itemId, result: closed.result } };
      }
      case "transition": {
        const merged = await this.adapter.mergePullRequest(repo, Number(input.itemId), undefined, guard);
        if (merged.dryRun) return { dryRun: true, confirmationToken: merged.confirmationToken, idempotencyKey: merged.idempotencyKey, preview: merged.preview };
        return { dryRun: false, result: { tracker: "github", operation: "transition", itemId: input.itemId, result: merged.result } };
      }
    }
  }

  async postStatusComment(input: TrackerCommentInput, guard: HitlGuard): Promise<MutatingResult<TrackerCommentResult>> {
    const updated = await this.adapter.updateIssue("repo", Number(input.itemId), { body: input.comment }, guard);
    if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
    return { dryRun: false, result: { tracker: "github", itemId: input.itemId, posted: true } };
  }
}

/** Wrapper: adapts AsanaAdapter to WorkTrackerPort. */
class AsanaTracker implements WorkTrackerPort {
  readonly id = "asana";
  readonly type = "asana";
  constructor(
    private readonly adapter: AsanaAdapter,
    private readonly workspaceId: string,
    private readonly actorId: string,
  ) {}

  async queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult> {
    const project = (input.payload?.project as string) ?? this.workspaceId;
    const items = await this.adapter.listAllTasks({ project, limit: input.maxResults });
    const asanaItems = items.map(sanitizeUnknown);
    return { tracker: "asana", items: prioritizeWorkItems(asanaItems), total: items.length };
  }

  async syncWorkItems(input: TrackerSyncInput, guard: HitlGuard): Promise<MutatingResult<TrackerSyncResult>> {
    switch (input.operation) {
      case "create": {
        const created = await this.adapter.createTask(input.payload as unknown as AsanaCreateTaskInput, guard);
        if (created.dryRun) return { dryRun: true, confirmationToken: created.confirmationToken, idempotencyKey: created.idempotencyKey, preview: created.preview };
        return { dryRun: false, result: { tracker: "asana", operation: "create", itemId: created.result.gid, result: created.result } };
      }
      case "update": {
        const updated = await this.adapter.updateTask(input.itemId!, { data: input.payload }, guard);
        if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
        return { dryRun: false, result: { tracker: "asana", operation: "update", itemId: input.itemId, result: updated.result } };
      }
      case "delete": {
        const deleted = await this.adapter.deleteTask(input.itemId!, guard);
        if (deleted.dryRun) return { dryRun: true, confirmationToken: deleted.confirmationToken, idempotencyKey: deleted.idempotencyKey, preview: deleted.preview };
        return { dryRun: false, result: { tracker: "asana", operation: "delete", itemId: input.itemId, result: deleted.result } };
      }
      case "transition": {
        const updated = await this.adapter.updateTask(input.itemId!, { data: { completed: true } }, guard);
        if (updated.dryRun) return { dryRun: true, confirmationToken: updated.confirmationToken, idempotencyKey: updated.idempotencyKey, preview: updated.preview };
        return { dryRun: false, result: { tracker: "asana", operation: "transition", itemId: input.itemId, result: updated.result } };
      }
    }
  }

  async postStatusComment(input: TrackerCommentInput, guard: HitlGuard): Promise<MutatingResult<TrackerCommentResult>> {
    const commented = await this.adapter.addComment(input.itemId, input.comment, guard);
    if (commented.dryRun) return { dryRun: true, confirmationToken: commented.confirmationToken, idempotencyKey: commented.idempotencyKey, preview: commented.preview };
    return { dryRun: false, result: { tracker: "asana", itemId: input.itemId, posted: true } };
  }
}

/** Fallback: adapts MockSandboxProvider to WorkTrackerPort for local dry-runs. */
class MockTracker implements WorkTrackerPort {
  readonly id = "mock";
  readonly type = "mock";
  private readonly pendingConfirmationTokens = new Set<string>();
  private readonly consumedIdempotencyKeys = new Set<string>();

  constructor(
    private readonly sandbox: MockSandboxProvider,
    private readonly workspaceId: string,
    private readonly actorId: string,
  ) {}

  async queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult> {
    const items = this.sandbox.list(input.tracker ?? "task");
    const mockItems = items.map((r) => sanitizeUnknown(r.data));
    return { tracker: input.tracker ?? "mock", items: prioritizeWorkItems(mockItems), total: items.length };
  }

  async syncWorkItems(input: TrackerSyncInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<TrackerSyncResult>> {
    const { dryRun = true, confirmationToken, idempotencyKey } = guard;
    if (dryRun) {
      const token = crypto.randomUUID();
      const key = crypto.randomUUID();
      this.pendingConfirmationTokens.add(token);
      this.consumedIdempotencyKeys.add(key);
      return {
        dryRun: true,
        confirmationToken: token,
        idempotencyKey: key,
        preview: { operation: input.operation, wouldAffect: { tracker: input.tracker, payload: input.payload } },
      };
    }
    if (!confirmationToken || !this.pendingConfirmationTokens.has(confirmationToken)) {
      throw new Error("fresh confirmation token required");
    }
    if (!idempotencyKey || !this.consumedIdempotencyKeys.has(idempotencyKey)) {
      throw new Error("fresh idempotency key required");
    }
    this.pendingConfirmationTokens.delete(confirmationToken);
    this.consumedIdempotencyKeys.delete(idempotencyKey);
    switch (input.operation) {
      case "create": {
        const record = this.sandbox.create(input.tracker, input.payload);
        return { dryRun: false, result: { tracker: input.tracker, operation: "create", itemId: record.id, result: record.data } };
      }
      case "update": {
        const record = this.sandbox.update(input.tracker, input.itemId!, input.payload);
        return { dryRun: false, result: { tracker: input.tracker, operation: "update", itemId: input.itemId, result: record?.data ?? null } };
      }
      case "delete": {
        this.sandbox.delete(input.tracker, input.itemId!);
        return { dryRun: false, result: { tracker: input.tracker, operation: "delete", itemId: input.itemId, result: { deleted: true } } };
      }
      case "transition": {
        const record = this.sandbox.update(input.tracker, input.itemId!, { status: input.payload.status ?? "done" });
        return { dryRun: false, result: { tracker: input.tracker, operation: "transition", itemId: input.itemId, result: record?.data ?? null } };
      }
    }
  }

  async postStatusComment(input: TrackerCommentInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<TrackerCommentResult>> {
    const { dryRun = true, confirmationToken, idempotencyKey } = guard;
    if (dryRun) {
      const token = crypto.randomUUID();
      const key = crypto.randomUUID();
      this.pendingConfirmationTokens.add(token);
      this.consumedIdempotencyKeys.add(key);
      return {
        dryRun: true,
        confirmationToken: token,
        idempotencyKey: key,
        preview: { operation: "create", wouldAffect: { itemId: input.itemId, comment: input.comment } },
      };
    }
    if (!confirmationToken || !this.pendingConfirmationTokens.has(confirmationToken)) {
      throw new Error("fresh confirmation token required");
    }
    if (!idempotencyKey || !this.consumedIdempotencyKeys.has(idempotencyKey)) {
      throw new Error("fresh idempotency key required");
    }
    this.pendingConfirmationTokens.delete(confirmationToken);
    this.consumedIdempotencyKeys.delete(idempotencyKey);
    return { dryRun: false, result: { tracker: input.tracker, itemId: input.itemId, posted: true } };
  }
}

/** Read tracker credentials from env and instantiate active adapters. */
export function createAdaptersFromEnv(
  env: Record<string, string | undefined> = process.env,
  opts: CreateAdaptersFromEnvOpts = {},
): Map<string, WorkTrackerPort> {
  const adapters = new Map<string, WorkTrackerPort>();
  const workspaceId = opts.workspaceId ?? env.CADENCE_WORKSPACE_ID ?? "local-dev";
  const actorId = opts.actorId ?? "cli-local";
  const auditLogger = opts.auditLogger;

  // ---- Jira: JIRA_BASE_URL + JIRA_API_TOKEN (+ JIRA_EMAIL) or JIRA_TOKEN ----
  if (env.JIRA_BASE_URL && (env.JIRA_API_TOKEN || env.JIRA_TOKEN)) {
    const auth = env.JIRA_EMAIL && env.JIRA_API_TOKEN
      ? { type: "basic" as const, email: env.JIRA_EMAIL, apiToken: env.JIRA_API_TOKEN }
      : { type: "bearer" as const, token: env.JIRA_TOKEN! };
    const jira = new JiraAdapter(
      { baseUrl: env.JIRA_BASE_URL, auth, workspaceId, actorId },
      { auditLogger },
    );
    adapters.set("jira", new JiraTracker(jira, workspaceId, actorId));
  }

  // ---- Azure DevOps: AZDO_ORG_URL + AZDO_PAT ----
  if (env.AZDO_ORG_URL && env.AZDO_PAT) {
    const azdo = new AzureDevOpsAdapter(
      {
        organization: env.AZDO_PROJECT ?? "default",
        baseUrl: env.AZDO_ORG_URL,
        auth: { type: "basic", username: "", pat: env.AZDO_PAT },
        workspaceId,
        actorId,
      },
      { auditLogger },
    );
    adapters.set("azure-devops", new AzureDevOpsTracker(azdo, workspaceId, actorId));
  }

  // ---- GitHub: GITHUB_TOKEN (+ GITHUB_OWNER) ----
  if (env.GITHUB_TOKEN) {
    const github = new GitHubAdapter(
      {
        owner: env.GITHUB_OWNER ?? "owner",
        baseUrl: env.GITHUB_BASE_URL ?? "https://api.github.com",
        auth: { type: "bearer", token: env.GITHUB_TOKEN },
        workspaceId,
        actorId,
      },
      { auditLogger },
    );
    adapters.set("github", new GitHubTracker(github, workspaceId, actorId));
  }

  // ---- Asana: ASANA_TOKEN (+ ASANA_WORKSPACE_GID) ----
  if (env.ASANA_TOKEN) {
    const asana = new AsanaAdapter(
      {
        baseUrl: env.ASANA_BASE_URL ?? "https://app.asana.com/api/1.0",
        auth: { type: "bearer", token: env.ASANA_TOKEN },
        workspaceId,
        actorId,
      },
      { auditLogger },
    );
    adapters.set("asana", new AsanaTracker(asana, workspaceId, actorId));
  }

  // ---- Custom Connectors: CADENCEOS_CUSTOM_CONNECTORS (comma-separated spec paths) ----
  if (env.CADENCEOS_CUSTOM_CONNECTORS) {
    const registry = new ConnectorRegistry();
    const paths = env.CADENCEOS_CUSTOM_CONNECTORS.split(",").map((p) => p.trim()).filter(Boolean);
    for (const path of paths) {
      try {
        const raw = readFileSync(path, "utf-8");
        const spec = ConnectorSpecSchema.parse(JSON.parse(raw)) as ConnectorSpec;
        registry.register(spec);
        adapters.set(`custom:${spec.name}`, new HttpCustomConnectorClient(spec.name, registry, {
          workspaceId,
          actorId,
          auditLogger,
        }));
      } catch (err) {
        console.error(`[cadenceos] failed to load custom connector spec ${path}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // ---- Fallback: MockSandbox when no credentials are configured ----
  if (adapters.size === 0) {
    const mock = new MockSandboxProvider({ workspaceId, autoId: true });
    adapters.set("mock", new MockTracker(mock, workspaceId, actorId));
  }

  return adapters;
}

/** Report which trackers are configured and ready. */
export function listActiveConnectors(adapters: Map<string, WorkTrackerPort>): TrackerConnectorInfo[] {
  return Array.from(adapters.entries()).map(([name, adapter]) => ({
    name,
    type: adapter.type,
    configured: true,
  }));
}
