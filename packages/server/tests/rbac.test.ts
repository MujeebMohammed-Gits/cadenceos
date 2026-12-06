import { describe, it, expect } from "vitest";
import { authorize } from "../src/rbac";

const ownerCtx = { actorId: "a1", role: "owner" as const, workspaceId: "w1" };
const adminCtx = { actorId: "a2", role: "admin" as const, workspaceId: "w1" };
const editorCtx = { actorId: "a3", role: "editor" as const, workspaceId: "w1" };
const viewerCtx = { actorId: "a4", role: "viewer" as const, workspaceId: "w1" };

describe("authorize", () => {
  it("allows viewer for read-only tools", () => {
    const r = authorize("rfp_tender_deconstructor", viewerCtx);
    expect(r.allowed).toBe(true);
    expect(r.requiredRole).toBe("viewer");
  });

  it("allows owner for admin tools", () => {
    const r = authorize("sow_and_contract_generator", ownerCtx);
    expect(r.allowed).toBe(true);
    expect(r.requiredRole).toBe("admin");
  });

  it("allows admin for admin tools", () => {
    const r = authorize("sow_and_contract_generator", adminCtx);
    expect(r.allowed).toBe(true);
  });

  it("denies editor for admin tools", () => {
    const r = authorize("sow_and_contract_generator", editorCtx);
    expect(r.allowed).toBe(false);
    expect(r.requiredRole).toBe("admin");
    expect(r.reason).toContain("insufficient");
  });

  it("denies viewer for admin tools", () => {
    const r = authorize("sow_and_contract_generator", viewerCtx);
    expect(r.allowed).toBe(false);
    expect(r.requiredRole).toBe("admin");
  });

  it("defaults unknown tools to viewer role", () => {
    const r = authorize("unknown_tool", viewerCtx);
    expect(r.allowed).toBe(true);
    expect(r.requiredRole).toBe("viewer");
  });
});
