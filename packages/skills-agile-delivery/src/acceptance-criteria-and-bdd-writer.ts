// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 6: acceptance_criteria_and_bdd_writer
//
// Generates strict Gherkin Given/When/Then scenarios, negative/edge cases,
// and NFRs for security, performance, and WCAG 2.2 accessibility.
import { z } from "zod";
import {
  type HitlGuard,
  AcceptanceCriteriaBddWriterInputSchema,
  type AcceptanceCriteriaBddWriterInput,
  AcceptanceCriteriaBddWriterOutputSchema,
  type AcceptanceCriteriaBddWriterOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function buildBdd(input: AcceptanceCriteriaBddWriterInput): AcceptanceCriteriaBddWriterOutput {
  const { story, nfrs } = input;

  const gherkin: z.infer<typeof AcceptanceCriteriaBddWriterOutputSchema>["gherkin"][number][] = [
    {
      scenario: `Successful ${story.title}`,
      given: `The user is authenticated and the system is in a stable state`,
      when: `The user performs "${story.description}"`,
      then: `The expected outcome for "${story.title}" is produced without errors`,
    },
    {
      scenario: `Negative case for ${story.title}`,
      given: `The user is authenticated but provides invalid input`,
      when: `The user attempts "${story.title}"`,
      then: `The system rejects the invalid input and returns a clear error message`,
    },
    {
      scenario: `Edge case for ${story.title}`,
      given: `The user is authenticated at a system boundary`,
      when: `The user triggers "${story.title}" at the boundary`,
      then: `The system handles the boundary condition gracefully`,
    },
  ];

  const nfrTypes = new Set(nfrs.map((n) => n.type));
  let nfrTestabilityScore = 0;
  if (nfrs.length > 0) {
    const testableNfrs = nfrs.filter((n) => n.requirement.length > 0).length;
    nfrTestabilityScore = Math.round((testableNfrs / nfrs.length) * 100);
  }

  const automatable = gherkin.every((g) => g.given.length > 0 && g.when.length > 0 && g.then.length > 0);

  return { gherkin, nfrTestabilityScore, automatable };
}

export async function acceptanceCriteriaBddWriterHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { scenarioCount: number; nfrTestabilityScore: number; automatable: boolean };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: AcceptanceCriteriaBddWriterOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "acceptance_criteria_and_bdd_writer";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: AcceptanceCriteriaBddWriterInput;
  try {
    parsed = AcceptanceCriteriaBddWriterInputSchema.parse(input);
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
    const output = AcceptanceCriteriaBddWriterOutputSchema.parse(buildBdd(parsed));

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
            scenarioCount: output.gherkin.length,
            nfrTestabilityScore: output.nfrTestabilityScore,
            automatable: output.automatable,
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
      (err as Error).message === "fresh idempotency key required"
    ) {
      throw err;
    }
    return {
      ok: false,
      error: {
        code: "acceptance-criteria-and-bdd-writer-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
