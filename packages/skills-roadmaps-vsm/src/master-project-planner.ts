// Fact-Forcing Gate header: see packages/skills-roadmaps-vsm/package.json
// @cadence-os/mcp-skills-roadmaps-vsm — Module 4: master_project_planner
//
// Deterministic Critical Path Method: forward pass (ES/EF), backward pass
// (LS/LF), total & free float, critical path extraction, circular-dependency
// detection, baseline-vs-actual schedule variance, and schedule compression
// (crashing / fast-tracking) scenarios.
import { z } from "zod";
import {
  type HitlGuard,
  MasterProjectPlannerInputSchema,
  type MasterProjectPlannerInput,
  MasterProjectPlannerOutputSchema,
  type MasterProjectPlannerOutput,
  pagerank,
  betweennessCentrality,
  tarjanSCC,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsRoadmapsVsmDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

interface CpmTask {
  id: string;
  name: string;
  duration: number;
  dependencies: string[];
}

interface CpmResult {
  es: Map<string, number>;
  ef: Map<string, number>;
  ls: Map<string, number>;
  lf: Map<string, number>;
  totalFloat: Map<string, number>;
  freeFloat: Map<string, number>;
  criticalPath: string[];
  projectDuration: number;
}

function cpm(tasks: CpmTask[]): CpmResult {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const outgoing = new Map(tasks.map((t) => [t.id, [] as string[]]));
  const incoming = new Map(tasks.map((t) => [t.id, 0]));

  for (const t of tasks) {
    for (const dep of t.dependencies) {
      if (byId.has(dep)) {
        outgoing.get(dep)!.push(t.id);
        incoming.set(t.id, (incoming.get(t.id) ?? 0) + 1);
      }
    }
  }

  // Cycle detection via Kahn's topological sort.
  const ready = tasks.filter((t) => (incoming.get(t.id) ?? 0) === 0).map((t) => t.id);
  const topo: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    topo.push(id);
    for (const succ of outgoing.get(id)!) {
      incoming.set(succ, (incoming.get(succ) ?? 1) - 1);
      if ((incoming.get(succ) ?? 0) === 0) ready.push(succ);
    }
  }
  if (topo.length !== tasks.length) {
    throw new Error("circular dependency detected");
  }

  // Forward pass: ES = max(EF of predecessors), EF = ES + duration.
  const es = new Map<string, number>();
  const ef = new Map<string, number>();
  for (const id of topo) {
    const t = byId.get(id)!;
    let maxPredEf = 0;
    for (const dep of t.dependencies) {
      if (byId.has(dep)) {
        maxPredEf = Math.max(maxPredEf, ef.get(dep)!);
      }
    }
    es.set(id, maxPredEf);
    ef.set(id, maxPredEf + t.duration);
  }
  const projectDuration = Math.max(0, ...Array.from(ef.values()));

  // Backward pass: LF = min(LS of successors), LS = LF - duration.
  const lf = new Map<string, number>();
  const ls = new Map<string, number>();
  for (let i = topo.length - 1; i >= 0; i--) {
    const id = topo[i];
    const t = byId.get(id)!;
    const succs = outgoing.get(id)!;
    let minSuccLs = projectDuration;
    if (succs.length > 0) {
      minSuccLs = Math.min(...succs.map((s) => ls.get(s)!));
    }
    lf.set(id, minSuccLs);
    ls.set(id, minSuccLs - t.duration);
  }

  const totalFloat = new Map<string, number>();
  const freeFloat = new Map<string, number>();
  for (const t of tasks) {
    const id = t.id;
    totalFloat.set(id, ls.get(id)! - es.get(id)!);
    const succs = outgoing.get(id)!;
    if (succs.length === 0) {
      freeFloat.set(id, projectDuration - ef.get(id)!);
    } else {
      freeFloat.set(id, Math.min(...succs.map((s) => es.get(s)!)) - ef.get(id)!);
    }
  }

  const criticalPath = topo.filter((id) => totalFloat.get(id) === 0);
  return { es, ef, ls, lf, totalFloat, freeFloat, criticalPath, projectDuration };
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function buildMasterPlan(input: MasterProjectPlannerInput): MasterProjectPlannerOutput {
  const { tasks, baseline, resourceConstraints } = input;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const cpmTasks: CpmTask[] = tasks.map((t) => ({
    id: t.id,
    name: t.name,
    duration: t.durationDays,
    dependencies: t.dependencies,
  }));

  // Graph intelligence on the task dependency graph.
  const taskIds = tasks.map((t) => t.id);
  const graphEdges: { from: string; to: string }[] = [];
  for (const t of tasks) {
    for (const dep of t.dependencies) {
      graphEdges.push({ from: dep, to: t.id });
    }
  }
  const ranks = pagerank(taskIds, graphEdges, 0.85, 50);
  const betweenness = betweennessCentrality(taskIds, graphEdges);
  const sccs = tarjanSCC(taskIds, graphEdges);

  const result = cpm(cpmTasks);

  const taskSchedule = tasks.map((t) => {
    const es = result.es.get(t.id)!;
    const ef = result.ef.get(t.id)!;
    const ls = result.ls.get(t.id)!;
    const lf = result.lf.get(t.id)!;
    const totalFloat = result.totalFloat.get(t.id)!;
    const freeFloat = result.freeFloat.get(t.id)!;
    return {
      taskId: t.id,
      es,
      ef,
      ls,
      lf,
      totalFloat,
      freeFloat,
      isCritical: totalFloat === 0,
    };
  });

  const totalFloatRecord = Object.fromEntries(taskSchedule.map((ts) => [ts.taskId, ts.totalFloat]));

  const startDate = new Date("2026-01-01T00:00:00Z");
  const resourceLeveledSchedule = tasks.map((t) => {
    const ts = taskSchedule.find((s) => s.taskId === t.id)!;
    const start = addDays(startDate, ts.es);
    const end = addDays(startDate, ts.ef);
    const resource = t.resources.length > 0 ? t.resources[0] : "unassigned";
    return { task: t.name, start: start.toISOString(), end: end.toISOString(), resource };
  });

  const baselineVariance = tasks.map((t) => {
    const baselineDays = baseline?.[t.id] ?? t.durationDays;
    const actualDays = t.durationDays;
    return { task: t.name, baselineDays, actualDays, variance: actualDays - baselineDays };
  });

  // Schedule compression: crashing (add cost to cut 1 day per critical task)
  // and fast-tracking (overlap critical-path dependency edges by 1 day).
  const compressionOptions: z.infer<
    typeof MasterProjectPlannerOutputSchema
  >["compressionOptions"] = [];
  const crashCostPerDay = 100;
  for (const taskId of result.criticalPath) {
    const t = byId.get(taskId)!;
    compressionOptions.push({
      option: `Crash ${t.name} by 1 day`,
      daysSaved: 1,
      costIncrease: t.durationDays * crashCostPerDay,
    });
  }
  for (const t of tasks) {
    for (const dep of t.dependencies) {
      if (result.criticalPath.includes(dep) && result.criticalPath.includes(t.id)) {
        const pred = byId.get(dep)!;
        compressionOptions.push({
          option: `Fast-track ${pred.name} → ${t.name}`,
          daysSaved: 1,
          costIncrease: (pred.durationDays + t.durationDays) * 25,
        });
      }
    }
  }

  // resourceConstraints accepted for profile alignment; resource leveling here
  // is the deterministic ES/EF schedule keyed to each task's primary resource.
  void resourceConstraints;
  return {
    criticalPath: result.criticalPath,
    totalFloat: totalFloatRecord,
    taskSchedule,
    resourceLeveledSchedule,
    baselineVariance,
    compressionOptions,
  };
}

export async function masterProjectPlannerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsRoadmapsVsmDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { taskCount: number; criticalPathLength: number; projectDuration: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: MasterProjectPlannerOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "master_project_planner";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: MasterProjectPlannerInput;
  try {
    parsed = MasterProjectPlannerInputSchema.parse(input);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "validation-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }

  const write = enforcer.enforce(guard);

  try {
    // Run CPM first to surface circular-dependency errors before HITL confirmation.
    const cpmTasks: CpmTask[] = parsed.tasks.map((t) => ({
      id: t.id,
      name: t.name,
      duration: t.durationDays,
      dependencies: t.dependencies,
    }));
    cpm(cpmTasks); // throws "circular dependency detected" if cyclic

    const output = MasterProjectPlannerOutputSchema.parse(buildMasterPlan(parsed));

    if (write.dryRun) {
      auditLogger.log({
        actor: actorId,
        tool,
        input: parsed,
        dryRun: true,
        workspaceId: DEFAULT_WORKSPACE_ID,
      });
      return {
        ok: true,
        data: {
          dryRun: true,
          confirmationToken: write.confirmationToken,
          idempotencyKey: write.idempotencyKey,
          preview: {
            taskCount: parsed.tasks.length,
            criticalPathLength: output.criticalPath.length,
            projectDuration: output.taskSchedule.reduce(
              (max, ts) => Math.max(max, ts.ef),
              0,
            ),
          },
        },
        meta: { ...meta, dryRun: true },
      };
    }

    auditLogger.log({
      actor: actorId,
      tool,
      input: parsed,
      output,
      dryRun: false,
      workspaceId: DEFAULT_WORKSPACE_ID,
    });

    return {
      ok: true,
      data: {
        dryRun: false,
        confirmationToken: write.confirmationToken,
        idempotencyKey: write.idempotencyKey,
        result: output,
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    if (
      (err as Error).message === "fresh confirmation token required" ||
      (err as Error).message === "fresh idempotency key required" ||
      (err as Error).message === "circular dependency detected"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: { code: "master-project-planner-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}
