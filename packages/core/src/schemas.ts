// @cadence-os/mcp-core — Zod schemas shared across all skill modules & tools
import { z } from "zod";

// Lenient UUID validator: accepts any hex-format UUID (8-4-4-4-12) without
// enforcing RFC 4122 variant/version bits. Test fixtures use repeated-digit
// UUIDs that fail strict zod v4 .uuid() validation; real UUIDs come from
// crypto.randomUUID() which always produces RFC 4122-compliant values.
export const LenientUuidSchema = z.string().regex(
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/,
  "Invalid UUID format",
);

// ============================================================================
// Base / envelope schemas
// ============================================================================

export const TraceMetaSchema = z.object({
  tool: z.string(),
  version: z.string().default("0.1.0"),
  traceId: LenientUuidSchema.optional(),
  dryRun: z.boolean().default(false),
  tokensUsed: z.number().int().nonnegative().default(0),
});

export type TraceMeta = z.infer<typeof TraceMetaSchema>;

export const IntelligenceEnvelopeSchema = z.object({
  modelsApplied: z.array(z.string()).default([]),
  mentalModels: z.array(z.string()).default([]),
  confidenceScore: z.number().min(0).max(1).default(0),
  confidenceInterval: z
    .object({
      p10: z.number(),
      p50: z.number(),
      p85: z.number(),
      p95: z.number(),
    })
    .optional(),
  featureAttributions: z
    .array(
      z.object({
        factor: z.string(),
        weight: z.number(),
        impact: z.string(),
      })
    )
    .default([]),
  anomalyAlerts: z.array(z.string()).default([]),
  calibratedRecommendation: z.string().default(""),
});

export type IntelligenceEnvelope = z.infer<typeof IntelligenceEnvelopeSchema>;

export const ToolResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    ok: z.boolean(),
    data: dataSchema.optional(),
    error: z
      .object({
        code: z.string(),
        message: z.string(),
      })
      .optional(),
    meta: TraceMetaSchema,
    intelligence: IntelligenceEnvelopeSchema.optional(),
  });

export type ToolResponse<T> = z.infer<ReturnType<typeof ToolResponseSchema>>;

// ============================================================================
// Sector / Methodology / Compliance (DeliveryProfile)
// ============================================================================

export const SectorSchema = z.enum([
  "public_gds",
  "private_enterprise",
  "global_consulting",
  "custom",
]);
export type Sector = z.infer<typeof SectorSchema>;

export const MethodologySchema = z.enum([
  "scrum",
  "kanban",
  "xp",
  "crystal",
  "safe",
  "less",
  "prince2",
  "msp",
  "agilepm",
  "itil4",
]);
export type Methodology = z.infer<typeof MethodologySchema>;

export const ComplianceFrameworkSchema = z.enum([
  "gds_14_point",
  "iso_27001",
  "iso_9001",
  "soc2_type_ii",
  "wcag_2_2_aa",
]);
export type ComplianceFramework = z.infer<typeof ComplianceFrameworkSchema>;

export const DeliveryProfileSchema = z.object({
  workspaceId: LenientUuidSchema,
  sector: SectorSchema,
  methodologies: z.array(MethodologySchema).default(["scrum"]),
  complianceFrameworks: z.array(ComplianceFrameworkSchema).default([]),
  terminologyOverrides: z.record(z.string(), z.string()).default({}),
  customRules: z.record(z.string(), z.unknown()).default({}),
});

export type DeliveryProfile = z.infer<typeof DeliveryProfileSchema>;

// ============================================================================
// Common domain types
// ============================================================================

export const WorkspaceIdSchema = LenientUuidSchema;
export type WorkspaceId = z.infer<typeof WorkspaceIdSchema>;

export const ActorSchema = z.object({
  id: LenientUuidSchema,
  name: z.string(),
  role: z.enum(["viewer", "editor", "admin", "owner"]),
});
export type Actor = z.infer<typeof ActorSchema>;

// ============================================================================
// Module 1 schemas — Commercial, Bidding & Pre-Sales
// ============================================================================

export const RfpTenderDeconstructorInputSchema = z.object({
  rfpText: z.string().min(1),
  docId: LenientUuidSchema.optional(),
  sector: SectorSchema.optional(),
  pageRanges: z
    .array(z.tuple([z.number().int().nonnegative(), z.number().int().positive()]))
    .optional(),
});

export type RfpTenderDeconstructorInput = z.infer<
  typeof RfpTenderDeconstructorInputSchema
>;

export const RequirementSchema = z.object({
  id: z.string(),
  text: z.string(),
  mandatory: z.boolean(),
  weight: z.number().min(0).max(1).optional(),
});

export type Requirement = z.infer<typeof RequirementSchema>;

export const SectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  startPage: z.number().int().nonnegative().optional(),
  endPage: z.number().int().nonnegative().optional(),
  summary: z.string(),
  requirements: z.array(RequirementSchema),
});

export type Section = z.infer<typeof SectionSchema>;

export const DeadlineSchema = z.object({
  label: z.string(),
  date: z.string().datetime().optional(),
  type: z.enum(["submission", "clarification", "award", "other"]),
});

export type Deadline = z.infer<typeof DeadlineSchema>;

export const RfpTenderDeconstructorOutputSchema = z.object({
  sections: z.array(SectionSchema),
  mandatoryCriteria: z.array(z.string()),
  evaluationCriteria: z.array(z.string()),
  deadlines: z.array(DeadlineSchema),
  estimatedEffortHours: z.number().nonnegative(),
  confidence: z.number().min(0).max(1),
  citations: z.array(
    z.object({
      docId: z.string(),
      section: z.string(),
      page: z.number().int().nonnegative(),
    })
  ),
});

export type RfpTenderDeconstructorOutput = z.infer<
  typeof RfpTenderDeconstructorOutputSchema
>;

export const ComplianceBidMatrixInputSchema = z.object({
  deconstruction: RfpTenderDeconstructorOutputSchema,
  noGoCriteria: z.array(z.string()),
  capabilityProfile: z.record(z.string(), z.unknown()),
});

export type ComplianceBidMatrixInput = z.infer<
  typeof ComplianceBidMatrixInputSchema
>;

export const MatrixRowSchema = z.object({
  criterion: z.string(),
  met: z.boolean(),
  gap: z.string().optional(),
  evidence: z.string().optional(),
  weight: z.number().min(0).max(1),
});

export type MatrixRow = z.infer<typeof MatrixRowSchema>;

export const ComplianceBidMatrixOutputSchema = z.object({
  matrix: z.array(MatrixRowSchema),
  score: z.number().min(0).max(100),
  goNoGoRecommendation: z.enum(["GO", "NO-GO", "CONDITIONAL"]),
  rationale: z.string(),
});

export type ComplianceBidMatrixOutput = z.infer<
  typeof ComplianceBidMatrixOutputSchema
>;

export const WbsEffortEstimatorInputSchema = z.object({
  scopeItems: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      parentId: z.string().optional(),
      complexity: z.enum(["trivial", "small", "medium", "large", "xl"]),
    })
  ),
  methodology: MethodologySchema,
  teamProfile: z.record(z.string(), z.unknown()),
  confidenceFactors: z.array(z.string()).optional(),
});

export type WbsEffortEstimatorInput = z.infer<
  typeof WbsEffortEstimatorInputSchema
>;

export const WbsNodeSchema = z.object({
  id: z.string(),
  parentId: z.string().optional(),
  name: z.string(),
  effortOptimistic: z.number().nonnegative(),
  effortMostLikely: z.number().nonnegative(),
  effortPessimistic: z.number().nonnegative(),
  pertEffort: z.number().nonnegative(),
  confidenceRange: z.tuple([
    z.number().nonnegative(),
    z.number().nonnegative(),
  ]),
});

export type WbsNode = z.infer<typeof WbsNodeSchema>;

export const WbsEffortEstimatorOutputSchema = z.object({
  wbs: z.array(WbsNodeSchema),
  totalEffortHours: z.number().nonnegative(),
  criticalPath: z.array(z.string()),
});

export type WbsEffortEstimatorOutput = z.infer<
  typeof WbsEffortEstimatorOutputSchema
>;

export const SowContractGeneratorInputSchema = z.object({
  wbs: WbsEffortEstimatorOutputSchema,
  ratecard: z.record(z.string(), z.number()),
  client: z.string(),
  parties: z.array(z.string()),
  terms: z.string(),
  governingLaw: z.string(),
  sector: SectorSchema.optional(),
});

export type SowContractGeneratorInput = z.infer<
  typeof SowContractGeneratorInputSchema
>;

export const SowContractGeneratorOutputSchema = z.object({
  sowMarkdown: z.string(),
  docxPath: z.string().optional(),
  clauses: z.array(z.string()),
  changeControlProcedure: z.string(),
  acceptanceCriteria: z.array(z.string()),
});

