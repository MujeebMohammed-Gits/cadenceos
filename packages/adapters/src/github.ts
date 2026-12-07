// @cadence-os/mcp-adapters — GitHub REST adapter
// Issues & Pulls: https://docs.github.com/en/rest
// Projects v2 (GraphQL): https://docs.github.com/en/graphql
// Actions/Deployments: https://docs.github.com/en/rest/deployments
import { z } from "zod";
import {
  BaseAdapter,
  type AuditLoggerPort,
  type CredentialProvider,
  type Fetch,
  type HitlGuard,
  type MutatingResult,
} from "./adapter-base.js";

export const GitHubIssueSchema = z.object({
  number: z.number(),
  id: z.number(),
  state: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  html_url: z.string().optional(),
});
export type GitHubIssue = z.infer<typeof GitHubIssueSchema>;

export const GitHubPullRequestSchema = z.object({
  number: z.number(),
  id: z.number(),
  state: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  head: z.object({ ref: z.string(), sha: z.string() }),
  base: z.object({ ref: z.string(), sha: z.string() }),
  html_url: z.string().optional(),
  merged: z.boolean().optional(),
});
export type GitHubPullRequest = z.infer<typeof GitHubPullRequestSchema>;

export const GitHubDeploymentSchema = z.object({
  id: z.number(),
  sha: z.string(),
  ref: z.string(),
  task: z.string(),
  status: z.string(),
  environment: z.string().optional(),
  html_url: z.string().optional(),
});
export type GitHubDeployment = z.infer<typeof GitHubDeploymentSchema>;

export const GitHubProjectV2Schema = z.object({
  id: z.string(),
  title: z.string(),
  shortDescription: z.string().nullable().optional(),
});
export type GitHubProjectV2 = z.infer<typeof GitHubProjectV2Schema>;

export interface GitHubConfig {
  owner: string;
  baseUrl?: string; // defaults to https://api.github.com
  auth: { type: "bearer"; token: string };
  workspaceId: string;
  actorId: string;
}

export interface GitHubCreateIssueInput {
  repo: string;
  title: string;
  body?: string;
  assignees?: string[];
  labels?: string[];
}

export interface GitHubCreatePullInput {
  repo: string;
  title: string;
  head: string;
  base: string;
  body?: string;
  draft?: boolean;
}

export interface GitHubCreateDeploymentInput {
  repo: string;
  ref: string;
  task?: string;
  autoMerge?: boolean;
  requiredContexts?: string[];
  payload?: Record<string, unknown>;
  environment?: string;
}

function parseLinkHeader(header: string | null): { next?: string } {
  const out: { next?: string } = {};
  if (!header) return out;
  const linkRe = /<([^>]+)>\s*;\s*rel="([^"]+)"/g;
  for (const m of header.matchAll(linkRe)) {
    if (m[2] === "next") out.next = m[1];
  }
  return out;
}

export class GitHubAdapter extends BaseAdapter {
  protected readonly owner: string;

  constructor(
    config: GitHubConfig,
    deps?: { fetch?: Fetch; auditLogger?: AuditLoggerPort; credentialProvider?: CredentialProvider },
  ) {
    super({ ...config, baseUrl: config.baseUrl ?? "https://api.github.com" }, deps);
    this.owner = config.owner;
  }

