// @cadence-os/mcp-server — register-governance
//
// Domain-grouped tool registration for Module 2 (Governance, Public Sector, Compliance).
//
// Registers:
//   project_and_team_charter_generator, governance_and_compliance_auditor,
//   raid_and_decision_log_manager, stakeholder_and_comms_planner
//
// Each tool follows the shared HITL dry_run + AuditLogger contract and is
// registered via the project's `registerTool` helper so `tsc -b` heap usage
// stays bounded across the ~100-tool server.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  ProjectTeamCharterGeneratorInputSchema,
  GovernanceComplianceAuditorInputSchema,
  RaidDecisionLogManagerInputSchema,
  StakeholderCommsPlannerInputSchema,
} from "@cadence-os/mcp-core";
import {
  projectTeamCharterHandler,
  governanceComplianceAuditorHandler,
  raidDecisionLogManagerHandler,
  stakeholderCommsPlannerHandler,
  type SkillsCommercialDeps,
} from "@cadence-os/mcp-skills-commercial";
import { registerTool } from "../lib/register-tool.js";

export interface GovernanceDeps {
  server: McpServer;
  skillsCommercialDeps: SkillsCommercialDeps;
  actorId: string;
}

export function registerGovernanceTools(deps: GovernanceDeps): void {
  const { server, skillsCommercialDeps, actorId } = deps;

  // Module 2: Governance, Public Sector, Compliance
  registerTool(server,
    "project_and_team_charter_generator",
    "Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix (HITL dry_run).",
    ProjectTeamCharterGeneratorInputSchema.shape,
    async (input) => {
      const result = await projectTeamCharterHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Project and Team Charter Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "governance_and_compliance_auditor",
    "Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA (HITL dry_run).",
    GovernanceComplianceAuditorInputSchema.shape,
    async (input) => {
      const result = await governanceComplianceAuditorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Governance and Compliance Auditor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "raid_and_decision_log_manager",
    "RAID log with probability × impact scoring, mitigation playbooks and ADR list (HITL dry_run).",
    RaidDecisionLogManagerInputSchema.shape,
    async (input) => {
      const result = await raidDecisionLogManagerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "RAID and Decision Log Manager",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "stakeholder_and_comms_planner",
    "Power/Interest matrix and communication cadence plan with RACI overlap flags (HITL dry_run).",
    StakeholderCommsPlannerInputSchema.shape,
    async (input) => {
      const result = await stakeholderCommsPlannerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Stakeholder and Comms Planner",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
}