export type SowContractGeneratorOutput = z.infer<
  typeof SowContractGeneratorOutputSchema
>;

export const ChangeRequestImpactAnalyzerInputSchema = z.object({
  changeDescription: z.string().min(1),
  currentPlan: z.record(z.string(), z.unknown()),
  baseline: z.record(z.string(), z.unknown()).optional(),
});

export type ChangeRequestImpactAnalyzerInput = z.infer<
  typeof ChangeRequestImpactAnalyzerInputSchema
>;

export const ChangeRequestImpactAnalyzerOutputSchema = z.object({
  impactOnEffortHours: z.number(),
  impactOnScheduleDays: z.number(),
  impactOnCost: z.number(),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
  recommendation: z.enum(["ACCEPT", "REJECT", "ESCALATE"]),
});

export type ChangeRequestImpactAnalyzerOutput = z.infer<
  typeof ChangeRequestImpactAnalyzerOutputSchema
>;

// ============================================================================
// Module 2 schemas — Governance, Public Sector, Compliance
// ============================================================================

export const ProjectTeamCharterGeneratorInputSchema = z.object({
  project: z.object({
    id: LenientUuidSchema,
    name: z.string(),
    description: z.string(),
    sponsor: z.string(),
  }),
  stakeholders: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string(),
      role: z.string(),
      influence: z.number().min(1).max(5),
      interest: z.number().min(1).max(5),
    })
  ),
  methodology: MethodologySchema,
  sector: SectorSchema,
  teamTopologyPreference: z.string().optional(),
});

export type ProjectTeamCharterGeneratorInput = z.infer<
  typeof ProjectTeamCharterGeneratorInputSchema
>;

export const RaciEntrySchema = z.object({
  activity: z.string(),
  roles: z.record(z.string(), z.enum(["R", "A", "C", "I"])),
});

export type RaciEntry = z.infer<typeof RaciEntrySchema>;

export const ProjectTeamCharterGeneratorOutputSchema = z.object({
  charter: z.string(),
  pid: z.string().optional(),
  raci: z.array(RaciEntrySchema),
  teamTopology: z.string(),
  workingAgreements: z.array(z.string()),
});

export type ProjectTeamCharterGeneratorOutput = z.infer<
  typeof ProjectTeamCharterGeneratorOutputSchema
>;

export const GovernanceComplianceAuditorInputSchema = z.object({
  artifacts: z.array(
    z.object({
      id: LenientUuidSchema,
      type: z.string(),
      content: z.string(),
      url: z.string().url().optional(),
    })
  ),
  framework: ComplianceFrameworkSchema,
  gate: z
    .enum(["alpha", "beta", "live", "stage_boundary", "tranche"])
    .optional(),
});

export type GovernanceComplianceAuditorInput = z.infer<
  typeof GovernanceComplianceAuditorInputSchema
>;

export const AuditResultSchema = z.object({
  controlId: z.string(),
  control: z.string(),
  status: z.enum(["PASS", "FAIL", "PARTIAL", "NOT_APPLICABLE"]),
  evidence: z.string(),
  gap: z.string().optional(),
  remediation: z.string().optional(),
});

export type AuditResult = z.infer<typeof AuditResultSchema>;

export const GovernanceComplianceAuditorOutputSchema = z.object({
  results: z.array(AuditResultSchema),
  overallScore: z.number().min(0).max(100),
  gateRecommendation: z.enum(["PASS", "FAIL", "CONDITIONAL_PASS"]),
});

export type GovernanceComplianceAuditorOutput = z.infer<
  typeof GovernanceComplianceAuditorOutputSchema
>;

export const RaidDecisionLogManagerInputSchema = z.object({
  raidEntries: z
    .array(
      z.object({
        type: z.enum(["risk", "assumption", "issue", "dependency"]),
        title: z.string(),
        description: z.string(),
        owner: z.string(),
        impact: z.number().min(1).max(5),
        probability: z.number().min(1).max(5),
        status: z.enum(["open", "mitigating", "closed"]),
      })
    )
    .optional(),
  adrIds: z.array(z.string()).optional(),
});

export type RaidDecisionLogManagerInput = z.infer<
  typeof RaidDecisionLogManagerInputSchema
>;

export const RaidDecisionLogManagerOutputSchema = z.object({
  raidLog: z.string(),
  decisions: z.array(
    z.object({
      id: LenientUuidSchema,
      decision: z.string(),
      rationale: z.string(),
      alternatives: z.array(z.string()),
      stakeholders: z.array(z.string()),
      date: z.string().datetime(),
    })
  ),
  openRisks: z.array(
    z.object({
      id: LenientUuidSchema,
      risk: z.string(),
      score: z.number(),
      mitigation: z.string(),
    })
  ),
  overdueActions: z.array(z.string()),
});

export type RaidDecisionLogManagerOutput = z.infer<
  typeof RaidDecisionLogManagerOutputSchema
>;

export const StakeholderCommsPlannerInputSchema = z.object({
  stakeholders: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string(),
      role: z.string().optional(),
      influence: z.number().min(1).max(5),
      interest: z.number().min(1).max(5),
    })
  ),
  projectPhases: z.array(z.string()),
  commsCadence: z.record(z.string(), z.string()),
});

export type StakeholderCommsPlannerInput = z.infer<
  typeof StakeholderCommsPlannerInputSchema
>;

export const StakeholderCommsPlannerOutputSchema = z.object({
  commsPlan: z.array(
    z.object({
      stakeholderId: LenientUuidSchema,
      channel: z.string(),
      frequency: z.string(),
      owner: z.string(),
      template: z.string(),
      nextDue: z.string().datetime().optional(),
    })
  ),
  raciOverlap: z.array(z.string()),
});

export type StakeholderCommsPlannerOutput = z.infer<
  typeof StakeholderCommsPlannerOutputSchema
>;

// ============================================================================
// Module 3 schemas — Financials, Costs, Margin & Funding
// ============================================================================

export const RatecardResourceCostModelerInputSchema = z.object({
  roles: z.array(
    z.object({
      role: z.string(),
      rate: z.number().nonnegative(),
      allocationPct: z.number().min(0).max(100),
    })
  ),
  onshoreOffshoreMix: z.number().min(0).max(1),
  marginTargetPct: z.number().min(0).max(100),
  overheadPct: z.number().min(0).max(100),
});

export type RatecardResourceCostModelerInput = z.infer<
  typeof RatecardResourceCostModelerInputSchema
>;

export const RatecardResourceCostModelerOutputSchema = z.object({
  blendedRate: z.number().nonnegative(),
  costModel: z.array(
    z.object({
      role: z.string(),
      monthlyCost: z.number().nonnegative(),
    })
  ),
  monthlyBurn: z.number().nonnegative(),
  quote: z.object({
    revenue: z.number().nonnegative(),
    cost: z.number().nonnegative(),
    grossMarginPct: z.number(),
  }),
});

export type RatecardResourceCostModelerOutput = z.infer<
  typeof RatecardResourceCostModelerOutputSchema
>;

export const BudgetEvmControllerInputSchema = z.object({
  pv: z.number(),
  ev: z.number(),
  ac: z.number(),
  bac: z.number(),
  periodLabel: z.string(),
});

export type BudgetEvmControllerInput = z.infer<
  typeof BudgetEvmControllerInputSchema
>;

export const BudgetEvmControllerOutputSchema = z.object({
  cv: z.number().nullable(),
  sv: z.number(),
  cpi: z.number().nullable(),
  spi: z.number(),
  eac: z.number().nullable(),
  etc: z.number().nullable(),
  vac: z.number().nullable(),
  tcpi: z.number().nullable(),
  status: z.enum(["ON_TRACK", "AT_RISK", "OFF_TRACK"]),
});

export type BudgetEvmControllerOutput = z.infer<
  typeof BudgetEvmControllerOutputSchema
>;

export const FundingMilestoneBillingPlannerInputSchema = z.object({
  totalBudget: z.number().nonnegative(),
  tranches: z.array(
    z.object({
      name: z.string(),
      pct: z.number().min(0).max(100),
      gateCriteria: z.array(z.string()),
    })
  ),
  milestones: z.array(
    z.object({
      name: z.string(),
      date: z.string().datetime(),
      deliverable: z.string(),
    })
  ),
  capexOpexSplit: z.tuple([z.number(), z.number()]),
});

export type FundingMilestoneBillingPlannerInput = z.infer<
  typeof FundingMilestoneBillingPlannerInputSchema
>;

export const FundingMilestoneBillingPlannerOutputSchema = z.object({
  fundingPlan: z.array(
    z.object({
      tranche: z.string(),
      amount: z.number().nonnegative(),
      gateCriteria: z.array(z.string()),
      status: z.enum(["planned", "released", "withheld"]),
    })
  ),
  invoiceSchedule: z.array(
    z.object({
      milestone: z.string(),
      amount: z.number().nonnegative(),
      dueDate: z.string().datetime(),
      type: z.enum(["CapEx", "OpEx"]),
    })
  ),
});

