import { describe, it, expect } from "vitest";
import { DurableStateMachine } from "../src/state-machine";

describe("DurableStateMachine", () => {
  it("creates and retrieves checkpoints for a workflow", () => {
    const m = new DurableStateMachine();
    const cp = m.createCheckpoint({
      workflowId: "w1",
      stepName: "rfp_deconstruct",
      payload: { docId: "d1" },
    });
    expect(cp.status).toBe("pending");
    expect(cp.stepName).toBe("rfp_deconstruct");

    const list = m.getCheckpoints("w1");
    expect(list.length).toBe(1);
    expect(list[0].checkpointId).toBe(cp.checkpointId);
  });

  it("updates checkpoint status", () => {
    const m = new DurableStateMachine();
    const cp = m.createCheckpoint({
      workflowId: "w1",
      stepName: "step-a",
      payload: {},
    });
    m.updateStatus(cp.checkpointId, "in_progress");
    expect(m.getCheckpoints("w1")[0].status).toBe("in_progress");
  });

  it("approves a pending_approval checkpoint", () => {
    const m = new DurableStateMachine();
    const cp = m.createCheckpoint({
      workflowId: "w1",
      stepName: "gate",
      payload: {},
    });
    m.updateStatus(cp.checkpointId, "pending_approval");
    m.approveCheckpoint(cp.checkpointId, "actor-1");
    const updated = m.getCheckpoints("w1")[0];
    expect(updated.status).toBe("completed");
    expect(updated.approvedBy).toBe("actor-1");
    expect(updated.approvedAt).toBeDefined();
  });

  it("rolls back to a checkpoint", () => {
    const m = new DurableStateMachine();
    const c1 = m.createCheckpoint({ workflowId: "w1", stepName: "a", payload: {} });
    const c2 = m.createCheckpoint({ workflowId: "w1", stepName: "b", payload: {} });
    const c3 = m.createCheckpoint({ workflowId: "w1", stepName: "c", payload: {} });
    m.updateStatus(c1.checkpointId, "completed");
    m.updateStatus(c2.checkpointId, "completed");
    m.updateStatus(c3.checkpointId, "completed");

    m.rollbackTo(c1.checkpointId);
    const list = m.getCheckpoints("w1");
    expect(list.find((c) => c.checkpointId === c1.checkpointId)?.status).toBe("in_progress");
    expect(list.find((c) => c.checkpointId === c2.checkpointId)?.status).toBe("rolled_back");
    expect(list.find((c) => c.checkpointId === c3.checkpointId)?.status).toBe("rolled_back");
  });

  it("getPendingApprovals returns only pending_approval status", () => {
    const m = new DurableStateMachine();
    const p1 = m.createCheckpoint({ workflowId: "w1", stepName: "p1", payload: {} });
    const p2 = m.createCheckpoint({ workflowId: "w2", stepName: "p2", payload: {} });
    m.updateStatus(p1.checkpointId, "pending_approval");
    m.updateStatus(p2.checkpointId, "completed");

    const w1Approvals = m.getPendingApprovals("w1");
    expect(w1Approvals.length).toBe(1);
    expect(w1Approvals[0].checkpointId).toBe(p1.checkpointId);

    const allApprovals = m.getPendingApprovals();
    expect(allApprovals.length).toBe(1);
  });

  it("throws on unknown checkpoint operations", () => {
    const m = new DurableStateMachine();
    expect(() => m.updateStatus("unknown-id", "completed")).toThrow(/not found/);
    expect(() => m.rollbackTo("unknown-id")).toThrow(/not found/);
  });
});
