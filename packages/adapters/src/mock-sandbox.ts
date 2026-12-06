// @cadence-os/mcp-adapters — In-memory mock sandbox provider (deterministic tests, zero-config demos)
import { z } from "zod";

export const MockRecordSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type MockRecord = z.infer<typeof MockRecordSchema>;

export interface MockAdapterConfig {
  workspaceId: string;
  autoId?: boolean;
}

export class MockSandboxProvider {
  private store: Map<string, Map<string, MockRecord>> = new Map();
  private config: MockAdapterConfig;

  constructor(config: MockAdapterConfig) {
    this.config = config;
  }

  private collection(type: string): Map<string, MockRecord> {
    let coll = this.store.get(type);
    if (!coll) {
      coll = new Map();
      this.store.set(type, coll);
    }
    return coll;
  }

  create(type: string, data: Record<string, unknown>): MockRecord {
    const id = this.config.autoId ? crypto.randomUUID() : (data.id as string);
    const now = new Date().toISOString();
    const record: MockRecord = {
      id,
      type,
      data,
      createdAt: now,
      updatedAt: now,
    };
    this.collection(type).set(id, record);
    return record;
  }

  read(type: string, id: string): MockRecord | null {
    return this.collection(type).get(id) ?? null;
  }

  list(type: string): MockRecord[] {
    return Array.from(this.collection(type).values());
  }

  update(type: string, id: string, data: Record<string, unknown>): MockRecord | null {
    const existing = this.collection(type).get(id);
    if (!existing) return null;
    const updated: MockRecord = {
      ...existing,
      data: { ...existing.data, ...data },
      updatedAt: new Date().toISOString(),
    };
    this.collection(type).set(id, updated);
    return updated;
  }

  delete(type: string, id: string): boolean {
    return this.collection(type).delete(id);
  }

  clear(type?: string): void {
    if (type) {
      this.store.delete(type);
    } else {
      this.store.clear();
    }
  }
}
