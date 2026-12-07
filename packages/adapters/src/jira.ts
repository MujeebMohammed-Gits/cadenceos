// @cadence-os/mcp-adapters — Jira Cloud REST v3 adapter
// https://developer.atlassian.com/cloud/jira/platform/rest/v3/
import { z } from "zod";
import {
  AdapterAuth,
  BaseAdapter,
  type AuditLoggerPort,
  type CredentialProvider,
  type Fetch,
  type HitlGuard,
  type MutatingResult,
} from "./adapter-base.js";

export const JiraProjectSchema = z.object({
  id: z.string(),
  key: z.string().optional(),
  name: z.string(),
});
export type JiraProject = z.infer<typeof JiraProjectSchema>;

export const JiraIssueSchema = z.object({
  id: z.string(),
  key: z.string(),
  fields: z.record(z.string(), z.unknown()),
});
export type JiraIssue = z.infer<typeof JiraIssueSchema>;

export const JiraCreatedIssueSchema = z.object({
  id: z.string(),
  key: z.string(),
});
export type JiraCreatedIssue = z.infer<typeof JiraCreatedIssueSchema>;

export interface JiraConfig {
  baseUrl: string; // e.g. https://{site}.atlassian.net/rest/api/3
  auth: { type: "basic"; email: string; apiToken: string } | { type: "bearer"; token: string };
  workspaceId: string;
  actorId: string;
}

export interface JiraSearchInput {
  jql?: string;
  maxResults?: number;
  startAt?: number;
  fields?: string;
}

export interface JiraCreateIssueInput {
  fields: Record<string, unknown>;
}

export class JiraAdapter extends BaseAdapter {
  constructor(
    config: JiraConfig,
    deps?: { fetch?: Fetch; auditLogger?: AuditLoggerPort; credentialProvider?: CredentialProvider },
  ) {
    super({ ...config, auth: config.auth as unknown as AdapterAuth }, deps);
  }

  protected override authHeaders(): Record<string, string> {
    const a = this.auth as
      | { type: "basic"; email: string; apiToken: string }
      | { type: "bearer"; token: string };
    if (a.type === "basic") {
      return {
        Authorization: `Basic ${Buffer.from(`${a.email}:${a.apiToken}`).toString("base64")}`,
        "X-Atlassian-Token": "no-check",
      };
    }
    return { Authorization: `Bearer ${a.token}` };
  }

  async getProjects(): Promise<JiraProject[]> {
    return this.request<JiraProject[]>("/project");
  }

  async getIssue(issueIdOrKey: string, params?: { fields?: string }): Promise<JiraIssue> {
    const qs = params?.fields ? `?fields=${encodeURIComponent(params.fields)}` : "";
    return this.request<JiraIssue>(`/issue/${encodeURIComponent(issueIdOrKey)}${qs}`);
  }

  async searchIssues(params: JiraSearchInput = {}): Promise<{
    issues: JiraIssue[];
    startAt: number;
    maxResults: number;
    total: number;
    isLast: boolean;
  }> {
    const qs = new URLSearchParams();
    if (params.jql) qs.set("jql", params.jql);
    qs.set("maxResults", String(params.maxResults ?? 50));
    qs.set("startAt", String(params.startAt ?? 0));
    if (params.fields) qs.set("fields", params.fields);
    return this.request(`/search?${qs}`);
  }

  /** Every issue matching the query, following Jira's startAt/maxResults paging. */
  async listAllIssues(params: Omit<JiraSearchInput, "startAt"> = {}): Promise<JiraIssue[]> {
    return this.paginatePages(async (cursor) => {
      const page = await this.searchIssues({ ...params, startAt: Number(cursor ?? 0) });
      return {
        items: page.issues,
        nextCursor: page.isLast ? undefined : page.startAt + page.maxResults,
      };
    });
  }

  async createIssue(input: JiraCreateIssueInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<JiraCreatedIssue>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "create" as const, wouldAffect: { created: input } };
    if (write.dryRun) {
      this.audit("jira.createIssue", input, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<JiraCreatedIssue>("/issue", {
      method: "POST",
      body: JSON.stringify(input),
    }, { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken });
    this.audit("jira.createIssue", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async updateIssue(
    issueIdOrKey: string,
    fields: Record<string, unknown>,
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<JiraIssue>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "update" as const, wouldAffect: { issue: issueIdOrKey, changed: fields } };
    if (write.dryRun) {
      this.audit("jira.updateIssue", { issueIdOrKey, fields }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<JiraIssue>(`/issue/${encodeURIComponent(issueIdOrKey)}`, {
      method: "PUT",
      body: JSON.stringify({ fields }),
    }, { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken });
    this.audit("jira.updateIssue", { issueIdOrKey, fields }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async deleteIssue(issueIdOrKey: string, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<{ key: string }>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "delete" as const, wouldAffect: { removed: { issue: issueIdOrKey } } };
    if (write.dryRun) {
      this.audit("jira.deleteIssue", { issueIdOrKey }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    await this.request(`/issue/${encodeURIComponent(issueIdOrKey)}`, {
      method: "DELETE",
    }, { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken });
    const result = { key: issueIdOrKey };
    this.audit("jira.deleteIssue", { issueIdOrKey }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async addComment(issueIdOrKey: string, body: string, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<{ id: string }>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "create" as const, wouldAffect: { created: { issue: issueIdOrKey, body } } };
    if (write.dryRun) {
      this.audit("jira.addComment", { issueIdOrKey, body }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<{ id: string }>(
      `/issue/${encodeURIComponent(issueIdOrKey)}/comment`,
      { method: "POST", body: JSON.stringify({ body }) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("jira.addComment", { issueIdOrKey, body }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async transitionIssue(
    issueIdOrKey: string,
    transition: { id: string },
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<void>> {
    const write = this.guardWrite(guard);
    const preview = {
      operation: "update" as const,
      wouldAffect: { issue: issueIdOrKey, transition: transition.id },
    };
    if (write.dryRun) {
      this.audit("jira.transitionIssue", { issueIdOrKey, transition }, undefined, {
        dryRun: true,
        workspaceId: this.workspaceId,
      });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    await this.request(`/issue/${encodeURIComponent(issueIdOrKey)}/transitions`, {
      method: "POST",
      body: JSON.stringify({ transition }),
    }, { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken });
    this.audit("jira.transitionIssue", { issueIdOrKey, transition }, undefined, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result: undefined };
  }
}

// Jira Cloud does not have a native idempotency key, so CadenceOS enforces
// single-use confirmation tokens + idempotency keys client side and forwards
// the idempotency key as the Idempotency-Key header for traceability.

export const zod = z; // re-export for consumers building tool schemas around Jira payloads
