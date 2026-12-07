// @cadence-os/mcp-adapters — Asana REST v1 adapter
// https://developers.asana.com/docs/
import { z } from "zod";
import {
  BaseAdapter,
  type AuditLoggerPort,
  type CredentialProvider,
  type Fetch,
  type HitlGuard,
  type MutatingResult,
} from "./adapter-base.js";

export const AsanaUserSchema = z.object({
  gid: z.string(),
  name: z.string(),
  email: z.string().optional(),
});
export type AsanaUser = z.infer<typeof AsanaUserSchema>;

export const AsanaProjectSchema = z.object({
  gid: z.string(),
  name: z.string(),
  archived: z.boolean().optional(),
});
export type AsanaProject = z.infer<typeof AsanaProjectSchema>;

export const AsanaTaskSchema = z.object({
  gid: z.string(),
  name: z.string(),
  notes: z.string().optional(),
  completed: z.boolean().optional(),
  assignee: z.any().optional(),
  project: z.any().optional(),
});
export type AsanaTask = z.infer<typeof AsanaTaskSchema>;

export interface AsanaConfig {
  baseUrl?: string; // defaults to https://app.asana.com/api/1.0
  auth: { type: "bearer"; token: string };
  workspaceId: string;
  actorId: string;
}

export interface AsanaCreateTaskInput {
  data: {
    name: string;
    notes?: string;
    assignee?: string;
    projects?: string[];
    due_on?: string;
  };
}

export class AsanaAdapter extends BaseAdapter {
  constructor(
    config: AsanaConfig,
    deps?: { fetch?: Fetch; auditLogger?: AuditLoggerPort; credentialProvider?: CredentialProvider },
  ) {
    super({ ...config, baseUrl: config.baseUrl ?? "https://app.asana.com/api/1.0" }, deps);
  }

  protected override authHeaders(): Record<string, string> {
    const a = this.auth as { type: "bearer"; token: string };
    return { Authorization: `Bearer ${a.token}` };
  }

  async getWorkspaces(): Promise<{ gid: string; name: string }[]> {
    return this.request<{ data: { gid: string; name: string }[] }>("/workspaces").then((res) => res.data);
  }

  async getUsers(params?: { workspace?: string }): Promise<AsanaUser[]> {
    const qs = params?.workspace ? `?workspace=${encodeURIComponent(params.workspace)}` : "";
    return this.request<{ data: AsanaUser[] }>(`/users${qs}`).then((res) => res.data);
  }

  async getProjects(params?: { workspace?: string; archived?: boolean }): Promise<AsanaProject[]> {
    const qs = new URLSearchParams();
    if (params?.workspace) qs.set("workspace", params.workspace);
    if (params?.archived !== undefined) qs.set("archived", String(params.archived));
    return this.request<{ data: AsanaProject[] }>(`/projects${qs.toString() ? `?${qs}` : ""}`).then((res) => res.data);
  }

  /** Every task in a project, following Asana's next_page.offset pagination. */
  async listAllTasks(params: { project: string; limit?: number }): Promise<AsanaTask[]> {
    return this.paginatePages(async (cursor) => {
      const qs = new URLSearchParams();
      qs.set("project", params.project);
      if (params.limit) qs.set("limit", String(params.limit));
      if (cursor) qs.set("offset", String(cursor));
      const page = await this.request<{ data: AsanaTask[]; next_page?: { offset?: string } }>(
        `/tasks?${qs.toString()}`,
      );
      return { items: page.data, nextCursor: page.next_page?.offset };
    });
  }

  async getTask(taskGid: string): Promise<AsanaTask> {
    return this.request<{ data: AsanaTask }>(`/tasks/${encodeURIComponent(taskGid)}`).then((res) => res.data);
  }

  async createTask(input: AsanaCreateTaskInput, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<AsanaTask>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "create" as const, wouldAffect: { created: input.data } };
    if (write.dryRun) {
      this.audit("asana.createTask", input, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<{ data: AsanaTask }>(
      "/tasks",
      { method: "POST", body: JSON.stringify({ data: input.data }) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("asana.createTask", input, result.data, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result: result.data };
  }

  async updateTask(
    taskGid: string,
    input: { data: Record<string, unknown> },
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<AsanaTask>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "update" as const, wouldAffect: { task: taskGid, changed: input.data } };
    if (write.dryRun) {
      this.audit("asana.updateTask", { taskGid, input }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<{ data: AsanaTask }>(
      `/tasks/${encodeURIComponent(taskGid)}`,
      { method: "PUT", body: JSON.stringify({ data: input.data }) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("asana.updateTask", { taskGid, input }, result.data, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result: result.data };
  }

  async deleteTask(taskGid: string, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<{ gid: string }>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "delete" as const, wouldAffect: { removed: { task: taskGid } } };
    if (write.dryRun) {
      this.audit("asana.deleteTask", { taskGid }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    await this.request(`/tasks/${encodeURIComponent(taskGid)}`, {
      method: "DELETE",
    }, { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken });
    const result = { gid: taskGid };
    this.audit("asana.deleteTask", { taskGid }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async addComment(taskGid: string, text: string, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<{ id: string }>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "create" as const, wouldAffect: { created: { task: taskGid, text } } };
    if (write.dryRun) {
      this.audit("asana.addComment", { taskGid, text }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<{ data: { id: string } }>(
      `/tasks/${encodeURIComponent(taskGid)}/stories`,
      { method: "POST", body: JSON.stringify({ data: { text } }) },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("asana.addComment", { taskGid, text }, result.data, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result: result.data };
  }
}

// Asana has no native idempotency key for task writes, so CadenceOS enforces
// single-use confirmation tokens + idempotency keys client side and forwards
// the idempotency key as the Idempotency-Key header.

export const zod = z;
