import { describe, it, expect } from "vitest";
import { MockSandboxProvider } from "../src/mock-sandbox";

describe("MockSandboxProvider", () => {
  it("create, read, update, delete lifecycle", () => {
    const p = new MockSandboxProvider({ workspaceId: "w1", autoId: true });
    const created = p.create("issue", { title: "Fix bug" });
    expect(created.id).toBeDefined();
    expect(created.data.title).toBe("Fix bug");
    expect(created.type).toBe("issue");

    const read = p.read("issue", created.id);
    expect(read).not.toBeNull();
    expect(read?.data.title).toBe("Fix bug");

    const updated = p.update("issue", created.id, { title: "Fix bug v2" });
    expect(updated?.data.title).toBe("Fix bug v2");
    expect(updated?.updatedAt >= updated?.createdAt).toBe(true);

    const deleted = p.delete("issue", created.id);
    expect(deleted).toBe(true);
    expect(p.read("issue", created.id)).toBeNull();
  });

  it("list returns all records of a type", () => {
    const p = new MockSandboxProvider({ workspaceId: "w1" });
    p.create("sprint", { id: "s1", name: "Sprint 1" });
    p.create("sprint", { id: "s2", name: "Sprint 2" });
    p.create("issue", { id: "i1", title: "Issue 1" });
    expect(p.list("sprint").length).toBe(2);
    expect(p.list("issue").length).toBe(1);
  });

  it("read of missing record returns null", () => {
    const p = new MockSandboxProvider({ workspaceId: "w1" });
    expect(p.read("issue", "nonexistent")).toBeNull();
  });

  it("update of missing record returns null", () => {
    const p = new MockSandboxProvider({ workspaceId: "w1" });
    expect(p.update("issue", "nonexistent", {})).toBeNull();
  });

  it("clear removes a type or all types", () => {
    const p = new MockSandboxProvider({ workspaceId: "w1" });
    p.create("issue", { id: "i1" });
    p.create("sprint", { id: "s1" });
    p.clear("issue");
    expect(p.list("issue").length).toBe(0);
    expect(p.list("sprint").length).toBe(1);
    p.clear();
    expect(p.list("sprint").length).toBe(0);
  });
});