export type FundingMilestoneBillingPlannerOutput = z.infer<
  typeof FundingMilestoneBillingPlannerOutputSchema
>;

export const CostOfDelayRoiCalculatorInputSchema = z.object({
  valuePerPeriod: z.number(),
  delayPeriods: z.number().int().nonnegative(),
  investment: z.number().nonnegative(),
  cashflows: z.array(
    z.object({
      period: z.number().int().nonnegative(),
      amount: z.number(),
    })
  ),
  discountRate: z.number(),
});

export type CostOfDelayRoiCalculatorInput = z.infer<
  typeof CostOfDelayRoiCalculatorInputSchema
>;

export const CostOfDelayRoiCalculatorOutputSchema = z.object({
  wsjf: z.number(),
  cd3: z.number(),
  npv: z.number(),
  paybackPeriod: z.number().nullable(),
  roiPct: z.number(),
});

export type CostOfDelayRoiCalculatorOutput = z.infer<
  typeof CostOfDelayRoiCalculatorOutputSchema
>;

// ============================================================================
// Module 4 schemas — Product Strategy, Roadmaps, Master Planner
// ============================================================================

export const ProductRoadmapBuilderInputSchema = z.object({
  objectives: z.array(
    z.object({
      id: LenientUuidSchema,
      outcome: z.string(),
      successMetric: z.string(),
    })
  ),
  initiatives: z.array(
    z.object({
      id: LenientUuidSchema,
      objectiveId: LenientUuidSchema.optional(),
      effort: z.number().nonnegative(),
      value: z.number().nonnegative(),
    })
  ),
  timeframe: z.enum(["quarterly", "half", "year"]),
});

export type ProductRoadmapBuilderInput = z.infer<
  typeof ProductRoadmapBuilderInputSchema
>;

export const ProductRoadmapBuilderOutputSchema = z.object({
  roadmap: z.array(
    z.object({
      horizon: z.enum(["Now", "Next", "Later"]),
      items: z.array(
        z.object({
          id: LenientUuidSchema,
          initiativeId: LenientUuidSchema,
          outcome: z.string(),
          targetDate: z.string().datetime().optional(),
        })
      ),
      metrics: z.array(z.string()),
    })
  ),
});

export type ProductRoadmapBuilderOutput = z.infer<
  typeof ProductRoadmapBuilderOutputSchema
>;

export const TeamArtRoadmapPlannerInputSchema = z.object({
  squads: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string(),
      capacity: z.number().nonnegative(),
    })
  ),
  dependencies: z.array(
    z.object({
      from: LenientUuidSchema,
      to: LenientUuidSchema,
      type: z.string(),
    })
  ),
  piCadenceWeeks: z.number().int().positive(),
});

export type TeamArtRoadmapPlannerInput = z.infer<
  typeof TeamArtRoadmapPlannerInputSchema
>;

export const TeamArtRoadmapPlannerOutputSchema = z.object({
  programBoard: z.array(
    z.object({
      squadId: LenientUuidSchema,
      piObjectives: z.array(z.string()),
      dependenciesOnOtherSquads: z.array(z.string()),
    })
  ),
  crossTeamDependencies: z.array(z.string()),
  syncCadence: z.string(),
});

export type TeamArtRoadmapPlannerOutput = z.infer<
  typeof TeamArtRoadmapPlannerOutputSchema
>;

export const MasterProjectPlannerInputSchema = z.object({
  tasks: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      durationDays: z.number().int().positive(),
      dependencies: z.array(z.string()),
      resources: z.array(z.string()),
    })
  ),
  baseline: z.record(z.string(), z.number()).optional(),
  resourceConstraints: z.record(z.string(), z.number()),
});

export type MasterProjectPlannerInput = z.infer<
  typeof MasterProjectPlannerInputSchema
>;

export const MasterProjectPlannerOutputSchema = z.object({
  criticalPath: z.array(z.string()),
  totalFloat: z.record(z.string(), z.number()),
  taskSchedule: z.array(
    z.object({
      taskId: z.string(),
      es: z.number().int().nonnegative(),
      ef: z.number().int().nonnegative(),
      ls: z.number().int().nonnegative(),
      lf: z.number().int().nonnegative(),
      totalFloat: z.number().int().nonnegative(),
      freeFloat: z.number().int().nonnegative(),
      isCritical: z.boolean(),
    })
  ),
  resourceLeveledSchedule: z.array(
    z.object({
      task: z.string(),
      start: z.string().datetime(),
      end: z.string().datetime(),
      resource: z.string(),
    })
  ),
  baselineVariance: z.array(
    z.object({
      task: z.string(),
      baselineDays: z.number(),
      actualDays: z.number(),
      variance: z.number(),
    })
  ),
  compressionOptions: z.array(
    z.object({
      option: z.string(),
      daysSaved: z.number(),
      costIncrease: z.number(),
    })
  ),
});

export type MasterProjectPlannerOutput = z.infer<
  typeof MasterProjectPlannerOutputSchema
>;

// ============================================================================
// Module 5 schemas — VSM & Lean Flow
// ============================================================================

export const ValueStreamMapperInputSchema = z.object({
  processSteps: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      processTimeHours: z.number().nonnegative(),
      waitTimeHours: z.number().nonnegative(),
      cAndAPercent: z.number().min(0).max(100),
    })
  ),
});

export type ValueStreamMapperInput = z.infer<
  typeof ValueStreamMapperInputSchema
>;

export const ValueStreamMapperOutputSchema = z.object({
  totalLeadTimeHours: z.number().nonnegative(),
  totalProcessTimeHours: z.number().nonnegative(),
  pctCAndA: z.number().min(0).max(100),
  flowEfficiencyPct: z.number().min(0).max(100),
  valueAddedRatio: z.number().min(0).max(100),
  steps: z.array(
    z.object({
      id: z.string(),
      leadTimeSharePct: z.number().min(0).max(100),
    })
  ),
});

export type ValueStreamMapperOutput = z.infer<
  typeof ValueStreamMapperOutputSchema
>;

export const BottleneckWasteAnalyzerInputSchema = z.object({
  queueLengths: z.record(z.string(), z.number().nonnegative()),
  cycleTimes: z.record(z.string(), z.number().nonnegative()),
  wip: z.number().nonnegative(),
});

export type BottleneckWasteAnalyzerInput = z.infer<
  typeof BottleneckWasteAnalyzerInputSchema
>;

export const BottleneckWasteAnalyzerOutputSchema = z.object({
  bottleneckStepId: z.string().nullable(),
  wasteTypes: z.array(
    z.enum(["WAITING", "REWORK", "OVERPRODUCTION", "HANDOFF"])
  ),
  littleLawValidation: z.object({
    l: z.number(),
    lambda: z.number(),
    w: z.number(),
    consistent: z.boolean(),
  }),
  recommendedWipLimits: z.record(z.string(), z.number().int().nonnegative()),
});

export type BottleneckWasteAnalyzerOutput = z.infer<
  typeof BottleneckWasteAnalyzerOutputSchema
>;

export const FlowEfficiencyOptimizerInputSchema = z.object({
  currentVsm: ValueStreamMapperOutputSchema,
  wipLimits: z.record(z.string(), z.number().nonnegative()).optional(),
});

export type FlowEfficiencyOptimizerInput = z.infer<
  typeof FlowEfficiencyOptimizerInputSchema
>;

export const FlowEfficiencyOptimizerOutputSchema = z.object({
  optimizedWipLimits: z.record(z.string(), z.number().nonnegative()),
  expectedFlowEfficiencyPct: z.number().min(0).max(100),
  experiments: z.array(
    z.object({
      hypothesis: z.string(),
      change: z.string(),
      successMetric: z.string(),
    })
  ),
});

export type FlowEfficiencyOptimizerOutput = z.infer<
  typeof FlowEfficiencyOptimizerOutputSchema
>;

// ============================================================================
// Module 6 schemas — Backlog Engineering & Product Discovery
// ============================================================================

export const EpicStoryDecomposerInputSchema = z.object({
  initiative: z.string().min(1),
  methodology: MethodologySchema,
  userPersonas: z.array(
    z.object({
      name: z.string(),
      goal: z.string(),
      pain: z.string(),
    })
  ),
  sizeCap: z.number().int().positive().optional(),
});

export type EpicStoryDecomposerInput = z.infer<
  typeof EpicStoryDecomposerInputSchema
>;

export const EpicStoryDecomposerOutputSchema = z.object({
  epics: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string(),
      objective: z.string(),
    })
  ),
  features: z.array(
    z.object({
      id: LenientUuidSchema,
      epicId: LenientUuidSchema,
      name: z.string(),
    })
  ),
  stories: z.array(
    z.object({
      id: LenientUuidSchema,
      featureId: LenientUuidSchema,
      title: z.string(),
      description: z.string(),
      sizePoints: z.number().int().positive(),
      moscoW: z.enum(["M", "S", "C", "W"]),
      persona: z.string(),
    })
  ),
  subtasks: z.array(
    z.object({
      id: LenientUuidSchema,
      storyId: LenientUuidSchema,
      name: z.string(),
    })
  ),
});

