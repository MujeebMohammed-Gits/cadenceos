import { describe, it, expect } from "vitest";
import { ReflectionLoop } from "../src/reflection";

describe("ReflectionLoop", () => {
  it("succeeds on first valid attempt", async () => {
    const loop = new ReflectionLoop(3);
    const result = await loop.run(
      async () => ({ value: 42 }),
      (output) => (output as { value: number }).value === 42 ? { ok: true } : { ok: false, error: "wrong value" }
    );
    expect(result.success).toBe(true);
    expect(result.attempts).toBe(1);
    expect(result.escalated).toBe(false);
    expect((result.finalOutput as { value: number }).value).toBe(42);
  });

  it("retries and eventually succeeds", async () => {
    let calls = 0;
    const loop = new ReflectionLoop(3);
    const result = await loop.run(
      async () => {
        calls++;
        if (calls < 3) return { value: 0 };
        return { value: 42 };
      },
      (output) => (output as { value: number }).value === 42 ? { ok: true } : { ok: false, error: "not ready" }
    );
    expect(result.success).toBe(true);
    expect(result.attempts).toBe(3);
    expect(result.corrections.length).toBe(2);
  });

  it("escalates after max attempts", async () => {
    const loop = new ReflectionLoop(2);
    const result = await loop.run(
      async () => ({ value: 0 }),
      (output) => (output as { value: number }).value === 42 ? { ok: true } : { ok: false, error: "never matches" }
    );
    expect(result.success).toBe(false);
    expect(result.attempts).toBe(2);
    expect(result.escalated).toBe(true);
    expect(result.corrections.length).toBe(2);
  });
});
