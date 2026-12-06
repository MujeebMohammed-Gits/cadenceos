// @cadence-os/mcp-harness — Durable checkpointed state machine
import { z } from "zod";

export const CheckpointSchema = z.object({
  checkpointId: z.string().uuid(),
  workflowId: z.string().uuid(),
  stepName: z.string(),
  status: z.enum(["pending", "in_progress", "completed", "rolled_back", "pending_approval"]),
  payload: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
  approvedBy: z.string().optional(),
  approvedAt: z.string().datetime().optional(),
});

export type Checkpoint = z.infer<typeof CheckpointSchema>;

export class DurableStateMachine {
  private checkpoints: Map<string, Checkpoint[]> = new Map();

  createCheckpoint(params: {
    workflowId: string;
    stepName: string;
    payload: Record<string, unknown>;
  }): Checkpoint {
    const checkpoint: Checkpoint = {
      checkpointId: crypto.randomUUID(),
      workflowId: params.workflowId,
      stepName: params.stepName,
      status: "pending",
      payload: params.payload,
      createdAt: new Date().toISOString(),
    };
    const list = this.checkpoints.get(params.workflowId) ?? [];
    list.push(checkpoint);
    this.checkpoints.set(params.workflowId, list);
    return checkpoint;
  }

  updateStatus(checkpointId: string, status: Checkpoint["status"]): void {
    for (const [workflowId, list] of this.checkpoints) {
      const idx = list.findIndex((c) => c.checkpointId === checkpointId);
      if (idx !== -1) {
        list[idx] = { ...list[idx], status };
        this.checkpoints.set(workflowId, list);
        return;
      }
    }
    throw new Error(`Checkpoint not found: ${checkpointId}`);
  }

  approveCheckpoint(checkpointId: string, actorId: string): void {
    for (const [workflowId, list] of this.checkpoints) {
      const idx = list.findIndex((c) => c.checkpointId === checkpointId);
      if (idx !== -1) {
        list[idx] = {
          ...list[idx],
          status: "completed",
          approvedBy: actorId,
          approvedAt: new Date().toISOString(),
        };
        this.checkpoints.set(workflowId, list);
        return;
      }
    }
    throw new Error(`Checkpoint not found: ${checkpointId}`);
  }

  rollbackTo(checkpointId: string): void {
    let found = false;
    for (const [workflowId, list] of this.checkpoints) {
      const idx = list.findIndex((c) => c.checkpointId === checkpointId);
      if (idx !== -1) {
        found = true;
        for (let i = idx + 1; i < list.length; i++) {
          list[i] = { ...list[i], status: "rolled_back" };
        }
        list[idx] = { ...list[idx], status: "in_progress" };
        this.checkpoints.set(workflowId, list);
        break;
      }
    }
    if (!found) throw new Error(`Checkpoint not found: ${checkpointId}`);
  }

  getCheckpoints(workflowId: string): Checkpoint[] {
    return this.checkpoints.get(workflowId) ?? [];
  }

  getPendingApprovals(workflowId?: string): Checkpoint[] {
    const result: Checkpoint[] = [];
    for (const [wid, list] of this.checkpoints) {
      if (workflowId && wid !== workflowId) continue;
      for (const c of list) {
        if (c.status === "pending_approval") result.push(c);
      }
    }
    return result;
  }
}
