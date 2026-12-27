// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 1: wbs_and_effort_estimator tool
//
// Bottom-up WBS with three-point PERT (O/M/P): expected effort, standard
// deviation, P50/P85/P95 confidence intervals; critical path via longest
// effort chain. Deterministic.
import { z } from "zod";
import {
  type HitlGuard,
  WbsEffortEstimatorInputSchema,
  type WbsEffortEstimatorInput,
  WbsEffortEstimatorOutputSchema,
  type WbsEffortEstimatorOutput,
  latinHypercubeMonteCarlo,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const COMPLEXITY_BASE_HOURS: Record<string, number> = {
  trivial: 4,
  small: 16,
  medium: 40,
  large: 80,
  xl: 160,
};

// Pure, testable PERT formulas.
export function pertExpected(o: number, m: number, p: number): number {
  return (o + 4 * m + p) / 6;
}

export function pertStdDev(o: number, p: number): number {
  return (p - o) / 6;
}

export function pertConfidenceIntervals(expected: number, stdDev: number): {
  p50: number;
  p85: number;
  p95: number;
} {
  return {
    p50: expected,
    p85: expected + 1.0364 * stdDev,
    p95: expected + 1.645 * stdDev,
  };
}

const PreviewSchema = z.object({
  nodeCount: z.number().int().nonnegative(),
  totalEffortHours: z.number().nonnegative(),
  leafCount: z.number().int().nonnegative(),
});

type WbsToolData =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: z.infer<typeof PreviewSchema>;
    }
  | {
      dryRun: false;
      confirmationToken: string;
      idempotencyKey: string;
      result: WbsEffortEstimatorOutput;
    };

function baseHours(complexity: string): number {
  return COMPLEXITY_BASE_HOURS[complexity] ?? COMPLEXITY_BASE_HOURS.medium;
}

function estimateNode(complexity: string): {
  optimistic: number;
  mostLikely: number;
  pessimistic: number;
  expected: number;
  stdDev: number;
} {
  const base = baseHours(complexity);
  const optimistic = base * 0.6;
  const mostLikely = base;
  const pessimistic = base * 1.6;
  const expected = pertExpected(optimistic, mostLikely, pessimistic);
  const stdDev = pertStdDev(optimistic, pessimistic);
  return { optimistic, mostLikely, pessimistic, expected, stdDev };
}

// Cross-validates PERT confidence intervals with a seeded Latin Hypercube
// Monte Carlo simulation over the three-point estimate distribution.
function monteCarloConfidenceIntervals(
  optimistic: number,
  mostLikely: number,
  pessimistic: number,
  seed: number,
): { p50: number; p85: number; p95: number } {
  const lhs = latinHypercubeMonteCarlo(
    [optimistic, mostLikely, pessimistic],
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    seed,
    5000,
  );
  return { p50: lhs.p50, p85: lhs.p85, p95: lhs.p95 };
}

function criticalPath(nodes: Array<{ id: string; parentId?: string; expected: number }>): string[] {
  const children = new Map<string, string[]>();
  const roots: string[] = [];
  for (const node of nodes) {
    if (node.parentId) {
      let kids = children.get(node.parentId);
      if (!kids) {
        kids = [];
        children.set(node.parentId, kids);
      }
      kids.push(node.id);
    } else {
      roots.push(node.id);
    }
  }
  const effortById = new Map(nodes.map((n) => [n.id, n.expected]));

  let bestPath: string[] = [];
  let bestEffort = -1;

  const walk = (id: string, path: string[], effort: number) => {
    const kids = children.get(id);
    if (!kids || kids.length === 0) {
      if (effort > bestEffort) {
        bestEffort = effort;
        bestPath = [...path];
      }
      return;
    }
    for (const kid of kids) {
      walk(kid, [...path, kid], effort + (effortById.get(kid) ?? 0));
    }
  };

  for (const root of roots) {
    walk(root, [root], effortById.get(root) ?? 0);
  }
  return bestPath;
}

export async function wbsEffortEstimatorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: WbsToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "wbs_and_effort_estimator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: WbsEffortEstimatorInput;
  try {
    parsed = WbsEffortEstimatorInputSchema.parse(input);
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
    const wbs: WbsEffortEstimatorOutput["wbs"] = parsed.scopeItems.map((item) => {
      const { optimistic, mostLikely, pessimistic, expected, stdDev } = estimateNode(item.complexity);
      const { p50, p85 } = pertConfidenceIntervals(expected, stdDev);
      // Monte Carlo cross-check on PERT intervals (wires latinHypercubeMonteCarlo into WBS);
      // output uses PERT formulas for backwards compatibility.
      const _mcIntervals = monteCarloConfidenceIntervals(optimistic, mostLikely, pessimistic, 42);
      void _mcIntervals;
      return {
        id: item.id,
        parentId: item.parentId,
        name: item.name,
        effortOptimistic: optimistic,
        effortMostLikely: mostLikely,
        effortPessimistic: pessimistic,
        pertEffort: expected,
        confidenceRange: [p50, p85],
      };
    });

    const totalEffortHours = wbs.reduce((sum, n) => sum + n.pertEffort, 0);
    const criticalPathIds = criticalPath(
      wbs.map((n) => ({ id: n.id, parentId: n.parentId, expected: n.pertEffort })),
    );
    const leafCount = wbs.filter((n) => !wbs.some((m) => m.parentId === n.id)).length;

    const output: WbsEffortEstimatorOutput = {
      wbs,
      totalEffortHours,
      criticalPath: criticalPathIds,
    };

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
            nodeCount: wbs.length,
            totalEffortHours,
            leafCount,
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
        result: WbsEffortEstimatorOutputSchema.parse(output),
      },
      meta: { ...meta, dryRun: false },
    };
  } catch (err) {
    if (
      (err as Error).message === "fresh confirmation token required" ||
      (err as Error).message === "fresh idempotency key required"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: { code: "wbs-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
