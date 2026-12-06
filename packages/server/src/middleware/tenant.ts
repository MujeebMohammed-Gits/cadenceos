// @cadence-os/mcp-server — Multi-tenancy middleware (workspace_id row-level scoping)
import { z } from "zod";

export const TenantContextSchema = z.object({
  workspaceId: z.string().uuid(),
  actorId: z.string().uuid(),
});

export type TenantContext = z.infer<typeof TenantContextSchema>;

let currentTenant: TenantContext | null = null;

export function tenantMiddleware(
  workspaceId: string,
  actorId: string
): TenantContext {
  const parsed = TenantContextSchema.parse({ workspaceId, actorId });
  currentTenant = parsed;
  return parsed;
}

export function getCurrentTenant(): TenantContext | null {
  return currentTenant;
}

export function clearCurrentTenant(): void {
  currentTenant = null;
}

export function assertWorkspace(workspaceId: string): void {
  if (!currentTenant) {
    throw new Error("No active tenant context");
  }
  if (currentTenant.workspaceId !== workspaceId) {
    throw new Error(
      `Cross-tenant access denied: ${currentTenant.workspaceId} vs ${workspaceId}`
    );
  }
}
