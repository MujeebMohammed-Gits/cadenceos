import { describe, it, expect, beforeEach } from "vitest";
import {
  tenantMiddleware,
  getCurrentTenant,
  clearCurrentTenant,
  assertWorkspace,
} from "../src/middleware/tenant";

describe("tenantMiddleware", () => {
  beforeEach(() => clearCurrentTenant());

  it("sets and retrieves current tenant context", () => {
    const ctx = tenantMiddleware(
      "11111111-1111-1111-1111-111111111111",
      "22222222-2222-2222-2222-222222222222"
    );
    expect(ctx.workspaceId).toBe("11111111-1111-1111-1111-111111111111");
    expect(ctx.actorId).toBe("22222222-2222-2222-2222-222222222222");
    const current = getCurrentTenant();
    expect(current?.workspaceId).toBe(ctx.workspaceId);
  });

  it("clears current tenant context", () => {
    tenantMiddleware("f47ac10b-58cc-4372-a567-0e02b2c3d479", "f47ac10b-58cc-4372-a567-0e02b2c3d480");
    clearCurrentTenant();
    expect(getCurrentTenant()).toBeNull();
  });

  it("assertWorkspace allows matching workspace", () => {
    tenantMiddleware("f47ac10b-58cc-4372-a567-0e02b2c3d479", "f47ac10b-58cc-4372-a567-0e02b2c3d480");
    expect(() => assertWorkspace("f47ac10b-58cc-4372-a567-0e02b2c3d479")).not.toThrow();
  });

  it("assertWorkspace rejects cross-tenant access", () => {
    tenantMiddleware("f47ac10b-58cc-4372-a567-0e02b2c3d479", "f47ac10b-58cc-4372-a567-0e02b2c3d480");
    expect(() => assertWorkspace("f47ac10b-58cc-4372-a567-0e02b2c3d481")).toThrow(/Cross-tenant/);
  });

  it("assertWorkspace throws with no active tenant", () => {
    expect(() => assertWorkspace("w1")).toThrow(/No active tenant/);
  });
});
