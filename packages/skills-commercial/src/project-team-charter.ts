// Fact-Forcing Gate header: see packages/skills-commercial/package.json (same facts:
// Phase 5 user instruction, stdio + vitest callers, @cadence-os/mcp-core/zod schemas).
// @cadence-os/mcp-skills-commercial — Module 2: project_and_team_charter_generator tool
//
// Charter, PRINCE2 PID, RACI/DACI matrix, Team Topology, working agreements,
// escalation matrix. Sector-tailored where sector is present.
import { z } from "zod";
import {
  type HitlGuard,
  ProjectTeamCharterGeneratorInputSchema,
  type ProjectTeamCharterGeneratorInput,
  ProjectTeamCharterGeneratorOutputSchema,
  type ProjectTeamCharterGeneratorOutput,
  RaciEntrySchema,
  type RaciEntry,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsCommercialDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

const PreviewSchema = z.object({
  activityCount: z.number().int().nonnegative(),
  stakeholderCount: z.number().int().nonnegative(),
  methodology: z.string(),
  sector: z.string(),
});

type CharterToolData =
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
      result: ProjectTeamCharterGeneratorOutput;
    };

function topologyFor(methodology: string, preference?: string): string {
  if (preference) return preference;
  switch (methodology) {
    case "scrum":
      return "Two-pizza squads (6–9 people) with product owner, scrum master, and cross-functional delivery team.";
    case "kanban":
      return "Flow-based team with service delivery manager and request/fulfilment roles; WIP-limited columns.";
    case "prince2":
      return "PRINCE2 team structure: project board (executive, senior user, senior supplier), project manager, team managers.";
    case "msp":
      return "MSP programme structure: programme manager, business change manager, technical lead, tranche managers.";
    case "safe":
      return "SAFe ART: release train engineer, product management, system architect/engineering, business owners.";
    default:
      return "Cross-functional delivery squad with clear RACI accountabilities and escalation path.";
  }
}

function raciFor(methodology: string): RaciEntry[] {
  const base: RaciEntry[] = [
    { activity: "Define requirements", roles: { productOwner: "A", businessAnalyst: "R", stakeholder: "C", deliveryTeam: "I" } },
    { activity: "Design solution", roles: { architect: "A", businessAnalyst: "R", deliveryTeam: "C", productOwner: "I" } },
    { activity: "Build & test", roles: { deliveryTeam: "A", developer: "R", tester: "R", productOwner: "C" } },
    { activity: "Release to production", roles: { releaseManager: "A", devOps: "R", productOwner: "C", deliveryTeam: "I" } },
  ];
  if (methodology === "prince2") {
    base.push({
      activity: "Stage boundary review",
      roles: { projectBoard: "A", projectManager: "R", teamManager: "C", executive: "I" },
    });
  }
  if (methodology === "msp") {
    base.push({
      activity: "Tranche benefits realisation",
      roles: { programmeManager: "A", businessChangeManager: "R", projectManager: "C", benefitOwner: "I" },
    });
  }
  return base;
}

function escalationMatrix(sector?: string): string[] {
  const common = [
    "L1: Delivery team blocker → Scrum Master / Team Lead (same day).",
    "L2: Cross-team dependency or scope risk → Product Manager / Project Manager (2 business days).",
    "L3: Budget, vendor, or governance decision → Executive Sponsor / Programme Manager (5 business days).",
  ];
  if (sector === "public_gds") {
    common.push("L4: GDS Service Standard / gate escalation → Digital, Data and Technology profession lead.");
  }
  return common;
}

export async function projectTeamCharterHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsCommercialDeps,
): Promise<{
  ok: boolean;
  data?: CharterToolData;
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "project_and_team_charter_generator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ProjectTeamCharterGeneratorInput;
  try {
    parsed = ProjectTeamCharterGeneratorInputSchema.parse(input);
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
    const raci = raciFor(parsed.methodology);
    const topology = topologyFor(parsed.methodology, parsed.teamTopologyPreference);
    const escalation = escalationMatrix(parsed.sector);

    const charter = [
      `# Project & Team Charter — ${parsed.project.name}`,
      "",
      `**Project ID:** ${parsed.project.id}`,
      `**Sponsor:** ${parsed.project.sponsor}`,
      `**Sector:** ${parsed.sector}`,
      `**Methodology:** ${parsed.methodology}`,
      "",
      "## Purpose",
      parsed.project.description,
      "",
      "## Team Topology",
      topology,
      "",
      "## Stakeholders",
      ...parsed.stakeholders.map((s) => `- ${s.name} (${s.role}) — influence ${s.influence}/5, interest ${s.interest}/5`),
      "",
      "## RACI / DACI Matrix",
      ...raci.map((r) => `- ${r.activity}: ${Object.entries(r.roles).map(([role, letter]) => `${role}=${letter}`).join(", ")}`),
      "",
      "## Working Agreements",
      "- Daily standup; blockers raised within 24 hours.",
      "- Definition of done agreed per tranche/sprint.",
      "- All changes through change control (Section 10 of SOW).",
      "- Retrospective every two weeks; actions owned and dated.",
      "",
      "## Escalation Matrix",
      ...escalation,
      "",
    ].join("\n");

    const pid =
      parsed.methodology === "prince2"
        ? [
            `# PRINCE2 Project Initiation Document — ${parsed.project.name}`,
            "",
            `**Project ID:** ${parsed.project.id}  **Sponsor:** ${parsed.project.sponsor}`,
            "",
            "## 1. Project definition", parsed.project.description,
            "",
            "## 2. Approach", topology,
            "",
            "## 3. Organization", ...raci.map((r) => `- ${r.activity}: ${JSON.stringify(r.roles)}`),
            "",
            "## 4. Plans", "Stage plan per PRINCE2 stage boundary; tolerances agreed at initiation.",
            "",
            "## 5. Controls", "Highlight reports at each stage boundary; exception reports on tolerance breach.",
            "",
          ].join("\n")
        : undefined;

    const output: ProjectTeamCharterGeneratorOutput = {
      charter,
      pid,
      raci,
      teamTopology: topology,
      workingAgreements: [
        "Daily standup; blockers raised within 24 hours.",
        "Definition of done agreed per tranche/sprint.",
        "All changes through change control.",
        "Retrospective every two weeks; actions owned and dated.",
      ],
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
            activityCount: raci.length,
            stakeholderCount: parsed.stakeholders.length,
            methodology: parsed.methodology,
            sector: parsed.sector,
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
        result: ProjectTeamCharterGeneratorOutputSchema.parse(output),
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
      error: { code: "charter-error", message: err instanceof Error ? err.message : String(err) },
      meta,
    };
  }
}

export { SkillsCommercialDeps };
