// @cadence-os/mcp-adapters — Azure DevOps REST v7.1 adapter
// https://learn.microsoft.com/en-us/rest/api/azure/devops/
import { z } from "zod";
import {
  BaseAdapter,
  type AuditLoggerPort,
  type CredentialProvider,
  type Fetch,
  type HitlGuard,
  type MutatingResult,
} from "./adapter-base.js";

export const AzureDevOpsProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  state: z.string().optional(),
});
export type AzureDevOpsProject = z.infer<typeof AzureDevOpsProjectSchema>;

export const AzureDevOpsWorkItemSchema = z.object({
  id: z.number(),
  rev: z.number().optional(),
  fields: z.record(z.string(), z.unknown()),
  url: z.string().optional(),
});
export type AzureDevOpsWorkItem = z.infer<typeof AzureDevOpsWorkItemSchema>;

export interface AzureDevOpsConfig {
  organization: string;
  baseUrl?: string; // defaults to https://dev.azure.com/{organization}
  auth: { type: "bearer"; token: string } | { type: "basic"; username: string; password: string }; // PAT as username or password
  workspaceId: string;
  actorId: string;
}

export interface AzureDevOpsCreateWorkItemInput {
  project: string;
  type: string; // e.g. "User Story", "Bug", "Task"
  fields: Record<string, unknown>;
}

export interface AzureDevOpsWiqlQuery {
  query: string;
}

export class AzureDevOpsAdapter extends BaseAdapter {
  constructor(
    config: AzureDevOpsConfig,
    deps?: { fetch?: Fetch; auditLogger?: AuditLoggerPort; credentialProvider?: CredentialProvider },
  ) {
    super({ ...config, baseUrl: config.baseUrl ?? `https://dev.azure.com/${config.organization}` }, deps);
  }

  protected override authHeaders(): Record<string, string> {
    // Azure DevOps accepts a PAT via Basic auth (any username, PAT as password)
    if (this.auth.type === "basic") {
      return {
        Authorization: `Basic ${Buffer.from(`${this.auth.username}:${this.auth.password}`).toString("base64")}`,
      };
    }
    if (this.auth.type === "bearer") {
      return { Authorization: `Bearer ${this.auth.token}` };
    }
    return {};
  }

  private api(path: string): string {
    const separator = path.includes("?") ? "&" : "?";
    return `${path}${separator}api-version=7.1`;
  }

  async getProjects(): Promise<AzureDevOpsProject[]> {
    const res = await this.request<{ value: AzureDevOpsProject[]; count: number }>(this.api("/_apis/projects"));
    return res.value;
  }

  async getWorkItem(id: number | string, params?: { fields?: string; expand?: string }): Promise<AzureDevOpsWorkItem> {
    const qs = new URLSearchParams();
    if (params?.fields) qs.set("fields", params.fields);
    if (params?.expand) qs.set("$expand", params.expand);
    return this.request<AzureDevOpsWorkItem>(this.api(`/_apis/wit/workitems/${id}`) + (qs.toString() ? `&${qs}` : ""));
  }

  async getWorkItems(ids: (number | string)[], params?: { fields?: string }): Promise<AzureDevOpsWorkItem[]> {
    if (ids.length === 0) return [];
    const qs = new URLSearchParams();
    qs.set("ids", ids.join(","));
    if (params?.fields) qs.set("fields", params.fields);
    const res = await this.request<{ value: AzureDevOpsWorkItem[]; count: number }>(
      this.api(`/_apis/wit/workitems`) + `&${qs}`,
    );
    return res.value;
  }

  async createWorkItem(
    input: AzureDevOpsCreateWorkItemInput,
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<AzureDevOpsWorkItem>> {
    const write = this.guardWrite(guard);
    const preview = {
      operation: "create" as const,
      wouldAffect: { created: { project: input.project, type: input.type, fields: input.fields } },
    };
    if (write.dryRun) {
      this.audit("azure-devops.createWorkItem", input, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const operations = Object.entries(input.fields).map(([op, value]) => ({ op: "add", path: `/fields/${op}`, value }));
    const result = await this.request<AzureDevOpsWorkItem>(
      this.api(`/_apis/wit/workitems/${input.type}`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json-patch+json" },
        body: JSON.stringify(operations),
      },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("azure-devops.createWorkItem", input, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async updateWorkItem(
    id: number | string,
    operations: { op: string; path: string; value?: unknown }[],
    guard: HitlGuard = { dryRun: true },
  ): Promise<MutatingResult<AzureDevOpsWorkItem>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "update" as const, wouldAffect: { workItem: id, operations } };
    if (write.dryRun) {
      this.audit("azure-devops.updateWorkItem", { id, operations }, undefined, {
        dryRun: true,
        workspaceId: this.workspaceId,
      });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    const result = await this.request<AzureDevOpsWorkItem>(
      this.api(`/_apis/wit/workitems/${id}`),
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json-patch+json" },
        body: JSON.stringify(operations),
      },
      { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken },
    );
    this.audit("azure-devops.updateWorkItem", { id, operations }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async deleteWorkItem(id: number | string, guard: HitlGuard = { dryRun: true }): Promise<MutatingResult<{ id: string }>> {
    const write = this.guardWrite(guard);
    const preview = { operation: "delete" as const, wouldAffect: { removed: { workItem: id } } };
    if (write.dryRun) {
      this.audit("azure-devops.deleteWorkItem", { id }, undefined, { dryRun: true, workspaceId: this.workspaceId });
      return { dryRun: true, confirmationToken: write.confirmationToken, idempotencyKey: write.idempotencyKey, preview };
    }
    await this.request(this.api(`/_apis/wit/workitems/${id}`), {
      method: "DELETE",
    }, { idempotencyKey: write.idempotencyKey, confirmationToken: write.confirmationToken });
    const result = { id: String(id) };
    this.audit("azure-devops.deleteWorkItem", { id }, result, {
      dryRun: false,
      confirmationToken: write.confirmationToken,
      idempotencyKey: write.idempotencyKey,
      workspaceId: this.workspaceId,
    });
    return { dryRun: false, result };
  }

  async queryByWiql(input: AzureDevOpsWiqlQuery): Promise<{ workItems: { id: number }[]; queryType: string }> {
    return this.request<{ workItems: { id: number }[]; queryType: string }>(
      this.api("/_apis/wit/wiql"),
      { method: "POST", body: JSON.stringify(input) },
    );
  }

  /** Run a WIQL query and hydrate the referenced work items. */
  async queryWorkItems(query: string, fields?: string): Promise<AzureDevOpsWorkItem[]> {
    const { workItems } = await this.queryByWiql({ query });
    return this.getWorkItems(workItems.map((wi) => wi.id), fields ? { fields } : undefined);
  }
}

// Azure DevOps does not expose client-side idempotency keys for work items,
// so CadenceOS enforces single-use confirmation tokens + idempotency keys
// client side and forwards the idempotency key as the Idempotency-Key header.

export const zod = z;
