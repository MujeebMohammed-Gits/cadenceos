// @cadence-os/mcp-rag — EpisodicMemoryStore tests
import { describe, it, expect } from "vitest";
import { EpisodicMemoryStore } from "../src/episodic-memory/store";

describe("EpisodicMemoryStore", () => {
  it("stores a decision and returns memoryId + retrievableQuery", async () => {
    const s = new EpisodicMemoryStore();
    const out = await s.storeDecision(
      { title: "Adopt Scrum", rationale: "faster cadence", stakeholders: ["alice", "bob"], sprint: "S3", projectId: "p1" },
      "ws-1",
    );
    expect(out.stored).toBe(true);
    expect(out.memoryId).toBeDefined();
    expect(out.retrievableQuery).toContain("Adopt Scrum");
  });

  it("retrieves recency-weighted (newer first) scoped to workspace/project/sprint", async () => {
    const s = new EpisodicMemoryStore();
    await s.storeDecision({ title: "old", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, "ws-1");
    await s.storeDecision({ title: "new", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, "ws-1");
    const res = await s.retrieve("rationale", { workspaceId: "ws-1", projectId: "p1", sprint: "S1" });
    expect(res.length).toBe(2);
    expect(res[0].title).toBe("new");
  });

  it("cross-sprint links by shared stakeholders/project", async () => {
    const s = new EpisodicMemoryStore();
    await s.storeDecision({ title: "d1", rationale: "r", stakeholders: ["alice"], sprint: "S1", projectId: "p1" }, "ws-1");
    const out = await s.storeDecision({ title: "d2", rationale: "r", stakeholders: ["alice"], sprint: "S2", projectId: "p1" }, "ws-1");
    expect(out.crossSprintLinks).toContain("d1");
  });

  it("missing sprint stored without sprint scoping", async () => {
    const s = new EpisodicMemoryStore();
    const out = await s.storeDecision({ title: "d", rationale: "r", stakeholders: ["alice"], sprint: undefined, projectId: "p1" }, "ws-1");
    expect(out.stored).toBe(true);
    const res = await s.retrieve("r", { workspaceId: "ws-1", projectId: "p1" });
    expect(res.length).toBe(1);
  });
});