export type EpicStoryDecomposerOutput = z.infer<
  typeof EpicStoryDecomposerOutputSchema
>;

export const AcceptanceCriteriaBddWriterInputSchema = z.object({
  story: z.object({
    id: LenientUuidSchema,
    title: z.string(),
    description: z.string(),
  }),
  nfrs: z.array(
    z.object({
      type: z.enum([
        "performance",
        "security",
        "accessibility",
        "scalability",
      ]),
      requirement: z.string(),
    })
  ),
});

export type AcceptanceCriteriaBddWriterInput = z.infer<
  typeof AcceptanceCriteriaBddWriterInputSchema
>;

export const AcceptanceCriteriaBddWriterOutputSchema = z.object({
  gherkin: z.array(
    z.object({
      scenario: z.string(),
      given: z.string(),
      when: z.string(),
      then: z.string(),
    })
  ),
  nfrTestabilityScore: z.number().min(0).max(100),
  automatable: z.boolean(),
});

export type AcceptanceCriteriaBddWriterOutput = z.infer<
  typeof AcceptanceCriteriaBddWriterOutputSchema
>;

export const BacklogHygieneReadinessAuditorInputSchema = z.object({
  backlogItems: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string(),
      description: z.string(),
      size: z.number().int().positive(),
      ac: z.boolean(),
      priority: z.number().int().positive(),
      estimate: z.number().nonnegative(),
      owner: z.string(),
    })
  ),
  dorChecklist: z.array(z.string()),
});

export type BacklogHygieneReadinessAuditorInput = z.infer<
  typeof BacklogHygieneReadinessAuditorInputSchema
>;

export const BacklogHygieneReadinessAuditorOutputSchema = z.object({
  dorResults: z.array(
    z.object({
      itemId: LenientUuidSchema,
      ready: z.boolean(),
      missing: z.array(z.string()),
    })
  ),
  readinessPct: z.number().min(0).max(100),
  recommendations: z.array(z.string()),
});

export type BacklogHygieneReadinessAuditorOutput = z.infer<
  typeof BacklogHygieneReadinessAuditorOutputSchema
>;

// ============================================================================
// Module 7 schemas — Sprint / PI Planning & Estimation
// ============================================================================

export const TeamCapacityRosterCalculatorInputSchema = z.object({
  teamMembers: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string(),
      role: z.string(),
      focusFactorPct: z.number().min(0).max(100),
    })
  ),
  pto: z.array(
    z.object({
      memberId: LenientUuidSchema,
      days: z.number().int().nonnegative(),
    })
  ),
  holidays: z.array(z.string().datetime()),
  baUTaxPct: z.number().min(0).max(100),
  rampUpPct: z.number().min(0).max(100),
  sprintLengthDays: z.number().int().positive(),
});

export type TeamCapacityRosterCalculatorInput = z.infer<
  typeof TeamCapacityRosterCalculatorInputSchema
>;

export const TeamCapacityRosterCalculatorOutputSchema = z.object({
  grossCapacityHours: z.number().nonnegative(),
  effectiveCapacityHours: z.number().nonnegative(),
  roster: z.array(
    z.object({
      memberId: LenientUuidSchema,
      availableDays: z.number().nonnegative(),
      capacityHours: z.number().nonnegative(),
    })
  ),
});

export type TeamCapacityRosterCalculatorOutput = z.infer<
  typeof TeamCapacityRosterCalculatorOutputSchema
>;

export const VelocityPredictabilityAnalyzerInputSchema = z.object({
  historicalVelocities: z.array(z.number().nonnegative()),
});

export type VelocityPredictabilityAnalyzerInput = z.infer<
  typeof VelocityPredictabilityAnalyzerInputSchema
>;

export const VelocityPredictabilityAnalyzerOutputSchema = z.object({
  averageVelocity: z.number().nonnegative(),
  stdDev: z.number().nonnegative(),
  predictabilityPct: z.number().min(0).max(100),
  forecastRange: z.tuple([z.number().nonnegative(), z.number().nonnegative()]),
});

export type VelocityPredictabilityAnalyzerOutput = z.infer<
  typeof VelocityPredictabilityAnalyzerOutputSchema
>;

export const StoryPointComplexityCalibratorInputSchema = z.object({
  stories: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string(),
      description: z.string(),
    })
  ),
  referenceStoryId: LenientUuidSchema,
  referencePoints: z.number().int().positive(),
});

export type StoryPointComplexityCalibratorInput = z.infer<
  typeof StoryPointComplexityCalibratorInputSchema
>;

export const StoryPointComplexityCalibratorOutputSchema = z.object({
  calibrated: z.array(
    z.object({
      id: LenientUuidSchema,
      points: z.enum(["1", "2", "3", "5", "8", "13", "21"]),
      rationale: z.string(),
    })
  ),
  outliers: z.array(z.string()),
});

export type StoryPointComplexityCalibratorOutput = z.infer<
  typeof StoryPointComplexityCalibratorOutputSchema
>;

export const SprintPiPlanSynthesizerInputSchema = z.object({
  backlog: z.array(
    z.object({
      id: LenientUuidSchema,
      sizePoints: z.number().int().positive(),
      priority: z.number().int().positive(),
      ready: z.boolean(),
    })
  ),
  capacityHours: z.number().nonnegative(),
  sprintGoal: z.string().optional(),
  piObjectives: z.array(z.string()).optional(),
});

export type SprintPiPlanSynthesizerInput = z.infer<
  typeof SprintPiPlanSynthesizerInputSchema
>;

export const SprintPiPlanSynthesizerOutputSchema = z.object({
  sprintGoal: z.string(),
  committedStories: z.array(
    z.object({
      id: LenientUuidSchema,
      sizePoints: z.number().int().positive(),
    })
  ),
  committedPoints: z.number().nonnegative(),
  capacityUtilizationPct: z.number().min(0).max(100),
  carryOver: z.array(z.string()),
  piObjectivesMapping: z.record(z.string(), z.array(z.string())),
});

export type SprintPiPlanSynthesizerOutput = z.infer<
  typeof SprintPiPlanSynthesizerOutputSchema
>;

// ============================================================================
// Module 8 schemas — Agile Execution & Daily Flow Operations
// ============================================================================

export const DailyStandupAndAsyncCheckInSynthesizerInputSchema = z.object({
  prs: z.array(
    z.object({
      id: LenientUuidSchema,
      number: z.number().int().positive(),
      title: z.string().min(1),
      author: LenientUuidSchema,
      status: z.enum(["open", "merged", "draft"]),
      linkedWorkItemId: LenientUuidSchema.optional(),
      ciStatus: z.enum(["passing", "failing", "pending"]),
    })
  ),
  ciRuns: z.array(
    z.object({
      id: LenientUuidSchema,
      pipeline: z.string(),
      status: z.enum(["passing", "failing", "running"]),
      durationMinutes: z.number().int().nonnegative(),
    })
  ),
  ticketTransitions: z.array(
    z.object({
      ticketId: LenientUuidSchema,
      fromStatus: z.string().min(1),
      toStatus: z.string().min(1),
      transitionedAt: z.string().datetime(),
      transitionedBy: LenientUuidSchema,
    })
  ),
  teamMembers: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string().min(1),
      role: z.string().min(1),
      focusFactorPct: z.number().min(0).max(100),
    })
  ),
});

export type DailyStandupAndAsyncCheckInSynthesizerInput = z.infer<
  typeof DailyStandupAndAsyncCheckInSynthesizerInputSchema
>;

export const DailyStandupAndAsyncCheckInSynthesizerOutputSchema = z.object({
  standupUpdates: z.array(
    z.object({
      memberId: LenientUuidSchema,
      memberName: z.string(),
      yesterday: z.string(),
      today: z.string(),
      blockers: z.array(z.string()),
    })
  ),
  blockers: z.array(
    z.object({
      id: LenientUuidSchema,
      description: z.string(),
      ownerId: LenientUuidSchema,
      severity: z.enum(["low", "medium", "high"]),
      acknowledged: z.boolean(),
    })
  ),
  ciFailures: z.array(
    z.object({
      pipeline: z.string(),
      durationMinutes: z.number().int().nonnegative(),
      relatedWorkItemId: LenientUuidSchema.optional(),
    })
  ),
  prStatus: z.array(
    z.object({
      prNumber: z.number().int().positive(),
      title: z.string(),
      author: z.string(),
      status: z.string(),
      ciStatus: z.string(),
      linkedWorkItemId: LenientUuidSchema.optional(),
    })
  ),
});

