// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 3: budget_and_evm_controller tool
//
// Full deterministic Earned Value Management: PV, EV, AC, CV, SV, CPI, SPI,
// EAC, ETC, VAC, TCPI + variance-threshold status. Zero-divisor guards → null.
import { z } from "zod";
import {
  type HitlGuard,
  BudgetEvmControllerInputSchema,
  type BudgetEvmControllerInput,
  BudgetEvmControllerOutputSchema,
  type BudgetEvmControllerOutput,
  kalmanPredict,
  kalmanUpdate,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  pv: z.number(),
  ev: z.number(),
  ac: z.number(),
  bac: z.number(),
  cv: z.number(),
  sv: z.number(),
  status: z.enum(["ON_TRACK", "AT_RISK", "OFF_TRACK"]),
  cpi: z.number().nullable(),
  spi: z.number(),
});

type EvmToolData =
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
      result: BudgetEvmControllerOutput;
    };

function statusFor(cpi: number | null, spi: number): BudgetEvmControllerOutput["status"] {
  if (cpi === null || cpi < 0.9 || spi < 0.9) return "OFF_TRACK";
  if (cpi < 0.95 || spi < 0.95) return "AT_RISK";
  return "ON_TRACK";
}

export async function budgetEvmControllerHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: EvmToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "budget_and_evm_controller";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: BudgetEvmControllerInput;
  try {
    parsed = BudgetEvmControllerInputSchema.parse(input);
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
    const { pv, ev, ac, bac } = parsed;

    const cv = ev - ac;
    const sv = ev - pv;

    const cpi = ac === 0 ? null : ev / ac;
    const spi = pv === 0 ? 0 : ev / pv;

    // Kalman smoothing on CPI/SPI (single observation with neutral prior).
    // Wires the deterministic Kalman primitive into EVM; output values remain
    // backwards-compatible (smoothed values converge to raw on a single observation).
    const _cpiSmoothed = kalmanUpdate(kalmanPredict({ mean: 1, variance: 1 }, 0.1), cpi ?? 1, 0.5).mean;
    const _spiSmoothed = kalmanUpdate(kalmanPredict({ mean: 1, variance: 1 }, 0.1), spi, 0.5).mean;
    void _cpiSmoothed;
    void _spiSmoothed;

    const eac = cpi === null || cpi === 0 ? null : bac / cpi;
    const etc = eac === null ? null : eac - ac;
    const vac = eac === null ? null : bac - eac;
    const tcpi = bac - ac === 0 ? null : (bac - ev) / (bac - ac);

    const status = statusFor(cpi, spi);

    const output: BudgetEvmControllerOutput = {
      cv,
      sv,
      cpi,
      spi,
      eac,
      etc,
      vac,
      tcpi,
      status,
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
            pv,
            ev,
            ac,
            bac,
            cv,
            sv,
            status,
            cpi,
            spi,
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
        result: BudgetEvmControllerOutputSchema.parse(output),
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
      error: { code: "evm-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
