// @cadence-os/mcp-server — register-commercial
//
// Domain-grouped tool registration for Module 1 (Commercial, Bidding & Pre-Sales)
// and Module 3 (Financials, Project Costs, Margin & Funding).
//
// Registers:
//   rfp_tender_deconstructor, compliance_and_bid_matrix_builder,
//   wbs_and_effort_estimator, sow_and_contract_generator,
//   change_request_impact_analyzer,
//   ratecard_and_resource_cost_modeler, budget_and_evm_controller,
//   funding_and_milestone_billing_planner, cost_of_delay_and_roi_calculator
//
// Each tool follows the shared HITL dry_run + AuditLogger contract and is
// registered via the project's `registerTool` helper so `tsc -b` heap usage
// stays bounded across the ~100-tool server.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  RfpTenderDeconstructorInputSchema,
  ComplianceBidMatrixInputSchema,
  WbsEffortEstimatorInputSchema,
  SowContractGeneratorInputSchema,
  ChangeRequestImpactAnalyzerInputSchema,
  RatecardResourceCostModelerInputSchema,
  BudgetEvmControllerInputSchema,
  FundingMilestoneBillingPlannerInputSchema,
  CostOfDelayRoiCalculatorInputSchema,
} from "@cadence-os/mcp-core";
import {
  rfpTenderDeconstructorHandler,
  complianceBidMatrixHandler,
  wbsEffortEstimatorHandler,
  sowContractGeneratorHandler,
  changeRequestImpactAnalyzerHandler,
  ratecardResourceCostModelerHandler,
  budgetEvmControllerHandler,
  fundingMilestoneBillingPlannerHandler,
  costOfDelayRoiCalculatorHandler,
  type SkillsCommercialDeps,
} from "@cadence-os/mcp-skills-commercial";
import { registerTool } from "../lib/register-tool.js";

export interface CommercialDeps {
  server: McpServer;
  skillsCommercialDeps: SkillsCommercialDeps;
  actorId: string;
}

export function registerCommercialTools(deps: CommercialDeps): void {
  const { server, skillsCommercialDeps, actorId } = deps;

  // Module 1: Commercial, Bidding & Pre-Sales
  registerTool(server,
    "rfp_tender_deconstructor",
    "Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text (HITL dry_run).",
    RfpTenderDeconstructorInputSchema.shape,
    async (input) => {
      const result = await rfpTenderDeconstructorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "RFP Tender Deconstructor",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "compliance_and_bid_matrix_builder",
    "Maps RFP requirements to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation (HITL dry_run).",
    ComplianceBidMatrixInputSchema.shape,
    async (input) => {
      const result = await complianceBidMatrixHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Compliance and Bid Matrix Builder",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "wbs_and_effort_estimator",
    "Bottom-up WBS with three-point PERT effort, standard deviation and P50/P85/P95 confidence intervals (HITL dry_run).",
    WbsEffortEstimatorInputSchema.shape,
    async (input) => {
      const result = await wbsEffortEstimatorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "WBS and Effort Estimator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "sow_and_contract_generator",
    "Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control (HITL dry_run).",
    SowContractGeneratorInputSchema.shape,
    async (input) => {
      const result = await sowContractGeneratorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "SOW and Contract Generator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "change_request_impact_analyzer",
    "Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost (HITL dry_run).",
    ChangeRequestImpactAnalyzerInputSchema.shape,
    async (input) => {
      const result = await changeRequestImpactAnalyzerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Change Request Impact Analyzer",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );

  // Module 3: Financials, Project Costs, Margin & Funding
  registerTool(server,
    "ratecard_and_resource_cost_modeler",
    "Blended rate, role cost model, monthly burn and gross-margin quote (HITL dry_run).",
    RatecardResourceCostModelerInputSchema.shape,
    async (input) => {
      const result = await ratecardResourceCostModelerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Ratecard and Resource Cost Modeler",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "budget_and_evm_controller",
    "Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status (HITL dry_run).",
    BudgetEvmControllerInputSchema.shape,
    async (input) => {
      const result = await budgetEvmControllerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Budget and EVM Controller",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "funding_and_milestone_billing_planner",
    "CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls (HITL dry_run).",
    FundingMilestoneBillingPlannerInputSchema.shape,
    async (input) => {
      const result = await fundingMilestoneBillingPlannerHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Funding and Milestone Billing Planner",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
  registerTool(server,
    "cost_of_delay_and_roi_calculator",
    "WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator (HITL dry_run).",
    CostOfDelayRoiCalculatorInputSchema.shape,
    async (input) => {
      const result = await costOfDelayRoiCalculatorHandler(input, { dryRun: true }, skillsCommercialDeps);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
    {
      annotations: {
        title: "Cost of Delay and ROI Calculator",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      }
    }
  );
}