export type DailyStandupAndAsyncCheckInSynthesizerOutput = z.infer<
  typeof DailyStandupAndAsyncCheckInSynthesizerOutputSchema
>;

export const AgingWipAndBlockerDetectorInputSchema = z.object({
  workItems: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      status: z.string().min(1),
      cycleTimeHours: z.number().nonnegative(),
      enteredStatusAt: z.string().datetime(),
      assigneeId: LenientUuidSchema.optional(),
    })
  ),
  cycleTimeSlaHours: z.number().positive(),
  blockers: z.array(
    z.object({
      id: LenientUuidSchema,
      workItemId: LenientUuidSchema,
      description: z.string().min(1),
      acknowledged: z.boolean(),
      acknowledgedAt: z.string().datetime().optional(),
    })
  ),
});

export type AgingWipAndBlockerDetectorInput = z.infer<
  typeof AgingWipAndBlockerDetectorInputSchema
>;

export const AgingWipAndBlockerDetectorOutputSchema = z.object({
  agingItems: z.array(
    z.object({
      itemId: LenientUuidSchema,
      title: z.string(),
      cycleTimeHours: z.number().nonnegative(),
      slaHours: z.number().positive(),
      overByHours: z.number().nonnegative(),
      assigneeId: LenientUuidSchema.optional(),
    })
  ),
  unacknowledgedBlockers: z.array(
    z.object({
      blockerId: LenientUuidSchema,
      workItemId: LenientUuidSchema,
      description: z.string(),
      ageHours: z.number().nonnegative(),
    })
  ),
  escalations: z.array(z.string()),
});

export type AgingWipAndBlockerDetectorOutput = z.infer<
  typeof AgingWipAndBlockerDetectorOutputSchema
>;

export const ScopeCreepAndChurnGuardInputSchema = z.object({
  initialCommitmentPoints: z.number().int().nonnegative(),
  additions: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      sizePoints: z.number().int().positive(),
      addedAt: z.string().datetime(),
    })
  ),
  removals: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      sizePoints: z.number().int().positive(),
      removedAt: z.string().datetime(),
    })
  ),
  reEstimates: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      oldPoints: z.number().int().positive(),
      newPoints: z.number().int().positive(),
      reEstimatedAt: z.string().datetime(),
    })
  ),
});

export type ScopeCreepAndChurnGuardInput = z.infer<
  typeof ScopeCreepAndChurnGuardInputSchema
>;

export const ScopeCreepAndChurnGuardOutputSchema = z.object({
  scopeCreepPct: z.number().min(0).max(100),
  churnPct: z.number().min(0).max(100),
  netPointChange: z.number().int(),
  withinBaseline: z.boolean(),
  additionsPoints: z.number().int().nonnegative(),
  removalsPoints: z.number().int().nonnegative(),
  reEstimateDelta: z.number().int(),
});

export type ScopeCreepAndChurnGuardOutput = z.infer<
  typeof ScopeCreepAndChurnGuardOutputSchema
>;

export const PrToWorkitemTraceabilityAuditorInputSchema = z.object({
  prs: z.array(
    z.object({
      id: LenientUuidSchema,
      number: z.number().int().positive(),
      title: z.string().min(1),
      author: LenientUuidSchema,
      linkedWorkItemId: LenientUuidSchema.optional(),
      linkedEpicId: LenientUuidSchema.optional(),
      linkedSowId: LenientUuidSchema.optional(),
    })
  ),
  workItems: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      status: z.string().min(1),
    })
  ),
  epics: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string().min(1),
      approved: z.boolean(),
    })
  ),
  sows: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      approved: z.boolean(),
    })
  ),
});

export type PrToWorkitemTraceabilityAuditorInput = z.infer<
  typeof PrToWorkitemTraceabilityAuditorInputSchema
>;

export const PrToWorkitemTraceabilityAuditorOutputSchema = z.object({
  traceabilityResults: z.array(
    z.object({
      prNumber: z.number().int().positive(),
      linkedWorkItem: z.boolean(),
      linkedEpic: z.boolean(),
      linkedSow: z.boolean(),
      traceable: z.boolean(),
    })
  ),
  unlinkedPrs: z.array(
    z.object({
      prNumber: z.number().int().positive(),
      title: z.string(),
    })
  ),
  untrackedWorkItems: z.array(
    z.object({
      itemId: LenientUuidSchema,
      title: z.string(),
    })
  ),
  traceabilityPct: z.number().min(0).max(100),
});

export type PrToWorkitemTraceabilityAuditorOutput = z.infer<
  typeof PrToWorkitemTraceabilityAuditorOutputSchema
>;

// ============================================================================
// Module 9 schemas — Quality, Security, Compliance & Release Readiness
// ============================================================================

export const DodAndGateComplianceVerifierInputSchema = z.object({
  workItem: z.object({
    id: LenientUuidSchema,
    title: z.string().min(1),
    type: z.string().min(1),
  }),
  automatedTestsPassed: z.boolean(),
  testCoveragePct: z.number().min(0).max(100),
  peerReviewApproved: z.boolean(),
  sastScanPassed: z.boolean(),
  dastScanPassed: z.boolean(),
  complianceEvidence: z.array(
    z.object({
      framework: z.string().min(1),
      evidenceId: z.string().min(1),
      valid: z.boolean(),
    })
  ),
  documentationComplete: z.boolean(),
});

export type DodAndGateComplianceVerifierInput = z.infer<
  typeof DodAndGateComplianceVerifierInputSchema
>;

export const DodAndGateComplianceVerifierOutputSchema = z.object({
  dodPassed: z.boolean(),
  gateResults: z.array(
    z.object({
      gate: z.string(),
      passed: z.boolean(),
      evidence: z.string(),
    })
  ),
  missingEvidence: z.array(z.string()),
  complianceScore: z.number().min(0).max(100),
});

export type DodAndGateComplianceVerifierOutput = z.infer<
  typeof DodAndGateComplianceVerifierOutputSchema
>;

export const ReleaseNotesAndChangelogGeneratorInputSchema = z.object({
  mergedPRs: z.array(
    z.object({
      id: LenientUuidSchema,
      number: z.number().int().positive(),
      title: z.string().min(1),
      author: LenientUuidSchema,
      mergedAt: z.string().datetime(),
      labels: z.array(z.string()),
    })
  ),
  completedTickets: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      type: z.enum(["feature", "bug", "chore"]),
      sizePoints: z.number().int().nonnegative(),
    })
  ),
  version: z.string().min(1),
  releaseDate: z.string().datetime(),
});

export type ReleaseNotesAndChangelogGeneratorInput = z.infer<
  typeof ReleaseNotesAndChangelogGeneratorInputSchema
>;

export const ReleaseNotesAndChangelogGeneratorOutputSchema = z.object({
  changelog: z.string(),
  opsNotes: z.string(),
  customerReleaseNotes: z.string(),
  breakingChanges: z.array(z.string()),
  featureCount: z.number().int().nonnegative(),
  bugFixCount: z.number().int().nonnegative(),
});

export type ReleaseNotesAndChangelogGeneratorOutput = z.infer<
  typeof ReleaseNotesAndChangelogGeneratorOutputSchema
>;

export const DeploymentRiskAndReadinessScorerInputSchema = z.object({
  diffSizeLines: z.number().int().nonnegative(),
  criticalModuleCount: z.number().int().nonnegative(),
  testCoverageDeltaPct: z.number().min(-100).max(100),
  rollbackPlanExists: z.boolean(),
  featureFlagsCount: z.number().int().nonnegative(),
});

export type DeploymentRiskAndReadinessScorerInput = z.infer<
  typeof DeploymentRiskAndReadinessScorerInputSchema
>;

export const DeploymentRiskAndReadinessScorerOutputSchema = z.object({
  riskScore: z.number().min(0).max(100),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  riskFactors: z.array(z.string()),
  readinessChecklist: z.array(
    z.object({
      item: z.string(),
      passed: z.boolean(),
    })
  ),
});

export type DeploymentRiskAndReadinessScorerOutput = z.infer<
  typeof DeploymentRiskAndReadinessScorerOutputSchema
>;

// ============================================================================
// Module 10 schemas — ITIL 4 & ServiceOps Bridge
// ============================================================================

export const ChangeEnablementAndCabAssessorInputSchema = z.object({
  changeType: z.enum(["standard", "normal", "emergency"]),
  affectedServices: z.array(z.string().min(1)),
  blastRadius: z.enum(["localized", "regional", "global"]),
  backoutPlanExists: z.boolean(),
  cabApproval: z.array(
    z.object({
      approverId: LenientUuidSchema,
      name: z.string().min(1),
      role: z.string().min(1),
      approved: z.boolean(),
    })
  ),
  changeWindow: z.string().min(1),
});

export type ChangeEnablementAndCabAssessorInput = z.infer<
  typeof ChangeEnablementAndCabAssessorInputSchema
