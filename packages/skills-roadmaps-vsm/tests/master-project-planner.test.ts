// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — master_project_planner tests
//
// Covers CPM forward/backward pass math, circular-dependency detection,
// baseline-vs-actual variance, and HITL dry-run/confirm/replay safety.
import { describe, it, expect } from "vitest";
import { masterProjectPlannerHandler } from "../src/master-project-planner";
import { AuditLogger } from "../../server/src/security/audit-log.js";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const actorId = "cli-local";

function makeDeps(auditLogger = new AuditLogger()) {
  return { auditLogger, actorId };
}

const tasks = [
  { id: "A", name: "Design", durationDays: 3, dependencies: [], resources: ["Alice"] },
  { id: "B", name: "Build API", durationDays: 4, dependencies: ["A"], resources: ["Bob"] },
  { id: "C", name: "Build UI", durationDays: 2, dependencies: ["A"], resources: ["Carol"] },
  { id: "D", name: "Deploy", durationDays: 5, dependencies: ["B", "C"], resources: ["Bob"] },
];

describe("master_project_planner CPM math", () => {
  it("forward/backward pass computes ES/EF/LS/LF and floats correctly", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await masterProjectPlannerHandler(
      { tasks, baseline: { A: 2 }, resourceConstraints: {} },
      { dryRun: true },
      deps,
    );
    expect(preview.ok).toBe(true);
    expect(preview.data?.dryRun).toBe(true);
    expect(preview.data!.preview.taskCount).toBe(4);
    expect(preview.data!.preview.criticalPathLength).toBe(3);

    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await masterProjectPlannerHandler(
      { tasks, baseline: { A: 2 }, resourceConstraints: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);

    const schedule = result.data!.result.taskSchedule;
    const byId = Object.fromEntries(schedule.map((s) => [s.taskId, s]));

    // Forward pass: A(0,3), B(3,7), C(3,5), D(7,12)
    expect(byId["A"].es).toBe(0);
    expect(byId["A"].ef).toBe(3);
    expect(byId["B"].es).toBe(3);
    expect(byId["B"].ef).toBe(7);
    expect(byId["C"].es).toBe(3);
    expect(byId["C"].ef).toBe(5);
    expect(byId["D"].es).toBe(7);
    expect(byId["D"].ef).toBe(12);

    // Backward pass: project duration 12; A LS=0 LF=3; B LS=3 LF=7; C LS=5 LF=7; D LS=7 LF=12
    expect(byId["A"].ls).toBe(0);
    expect(byId["A"].lf).toBe(3);
    expect(byId["B"].ls).toBe(3);
    expect(byId["B"].lf).toBe(7);
    expect(byId["C"].ls).toBe(5);
    expect(byId["C"].lf).toBe(7);
    expect(byId["D"].ls).toBe(7);
    expect(byId["D"].lf).toBe(12);

    // Total float: A=0, B=0, C=2, D=0 ; Free float: A=0, B=0, C=2, D=0
    expect(byId["A"].totalFloat).toBe(0);
    expect(byId["B"].totalFloat).toBe(0);
    expect(byId["C"].totalFloat).toBe(2);
    expect(byId["D"].totalFloat).toBe(0);
    expect(byId["C"].freeFloat).toBe(2);

    // Critical path = A → B → D
    expect(result.data!.result.criticalPath).toContain("A");
    expect(result.data!.result.criticalPath).toContain("B");
    expect(result.data!.result.criticalPath).toContain("D");
    expect(result.data!.result.criticalPath).not.toContain("C");

    // Baseline variance: A actual 3 vs baseline 2 → +1
    const aVar = result.data!.result.baselineVariance.find((v) => v.task === "Design");
    expect(aVar?.variance).toBe(1);

    // Compression options produced for critical path
    expect(result.data!.result.compressionOptions.length).toBeGreaterThan(0);
    const crashA = result.data!.result.compressionOptions.find((o) => o.option.includes("Design"));
    expect(crashA?.daysSaved).toBe(1);

    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("confirmed run returns full result and audit log is chained", async () => {
    const auditLogger = new AuditLogger();
    const deps = makeDeps(auditLogger);

    const preview = await masterProjectPlannerHandler(
      { tasks, baseline: {}, resourceConstraints: {} },
      { dryRun: true },
      deps,
    );
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    const result = await masterProjectPlannerHandler(
      { tasks, baseline: {}, resourceConstraints: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(result.data?.dryRun).toBe(false);
    expect(result.data!.result.taskSchedule.length).toBe(4);
    expect(result.data!.result.criticalPath).toContain("A");
    expect(result.data!.result.taskSchedule.every((s) => s.isCritical === (s.totalFloat === 0))).toBe(true);
    expect(auditLogger.verifyChain()).toBe(true);
  });

  it("circular dependency is detected and thrown", async () => {
    const cyclic = [
      { id: "A", name: "A", durationDays: 1, dependencies: ["C"], resources: [] },
      { id: "B", name: "B", durationDays: 1, dependencies: ["A"], resources: [] },
      { id: "C", name: "C", durationDays: 1, dependencies: ["B"], resources: [] },
    ];

    // CPM runs before HITL confirmation, so even a dry run throws on cycles.
    await expect(
      masterProjectPlannerHandler(
        { tasks: cyclic, baseline: {}, resourceConstraints: {} },
        { dryRun: true },
        makeDeps(),
      ),
    ).rejects.toThrow("circular dependency detected");
  });

  it("replay throws fresh confirmation token required", async () => {
    const deps = makeDeps();
    const preview = await masterProjectPlannerHandler(
      { tasks, baseline: {}, resourceConstraints: {} },
      { dryRun: true },
      deps,
    );
    const token = preview.data!.confirmationToken;
    const key = preview.data!.idempotencyKey;

    await masterProjectPlannerHandler(
      { tasks, baseline: {}, resourceConstraints: {} },
      { dryRun: false, confirmationToken: token, idempotencyKey: key },
      deps,
    );

    await expect(
      masterProjectPlannerHandler(
        { tasks, baseline: {}, resourceConstraints: {} },
        { dryRun: false, confirmationToken: token, idempotencyKey: key },
        deps,
      ),
    ).rejects.toThrow("fresh confirmation token required");
  });

  it("invalid input returns validation-error", async () => {
    const result = await masterProjectPlannerHandler(
      { tasks: [{ id: "x", name: "x", durationDays: 0, dependencies: [], resources: [] }], baseline: {}, resourceConstraints: {} },
      { dryRun: true },
      makeDeps(),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("validation-error");
  });
});