  protected override authHeaders(): Record<string, string> {
    const a = this.auth as { type: "bearer"; token: string };
    return {
      Authorization: `Bearer ${a.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "cadence-os-adapter",
    };
  }

  private repoPath(repo: string, path: string): string {
    return `/repos/${this.owner}/${encodeURIComponent(repo)}${path}`;
  }

  async listIssues(repo: string, params?: { state?: string; labels?: string; sort?: string; direction?: string }): Promise<GitHubIssue[]> {
    const qs = new URLSearchParams();
    if (params?.state) qs.set("state", params.state);
    if (params?.labels) qs.set("labels", params.labels);
    if (params?.sort) qs.set("sort", params.sort);
    if (params?.direction) qs.set("direction", params.direction);
    return this.request<GitHubIssue[]>(this.repoPath(repo, `/issues${qs.toString() ? `?${qs}` : ""}`));
  }

  async getIssue(repo: string, number: number): Promise<GitHubIssue> {
    return this.request<GitHubIssue>(this.repoPath(repo, `/issues/${number}`));
  }

  async createIssue(input: GitHubCreateIssueInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<GitHubIssue>> {
    const write = this.guardWrite(guard);
    const preview = {
      operation: "create" as const,
      wouldAffect: { created: { repo: input.repo, title: input.title, body: input.body } },
    };
    if (write.dryRun) {
      this.audit("github.createIssue", input, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<GitHubIssue>(
      this.repoPath(input.repo, "/issues"),
      { method: "POST", body: JSON.stringify(input) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("github.createIssue", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async updateIssue(
    repo: string,
    number: number,
    patch: { title?: string; body?: string; state?: string },
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<GitHubIssue>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "update" as const, wouldAffect: { issue: { repo, number }, changed: patch } };
    if (write.dryRun) {
      this.audit("github.updateIssue", { repo, number, patch }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<GitHubIssue>(
      this.repoPath(repo, `/issues/${number}`),
      { method: "PATCH", body: JSON.stringify(patch) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("github.updateIssue", { repo, number, patch }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async listPullRequests(repo: string, params?: { state?: string; head?: string; base?: string }): Promise<GitHubPullRequest[]> {
    const qs = new URLSearchParams();
    if (params?.state) qs.set("state", params.state);
    if (params?.head) qs.set("head", params.head);
    if (params?.base) qs.set("base", params.base);
    return this.request<GitHubPullRequest[]>(this.repoPath(repo, `/pulls${qs.toString() ? `?${qs}` : ""}`));
  }

  async getPullRequest(repo: string, number: number): Promise<GitHubPullRequest> {
    return this.request<GitHubPullRequest>(this.repoPath(repo, `/pulls/${number}`));
  }

  async createPullRequest(input: GitHubCreatePullInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<GitHubPullRequest>> {
    const write = this.guardWrite(guard);
    const preview = {
      operation: "create" as const,
      wouldAffect: { created: { repo: input.repo, title: input.title, head: input.head, base: input.base } },
    };
    if (write.dryRun) {
      this.audit("github.createPullRequest", input, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<GitHubPullRequest>(
      this.repoPath(input.repo, "/pulls"),
      { method: "POST", body: JSON.stringify(input) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("github.createPullRequest", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async updatePullRequest(
    repo: string,
    number: number,
    patch: { title?: string; body?: string; state?: string },
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<GitHubPullRequest>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "update" as const, wouldAffect: { pull: { repo, number }, changed: patch } };
    if (write.dryRun) {
      this.audit("github.updatePullRequest", { repo, number, patch }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<GitHubPullRequest>(
      this.repoPath(repo, `/pulls/${number}`),
      { method: "PATCH", body: JSON.stringify(patch) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("github.updatePullRequest", { repo, number, patch }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async mergePullRequest(
    repo: string,
    number: number,
    params?: { commit_title?: string; sha?: string; merge_method?: "merge" | "squash" | "rebase" },
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<{ sha: string; merged: boolean }>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "update" as const, wouldAffect: { pull: { repo, number }, action: "merge" } };
    if (write.dryRun) {
      this.audit("github.mergePullRequest", { repo, number, params }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<{ sha: string; merged: boolean }>(
      this.repoPath(repo, `/pulls/${number}/merge`),
      { method: "PUT", body: JSON.stringify(params ?? {}) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("github.mergePullRequest", { repo, number, params }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async listDeployments(repo: string): Promise<GitHubDeployment[]> {
    return this.request<GitHubDeployment[]>(this.repoPath(repo, "/deployments"));
  }

  async createDeployment(input: GitHubCreateDeploymentInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<GitHubDeployment>> {
    const write = this.guardWrite(guard);
    const preview = {
      operation: "create" as const,
      wouldAffect: { created: { repo: input.repo, ref: input.ref, environment: input.environment } },
    };
    if (write.dryRun) {
      this.audit("github.createDeployment", input, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<GitHubDeployment>(
      this.repoPath(input.repo, "/deployments"),
      { method: "POST", body: JSON.stringify(input) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("github.createDeployment", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async listWorkflowRuns(repo: string): Promise<{ total_count: number; workflow_runs: unknown[] }> {
    return this.request(this.repoPath(repo, "/actions/runs"));
  }

  /** GraphQL escape hatch for Projects v2 and other GraphQL-only surfaces. */
  async graphql(query: string, variables?: Record<string, unknown>): Promise<unknown> {
    return this.request("/graphql", {
      method: "POST",
      body: JSON.stringify({ query, variables }),
    });
  }

  /** Projects v2 visible to a user login. */
  async listProjectsV2ForOwner(login: string): Promise<GitHubProjectV2[]> {
    const data = await this.graphql(
      `query($login: String!) { user(login: $login) { projectsV2(first: 10) { nodes { id title shortDescription } } } }`,
      { login },
    );
    const dataRoot = (data as { data?: { user?: { projectsV2?: { nodes: GitHubProjectV2[] } } | null } | null }).data;
    return dataRoot?.user?.projectsV2?.nodes ?? [];
  }

  /** Projects v2 visible to an organization. */
  async listProjectsV2ForOrg(org: string): Promise<GitHubProjectV2[]> {
    const data = await this.graphql(
      `query($org: String!) { organization(login: $org) { projectsV2(first: 10) { nodes { id title shortDescription } } } }`,
      { org },
    );
    const dataRoot = (data as { data?: { organization?: { projectsV2?: { nodes: GitHubProjectV2[] } } | null } | null }).data;
    return dataRoot?.organization?.projectsV2?.nodes ?? [];
  }
}

// GitHub has no native idempotency key for REST writes, so CadenceOS enforces
// single-use confirmation tokens + idempotency keys client side and forwards
// the idempotency key as the Idempotency-Key header.

export const zod = z;