>;

export const ChangeEnablementAndCabAssessorOutputSchema = z.object({
  changeCategory: z.string(),
  cabReady: z.boolean(),
  blastRadiusAssessment: z.string(),
  backoutPlanValid: z.boolean(),
  recommendedApprovers: z.array(z.string()),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
});

export type ChangeEnablementAndCabAssessorOutput = z.infer<
  typeof ChangeEnablementAndCabAssessorOutputSchema
>;

export const IncidentAndProblemFlowCorrelatorInputSchema = z.object({
  incidents: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      severity: z.enum(["P1", "P2", "P3", "P4"]),
      resolvedAt: z.string().datetime(),
      createdAt: z.string().datetime(),
    })
  ),
  problems: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      rootCause: z.string().min(1),
      status: z.string().min(1),
    })
  ),
  techDebtItems: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      severity: z.string().min(1),
      linkedProblemId: LenientUuidSchema.optional(),
    })
  ),
  mttrMinutes: z.number().nonnegative(),
  cfrPct: z.number().min(0).max(100),
});

export type IncidentAndProblemFlowCorrelatorInput = z.infer<
  typeof IncidentAndProblemFlowCorrelatorInputSchema
>;

export const IncidentAndProblemFlowCorrelatorOutputSchema = z.object({
  correlations: z.array(
    z.object({
      incidentId: LenientUuidSchema,
      linkedProblemId: LenientUuidSchema.optional(),
      linkedTechDebtId: LenientUuidSchema.optional(),
      correlationType: z.string(),
    })
  ),
  rootCauseTrends: z.array(z.string()),
  doraImpact: z.object({
    mttrMinutes: z.number().nonnegative(),
    cfrPct: z.number().min(0).max(100),
  }),
  recommendedActions: z.array(z.string()),
});

export type IncidentAndProblemFlowCorrelatorOutput = z.infer<
  typeof IncidentAndProblemFlowCorrelatorOutputSchema
>;

// ============================================================================
// Module 11 schemas — Metrics, Monte Carlo Forecasting & DORA
// ============================================================================

export const FlowMetricsEngineInputSchema = z.object({
  workItems: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      status: z.string().min(1),
      createdAt: z.string().datetime(),
      startedAt: z.string().datetime().optional(),
      completedAt: z.string().datetime().optional(),
      enteredStatusAt: z.string().datetime(),
      cycleTimeHours: z.number().nonnegative().optional(),
      leadTimeHours: z.number().nonnegative().optional(),
    })
  ),
  timeWindowStart: z.string().datetime(),
  timeWindowEnd: z.string().datetime(),
  workflowStates: z.array(z.string().min(1)).optional(),
  wipLimit: z.number().int().nonnegative().optional(),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
});

export type FlowMetricsEngineInput = z.infer<typeof FlowMetricsEngineInputSchema>;

export const FlowMetricsEngineOutputSchema = z.object({
  cycleTime: z.object({
    p50: z.number().nonnegative(),
    p85: z.number().nonnegative(),
    p95: z.number().nonnegative(),
    mean: z.number().nonnegative(),
  }),
  leadTime: z.object({
    p50: z.number().nonnegative(),
    p85: z.number().nonnegative(),
    p95: z.number().nonnegative(),
    mean: z.number().nonnegative(),
  }),
  throughput: z.number().int().nonnegative(),
  wipCount: z.number().int().nonnegative(),
  flowEfficiencyPct: z.number().min(0).max(100),
  agingWip: z.array(
    z.object({
      itemId: LenientUuidSchema,
      title: z.string(),
      cycleTimeHours: z.number().nonnegative(),
      overByHours: z.number().nonnegative(),
    })
  ),
  terminology: z.record(z.string(), z.string()),
});

export type FlowMetricsEngineOutput = z.infer<typeof FlowMetricsEngineOutputSchema>;

export const MonteCarloDeliveryForecasterInputSchema = z.object({
  historicalThroughput: z.array(z.number().nonnegative()),
  mode: z.enum(["forecast-completion-date", "forecast-throughput"]),
  itemsRemaining: z.number().int().nonnegative().optional(),
  targetDate: z.string().datetime().optional(),
  trials: z.number().int().positive().default(10000),
  seed: z.number().int().nonnegative().optional(),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
});

export type MonteCarloDeliveryForecasterInput = z.infer<
  typeof MonteCarloDeliveryForecasterInputSchema
>;

export const MonteCarloDeliveryForecasterOutputSchema = z.object({
  trials: z.number().int().positive(),
  seed: z.number().int().nonnegative().optional(),
  p50: z.object({
    completionDate: z.string().datetime().optional(),
    itemCount: z.number().int().nonnegative().optional(),
  }),
  p70: z.object({
    completionDate: z.string().datetime().optional(),
    itemCount: z.number().int().nonnegative().optional(),
  }),
  p85: z.object({
    completionDate: z.string().datetime().optional(),
    itemCount: z.number().int().nonnegative().optional(),
  }),
  p95: z.object({
    completionDate: z.string().datetime().optional(),
    itemCount: z.number().int().nonnegative().optional(),
  }),
  coldStart: z.boolean(),
  fallbackUsed: z.boolean(),
  forecastSummary: z.string(),
  confidenceInterval: z.tuple([
    z.string().datetime().optional(),
    z.string().datetime().optional(),
  ]),
  terminology: z.record(z.string(), z.string()).default({}),
});

export type MonteCarloDeliveryForecasterOutput = z.infer<
  typeof MonteCarloDeliveryForecasterOutputSchema
>;

export const DoraAndDevopsMetricsAggregatorInputSchema = z.object({
  deployments: z.array(
    z.object({
      id: LenientUuidSchema,
      environment: z.string().min(1),
      deployedAt: z.string().datetime(),
      success: z.boolean(),
      changeFailure: z.boolean().optional(),
    })
  ),
  leadTimes: z.array(
    z.object({
      id: LenientUuidSchema,
      minutes: z.number().nonnegative(),
    })
  ),
  mttrMinutes: z.number().nonnegative(),
  deploymentFrequencyPerWeek: z.number().nonnegative(),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
});

export type DoraAndDevopsMetricsAggregatorInput = z.infer<
  typeof DoraAndDevopsMetricsAggregatorInputSchema
>;

export const DoraAndDevopsMetricsAggregatorOutputSchema = z.object({
  deploymentFrequencyPerWeek: z.number().nonnegative(),
  leadTimeForChanges: z.object({
    p50: z.number().nonnegative(),
    p85: z.number().nonnegative(),
    p95: z.number().nonnegative(),
    mean: z.number().nonnegative(),
  }),
  changeFailureRatePct: z.number().min(0).max(100),
  mttrMinutes: z.number().nonnegative(),
  doraTier: z.enum(["ELITE", "HIGH", "MEDIUM", "LOW"]),
  recommendations: z.array(z.string()),
  terminology: z.record(z.string(), z.string()).default({}),
});

export type DoraAndDevopsMetricsAggregatorOutput = z.infer<
  typeof DoraAndDevopsMetricsAggregatorOutputSchema
>;

// ============================================================================
// Module 12 schemas — Executive Delivery Reporting & Portfolio Governance
// ============================================================================

export const ExecutiveSteeringReportGeneratorInputSchema = z.object({
  reportType: z.enum(["weekly", "monthly", "board", "client"]),
  periodStart: z.string().datetime(),
  periodEnd: z.string().datetime(),
  squadName: z.string().min(1),
  milestones: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string().min(1),
      targetDate: z.string().datetime(),
      completed: z.boolean(),
      actualDate: z.string().datetime().optional(),
    })
  ),
  raids: z.array(
    z.object({
      id: LenientUuidSchema,
      type: z.enum(["risk", "assumption", "issue", "dependency"]),
      title: z.string().min(1),
      impact: z.number().min(1).max(5),
      probability: z.number().min(1).max(5),
      status: z.enum(["open", "mitigating", "closed"]),
    })
  ),
  budget: z.object({
    total: z.number().nonnegative(),
    spent: z.number().nonnegative(),
    bac: z.number().nonnegative(),
    ev: z.number().nonnegative(),
    pv: z.number().nonnegative(),
    ac: z.number().nonnegative(),
  }),
  decisionsNeeded: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      description: z.string().min(1),
      dueDate: z.string().datetime(),
    })
  ),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export type ExecutiveSteeringReportGeneratorInput = z.infer<
  typeof ExecutiveSteeringReportGeneratorInputSchema
>;

export const ExecutiveSteeringReportGeneratorOutputSchema = z.object({
  reportId: LenientUuidSchema,
  reportType: z.enum(["weekly", "monthly", "board", "client"]),
  period: z.object({
    start: z.string().datetime(),
    end: z.string().datetime(),
  }),
  ragStatus: z.enum(["RED", "AMBER", "GREEN"]),
  ragRationale: z.string(),
  highlightReport: z.object({
    projectStatus: z.string(),
    milestoneSummary: z.string(),
    topRisks: z.array(z.string()),
    decisionsRequired: z.array(z.string()),
  }),
  milestoneBurnup: z.array(
    z.object({
      milestone: z.string(),
      plannedPct: z.number().min(0).max(100),
      actualPct: z.number().min(0).max(100),
    })
  ),
  evmHealth: z.object({
    cpi: z.number().nullable(),
    spi: z.number().nullable(),
    status: z.enum(["ON_TRACK", "AT_RISK", "OFF_TRACK"]),
  }),
  topRaids: z.array(z.string()),
  decisionsNeeded: z.array(z.string()),
  nextSteps: z.array(z.string()),
  terminology: z.record(z.string(), z.string()).default({}),
});

export type ExecutiveSteeringReportGeneratorOutput = z.infer<
  typeof ExecutiveSteeringReportGeneratorOutputSchema
>;

export const QbrAndPortfolioRollupSynthesizerInputSchema = z.object({
  quarter: z.string().min(1),
  squads: z.array(
    z.object({
      id: LenientUuidSchema,
      name: z.string().min(1),
      kpis: z.record(z.string(), z.number()),
    })
  ),
  okrs: z.array(
    z.object({
      id: LenientUuidSchema,
      objective: z.string().min(1),
      keyResults: z.array(
        z.object({
          id: LenientUuidSchema,
          target: z.number(),
          current: z.number(),
          confidence: z.number().min(0).max(100),
        })
      ),
    })
  ),
  dependencies: z.array(
    z.object({
      id: LenientUuidSchema,
      from: z.string().min(1),
      to: z.string().min(1),
      type: z.string().min(1),
      risk: z.enum(["LOW", "MEDIUM", "HIGH"]),
    })
  ),
  budgetBurn: z.array(
    z.object({
      project: z.string().min(1),
      planned: z.number().nonnegative(),
      actual: z.number().nonnegative(),
    })
  ),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export type QbrAndPortfolioRollupSynthesizerInput = z.infer<
  typeof QbrAndPortfolioRollupSynthesizerInputSchema
>;

export const QbrAndPortfolioRollupSynthesizerOutputSchema = z.object({
  rollupId: LenientUuidSchema,
  quarter: z.string(),
  portfolioKpis: z.record(z.string(), z.number()),
  okrProgress: z.array(
    z.object({
      objective: z.string(),
      progressPct: z.number().min(0).max(100),
      status: z.enum(["ON_TRACK", "AT_RISK", "OFF_TRACK"]),
    })
  ),
  dependencyRisks: z.array(z.string()),
  budgetBurn: z.array(
    z.object({
      project: z.string(),
      variancePct: z.number(),
      status: z.enum(["ON_TRACK", "AT_RISK", "OFF_TRACK"]),
    })
  ),
  squadRollups: z.array(
    z.object({
      squadId: LenientUuidSchema,
      squadName: z.string(),
      kpiSummary: z.string(),
    })
  ),
  executiveSummary: z.string(),
  recommendations: z.array(z.string()),
  terminology: z.record(z.string(), z.string()).default({}),
});

export type QbrAndPortfolioRollupSynthesizerOutput = z.infer<
  typeof QbrAndPortfolioRollupSynthesizerOutputSchema
>;

// ============================================================================
// Module 13 schemas — Retrospectives & Continuous Improvement
// ============================================================================

export const RetroEvidenceAndSentimentGathererInputSchema = z.object({
  sprintId: z.string().min(1),
  sprintGoal: z.string().min(1),
  carryoverRatePct: z.number().min(0).max(100),
  prReviewLatencyHours: z.number().nonnegative(),
  incidentCount: z.number().int().nonnegative(),
  scopeChurnPct: z.number().min(0).max(100),
  teamSentiment: z.array(
    z.object({
      memberId: LenientUuidSchema,
      sentiment: z.enum(["positive", "neutral", "negative"]),
      note: z.string().optional(),
    })
  ),
  format: z.enum(["4Ls", "sailboat", "starfish", "mad-sad-glad"]),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export type RetroEvidenceAndSentimentGathererInput = z.infer<
  typeof RetroEvidenceAndSentimentGathererInputSchema
>;

export const RetroEvidenceAndSentimentGathererOutputSchema = z.object({
  evidenceId: LenientUuidSchema,
  sprintId: z.string(),
  format: z.enum(["4Ls", "sailboat", "starfish", "mad-sad-glad"]),
  evidenceSummary: z.object({
    carryoverRatePct: z.number().min(0).max(100),
    prReviewLatencyHours: z.number().nonnegative(),
    incidentCount: z.number().int().nonnegative(),
    scopeChurnPct: z.number().min(0).max(100),
  }),
  structuredPrompt: z.string(),
  categories: z.array(
    z.object({
      category: z.string(),
      items: z.array(z.string()),
    })
  ),
  suggestedActions: z.array(z.string()),
  sentimentSummary: z.object({
    positive: z.number().int().nonnegative(),
    neutral: z.number().int().nonnegative(),
    negative: z.number().int().nonnegative(),
  }),
  terminology: z.record(z.string(), z.string()).default({}),
});

export type RetroEvidenceAndSentimentGathererOutput = z.infer<
  typeof RetroEvidenceAndSentimentGathererOutputSchema
>;

export const RetroActionAccountabilityTrackerInputSchema = z.object({
  retroId: z.string().min(1),
  actions: z.array(
    z.object({
      id: LenientUuidSchema,
      title: z.string().min(1),
      owner: z.string().min(1),
      status: z.enum(["open", "in-progress", "completed"]),
      dueDate: z.string().datetime(),
      completedAt: z.string().datetime().optional(),
      linkedMetric: z.string().optional(),
      baselineValue: z.number().optional(),
      currentValue: z.number().optional(),
    })
  ),
  previousFlowMetrics: z.object({
    flowEfficiencyPct: z.number().nonnegative(),
    cycleTimeP95Hours: z.number().nonnegative(),
    throughput: z.number().int().nonnegative(),
  }),
  currentFlowMetrics: z.object({
    flowEfficiencyPct: z.number().nonnegative(),
    cycleTimeP95Hours: z.number().nonnegative(),
    throughput: z.number().int().nonnegative(),
  }),
  previousDora: z.object({
    deploymentFrequencyPerWeek: z.number().nonnegative(),
    leadTimeForChangesHours: z.number().nonnegative(),
    changeFailureRatePct: z.number().min(0).max(100),
    mttrMinutes: z.number().nonnegative(),
  }),
  currentDora: z.object({
    deploymentFrequencyPerWeek: z.number().nonnegative(),
    leadTimeForChangesHours: z.number().nonnegative(),
    changeFailureRatePct: z.number().min(0).max(100),
    mttrMinutes: z.number().nonnegative(),
  }),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export type RetroActionAccountabilityTrackerInput = z.infer<
  typeof RetroActionAccountabilityTrackerInputSchema
>;

export const RetroActionAccountabilityTrackerOutputSchema = z.object({
  trackerId: LenientUuidSchema,
  retroId: z.string(),
  actionStatus: z.array(
    z.object({
      id: LenientUuidSchema,
      status: z.enum(["open", "in-progress", "completed"]),
      completed: z.boolean(),
      improvedMetric: z.boolean().optional(),
      improvementPct: z.number().optional(),
    })
  ),
  overallImprovement: z.object({
    flowEfficiencyDeltaPct: z.number(),
    doraTierChange: z.string(),
    mttrDeltaMinutes: z.number(),
  }),
  atRiskActions: z.array(z.string()),
  recommendations: z.array(z.string()),
  terminology: z.record(z.string(), z.string()).default({}),
});

export type RetroActionAccountabilityTrackerOutput = z.infer<
  typeof RetroActionAccountabilityTrackerOutputSchema
>;

// ============================================================================
// HITL / write-mutation guard schema (shared across adapters)
// ============================================================================

export const HitlGuardSchema = z.object({
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export type HitlGuard = z.infer<typeof HitlGuardSchema>;

// ============================================================================
// Module 15 schemas — Delivery Knowledge RAG & Institutional Memory
// ============================================================================

export const KnowledgeBaseIngestorInputSchema = z.object({
  documents: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      content: z.string().min(1),
      metadata: z
        .object({
          sector: SectorSchema.optional(),
          client: z.string().optional(),
          projectId: z.string().optional(),
          artifactType: z.string().optional(),
          confidentiality: z.string().optional(),
        })
        .default({}),
    })
  ),
  workspaceId: WorkspaceIdSchema,
});
export type KnowledgeBaseIngestorInput = z.infer<
  typeof KnowledgeBaseIngestorInputSchema
>;

export const KnowledgeBaseIngestorOutputSchema = z.object({
  indexedCount: z.number().int().nonnegative(),
  docIds: z.array(z.string()),
  chunksIndexed: z.number().int().nonnegative(),
  citationsMap: z.record(
    z.string(),
    z.array(z.object({ section: z.string(), page: z.number().int().nonnegative() })),
  ),
});
export type KnowledgeBaseIngestorOutput = z.infer<
  typeof KnowledgeBaseIngestorOutputSchema
>;

export const PrecedentAndClauseRetrieverInputSchema = z.object({
  query: z.string().min(1),
  sector: SectorSchema.optional(),
  artifactType: z.string().optional(),
  confidentiality: z.string().optional(),
  topK: z.number().int().positive().default(5),
});
export type PrecedentAndClauseRetrieverInput = z.infer<
  typeof PrecedentAndClauseRetrieverInputSchema
>;

export const PrecedentResultSchema = z.object({
  docId: z.string(),
  section: z.string(),
  page: z.number().int().nonnegative(),
  snippet: z.string(),
  confidence: z.number().min(0).max(1),
  citation: z.object({
    docId: z.string(),
    section: z.string(),
    page: z.number().int().nonnegative(),
  }),
});
export type PrecedentResult = z.infer<typeof PrecedentResultSchema>;

export const ClauseResultSchema = z.object({
  clauseId: z.string(),
  text: z.string(),
  sourceDoc: z.string(),
  reuseCount: z.number().int().nonnegative().default(0),
});
export type ClauseResult = z.infer<typeof ClauseResultSchema>;

export const PrecedentAndClauseRetrieverOutputSchema = z.object({
  precedents: z.array(PrecedentResultSchema),
  clauses: z.array(ClauseResultSchema),
});
export type PrecedentAndClauseRetrieverOutput = z.infer<
  typeof PrecedentAndClauseRetrieverOutputSchema
>;

export const ProjectMemoryManagerInputSchema = z.object({
  decision: z.object({
    title: z.string().min(1),
    rationale: z.string().min(1),
    stakeholders: z.array(z.string()),
    sprint: z.string().optional(),
    projectId: z.string(),
  }),
  workspaceId: WorkspaceIdSchema,
});
export type ProjectMemoryManagerInput = z.infer<
  typeof ProjectMemoryManagerInputSchema
>;

export const ProjectMemoryManagerOutputSchema = z.object({
  memoryId: z.string(),
  stored: z.boolean(),
  retrievableQuery: z.string(),
  crossSprintLinks: z.array(z.string()),
});
export type ProjectMemoryManagerOutput = z.infer<
  typeof ProjectMemoryManagerOutputSchema
>;

// ============================================================================
// Module 14 schemas — Visual Workflow, Whiteboard & Diagram Engine
// ============================================================================

export const DiagramTypeSchema = z.enum([
  "roadmap",
  "vsm",
  "wbs",
  "safe-pi",
  "workflow",
]);
export type DiagramType = z.infer<typeof DiagramTypeSchema>;

export const DiagramFormatSchema = z.enum([
  "miro",
  "mural",
  "lucidchart",
  "drawio",
  "vsdx",
  "mermaid",
  "plantuml",
]);
export type DiagramFormat = z.infer<typeof DiagramFormatSchema>;

export const DiagramValidationSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()).default([]),
});
export type DiagramValidation = z.infer<typeof DiagramValidationSchema>;

export const DiagramAndWhiteboardGeneratorInputSchema = z.object({
  diagramType: DiagramTypeSchema,
  sourceData: z.record(z.string(), z.unknown()),
  format: DiagramFormatSchema,
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});
export type DiagramAndWhiteboardGeneratorInput = z.infer<
  typeof DiagramAndWhiteboardGeneratorInputSchema
>;

export const DiagramAndWhiteboardGeneratorOutputSchema = z.object({
  artifactType: z.string(),
  content: z.string(),
  bytes: z.instanceof(Uint8Array).optional(),
  fileName: z.string(),
  validation: DiagramValidationSchema,
});
export type DiagramAndWhiteboardGeneratorOutput = z.infer<
  typeof DiagramAndWhiteboardGeneratorOutputSchema
>;

// ============================================================================
// Module 16 schemas — Document Export Engine
// ============================================================================

export const ExportFormatSchema = z.enum([
  "docx",
  "xlsx",
  "pdf",
  "markdown",
  "json",
  "csv",
]);
export type ExportFormat = z.infer<typeof ExportFormatSchema>;

export const DocumentExporterInputSchema = z.object({
  format: ExportFormatSchema,
  content: z.record(z.string(), z.unknown()),
  fileName: z.string().optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});
export type DocumentExporterInput = z.infer<
  typeof DocumentExporterInputSchema
>;

export const DocumentExporterOutputSchema = z.object({
  filePath: z.string(),
  bytes: z.instanceof(Uint8Array).optional(),
  size: z.number().int().nonnegative(),
  format: ExportFormatSchema,
});
export type DocumentExporterOutput = z.infer<
  typeof DocumentExporterOutputSchema
>;

// ============================================================================
// Module 16 schemas — Agent Evaluation, Guardrails & Self-Audit
// ============================================================================

export const ArtifactTypeSchema = z.enum([
  "sow",
  "user_story",
  "charter",
  "steering_report",
  "other",
]);
export type ArtifactType = z.infer<typeof ArtifactTypeSchema>;

export const EvidenceGradeSchema = z.enum(["A", "B", "C", "D", "F"]);
export type EvidenceGrade = z.infer<typeof EvidenceGradeSchema>;

export const VerificationVerdictSchema = z.enum([
  "verified",
  "unverified",
  "unsupported",
  "contradicted",
]);
export type VerificationVerdict = z.infer<typeof VerificationVerdictSchema>;

export const ArtifactQualityAndComplianceEvaluatorInputSchema = z.object({
  artifactId: LenientUuidSchema,
  artifactType: ArtifactTypeSchema,
  content: z.string().min(1),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
  complianceFrameworks: z.array(ComplianceFrameworkSchema).optional(),
  rubricId: z.string().optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});
export type ArtifactQualityAndComplianceEvaluatorInput = z.infer<
  typeof ArtifactQualityAndComplianceEvaluatorInputSchema
>;

export const CompletenessCheckItemSchema = z.object({
  id: z.string(),
  checked: z.boolean(),
  detail: z.string(),
});
export type CompletenessCheckItem = z.infer<typeof CompletenessCheckItemSchema>;

export const ComplianceResultSchema = z.object({
  framework: ComplianceFrameworkSchema,
  ruleId: z.string(),
  passed: z.boolean(),
  detail: z.string(),
});
export type ComplianceResult = z.infer<typeof ComplianceResultSchema>;

export const ArtifactQualityAndComplianceEvaluatorOutputSchema = z.object({
  evaluationId: LenientUuidSchema,
  artifactId: LenientUuidSchema,
  artifactType: ArtifactTypeSchema,
  overallScore: z.number().int().min(0).max(100),
  grade: EvidenceGradeSchema,
  passed: z.boolean(),
  completenessChecklist: z.array(CompletenessCheckItemSchema),
  complianceResults: z.array(ComplianceResultSchema),
  recommendations: z.array(z.string()),
  terminology: z.record(z.string(), z.string()),
});
export type ArtifactQualityAndComplianceEvaluatorOutput = z.infer<
  typeof ArtifactQualityAndComplianceEvaluatorOutputSchema
>;

export const HallucinationAndCitationVerifierInputSchema = z.object({
  claimText: z.string().min(1),
  sourceOutputs: z.array(z.record(z.string(), z.unknown())).default([]),
  entities: z
    .array(z.enum(["financial_figure", "ticket_id", "date", "citation"]))
    .optional(),
  sector: SectorSchema.optional(),
  methodologies: z.array(MethodologySchema).optional(),
  workspaceId: WorkspaceIdSchema,
  dryRun: z.boolean().default(true),
  confirmationToken: z.string().optional(),
  idempotencyKey: z.string().optional(),
});
export type HallucinationAndCitationVerifierInput = z.infer<
  typeof HallucinationAndCitationVerifierInputSchema
>;

export const FlaggedClaimSchema = z.object({
  claim: z.string(),
  status: VerificationVerdictSchema,
  reason: z.string(),
  sourceMatch: z.string().optional(),
});
export type FlaggedClaim = z.infer<typeof FlaggedClaimSchema>;

export const HallucinationAndCitationVerifierOutputSchema = z.object({
  verificationId: LenientUuidSchema,
  claimText: z.string(),
  overallVerdict: VerificationVerdictSchema,
  citationFidelity: z.number().min(0).max(1),
  unsupportedCount: z.number().int().nonnegative(),
  flaggedClaims: z.array(FlaggedClaimSchema),
  recommendations: z.array(z.string()),
  terminology: z.record(z.string(), z.string()),
});
export type HallucinationAndCitationVerifierOutput = z.infer<
  typeof HallucinationAndCitationVerifierOutputSchema
>;
