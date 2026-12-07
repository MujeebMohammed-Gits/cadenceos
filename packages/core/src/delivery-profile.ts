// @cadence-os/mcp-core — DeliveryProfile engine: sectors, methodologies, compliance rules packs
import {
  SectorSchema,
  MethodologySchema,
  ComplianceFrameworkSchema,
  DeliveryProfileSchema,
  type Sector,
  type Methodology,
  type ComplianceFramework,
  type DeliveryProfile,
} from "./schemas.js";

// ---------------------------------------------------------------------------
// Built-in terminology overrides per methodology
// ---------------------------------------------------------------------------

const METHODOLOGY_TERMINOLOGY: Record<Methodology, Record<string, string>> = {
  scrum: {
    timebox: "Sprint",
    planning: "Sprint Planning",
    review: "Sprint Review",
    retrospective: "Sprint Retrospective",
    daily: "Daily Scrum",
    artifact: "Product Backlog Item",
    cadence: "Sprint Cadence",
  },
  kanban: {
    timebox: "Cadence",
    planning: "Replenishment Meeting",
    review: "Service Delivery Review",
    retrospective: "Operations Review",
    daily: "Daily Kanban",
    artifact: "Kanban Card",
    cadence: "Flow Cadence",
  },
  xp: {
    timebox: "Iteration",
    planning: "Iteration Planning",
    review: "Demo",
    retrospective: "Iteration Retrospective",
    daily: "Daily Stand-up",
    artifact: "User Story",
    cadence: "Iteration Cadence",
  },
  crystal: {
    timebox: "Delivery Cycle",
    planning: "Cycle Kickoff",
    review: "Cycle Review",
    retrospective: "Cycle Retrospective",
    daily: "Daily Check-in",
    artifact: "Work Item",
    cadence: "Delivery Cadence",
  },
  safe: {
    timebox: "Program Increment (PI)",
    planning: "PI Planning",
    review: "System Demo",
    retrospective: "Inspect & Adapt (I&A)",
    daily: "Daily Stand-up / ART Sync",
    artifact: "Feature",
    cadence: "PI Cadence",
  },
  less: {
    timebox: "Sprint",
    planning: "Sprint Planning (Multi-team)",
    review: "Overall Sprint Review",
    retrospective: "Overall Retrospective",
    daily: "Daily Scrum",
    artifact: "Product Backlog Item",
    cadence: "Common Sprint Cadence",
  },
  prince2: {
    timebox: "Stage",
    planning: "Stage Boundary",
    review: "End Stage Assessment",
    retrospective: "Lessons Learned",
    daily: "Daily Stand-up",
    artifact: "Work Package",
    cadence: "Stage Gate Cadence",
  },
  msp: {
    timebox: "Tranche",
    planning: "Tranche Boundary",
    review: "Benefits Review",
    retrospective: "Programme Review",
    daily: "Programme Daily",
    artifact: "Blueprint Component",
    cadence: "Tranche Cadence",
  },
  agilepm: {
    timebox: "Timebox",
    planning: "Timebox Planning",
    review: "Timebox Review",
    retrospective: "Timebox Retrospective",
    daily: "Daily Stand-up",
    artifact: "Timebox Deliverable",
    cadence: "MoSCoW Cadence",
  },
  itil4: {
    timebox: "Change Cycle",
    planning: "Change Enablement",
    review: "Post Implementation Review",
    retrospective: "Continual Improvement",
    daily: "Service Daily",
    artifact: "Change Record",
    cadence: "Service Value Stream Cadence",
  },
};

// ---------------------------------------------------------------------------
// Built-in rule packs per compliance framework
// ---------------------------------------------------------------------------

type ComplianceRule = {
  id: string;
  title: string;
  description: string;
  applicableGate?: string[];
};

const COMPLIANCE_RULE_PACKS: Record<ComplianceFramework, ComplianceRule[]> = {
  gds_14_point: [
    {
      id: "gds-1",
      title: "Understand user needs",
      description: "Research user needs and design services around them.",
    },
    {
      id: "gds-2",
      title: "Do ongoing user research",
      description: "Continuously test with users throughout the service lifecycle.",
    },
    {
      id: "gds-3",
      title: "Design a simple service",
      description: "Make the service simple enough that users need minimal assistance.",
    },
    {
      id: "gds-4",
      title: "Design a consistent service",
      description: "Use consistent patterns, language, and design across government.",
    },
    {
      id: "gds-5",
      title: "Make the service accessible",
      description: "Meet WCAG 2.1 AA accessibility requirements.",
      applicableGate: ["alpha", "beta", "live"],
    },
    {
      id: "gds-6",
      title: "Understand tools and systems",
      description: "Know what tools and systems will be needed to build and operate the service.",
    },
    {
      id: "gds-7",
      title: "Build a service that works well",
      description: "Ensure the service performs reliably under expected load.",
    },
    {
      id: "gds-8",
      title: "Build a service that is easy to use",
      description: "Users should be able to complete the service unaided.",
    },
    {
      id: "gds-9",
      title: "Test the end-to-end service",
      description: "Test the complete service end-to-end, including non-digital touchpoints.",
    },
    {
      id: "gds-10",
      title: "Make the service work across channels",
      description: "Ensure the service works consistently on mobile, tablet, and desktop.",
    },
    {
      id: "gds-11",
      title: "Encourage take-up of the service",
      description: "Design so that all eligible users can and will use the digital service.",
    },
    {
      id: "gds-12",
      title: "Handle user data securely",
      description: "Protect user privacy and handle data in line with data protection law.",
    },
    {
      id: "gds-13",
      title: "Manage user data appropriately",
      description: "Only collect data needed, retain only as long as necessary.",
    },
    {
      id: "gds-14",
      title: "Manage service performance",
      description: "Measure and manage service performance against defined metrics.",
      applicableGate: ["live"],
    },
  ],
  iso_27001: [
    { id: "iso-a5", title: "Information security policies", description: "A set of policies for information security shall be defined." },
    { id: "iso-a6", title: "Organization of information security", description: "Management framework and responsibilities for infosec." },
    { id: "iso-a7", title: "Personnel security", description: "Security responsibilities of employees and contractors." },
    { id: "iso-a8", title: "Asset management", description: "Assets associated with information systems shall be identified." },
    { id: "iso-a9", title: "Access control", description: "Access to information and systems shall be controlled." },
    { id: "iso-a12", title: "Operations security", description: "Operational procedures and change management." },
  ],
  iso_9001: [
    { id: "q1", title: "Customer focus", description: "Understand current and future customer needs." },
    { id: "q2", title: "Leadership", description: "Establish unity of purpose and direction." },
    { id: "q3", title: "Engagement of people", description: "Competent, empowered people delivering value." },
    { id: "q4", title: "Process approach", description: "Manage activities as interrelated processes." },
    { id: "q5", title: "Improvement", description: "Continual improvement of quality management." },
    { id: "q6", title: "Evidence-based decision making", description: "Decisions based on analysis of data." },
  ],
  soc2_type_ii: [
    { id: "sec-cc1", title: "Control environment", description: "Integrity and ethical values, commitment to competence." },
    { id: "sec-cc2", title: "Information and communication", description: "Relevant quality information communicated internally and externally." },
    { id: "sec-cc3", title: "Risk assessment", description: "Risk assessment process for achieving objectives." },
    { id: "sec-cc4", title: "Monitoring activities", description: "Ongoing evaluations to assess control effectiveness." },
    { id: "sec-cc5", title: "Control activities", description: "Policies and procedures implemented via control activities." },
    { id: "sec-cc6", title: "Logical and physical access", description: "Restrict access to assets and data." },
    { id: "sec-cc7", title: "System operations", description: "Monitor system components and their functioning." },
    { id: "sec-cc8", title: "Change management", description: "Authorize, design, develop, and implement changes." },
  ],
  wcag_2_2_aa: [
    { id: "wcag-1.1", title: "Non-text content", description: "Text alternatives for non-text content." },
    { id: "wcag-1.2", title: "Time-based media", description: "Captions and alternatives for audio/video." },
    { id: "wcag-1.3", title: "Adaptable", description: "Content can be presented in different ways without losing meaning." },
    { id: "wcag-1.4", title: "Distinguishable", description: "Color contrast, audio control, text spacing." },
    { id: "wcag-2.1", title: "Keyboard accessible", description: "All functionality available via keyboard." },
    { id: "wcag-2.4", title: "Navigable", description: "Help users navigate, find content, and determine where they are." },
    { id: "wcag-3.1", title: "Readable", description: "Text content is readable and understandable." },
    { id: "wcag-4.1", title: "Compatible", description: "Compatible with current and future user agents." },
  ],
};

// ---------------------------------------------------------------------------
// DeliveryProfile engine
// ---------------------------------------------------------------------------

export class DeliveryProfileEngine {
  private profile: DeliveryProfile;

  constructor(initial: Partial<DeliveryProfile> = {}) {
    const validated = DeliveryProfileSchema.parse({
      workspaceId: initial.workspaceId ?? crypto.randomUUID(),
      sector: initial.sector ?? "private_enterprise",
      methodologies: initial.methodologies ?? ["scrum"],
      complianceFrameworks: initial.complianceFrameworks ?? [],
      terminologyOverrides: initial.terminologyOverrides ?? {},
      customRules: initial.customRules ?? {},
    });
    this.profile = validated;
  }

  getProfile(): DeliveryProfile {
    return this.profile;
  }

  getSector(): Sector {
    return this.profile.sector;
  }

  getMethodologies(): Methodology[] {
    return this.profile.methodologies;
  }

  getComplianceFrameworks(): ComplianceFramework[] {
    return this.profile.complianceFrameworks;
  }

  /**
   * Resolve terminology for a given concept under the active methodologies.
   * Falls back to generic Agile terms if no override is defined.
   */
  resolveTerminology(concept: string): string {
    for (const method of this.profile.methodologies) {
      const override = METHODOLOGY_TERMINOLOGY[method]?.[concept];
      if (override) return override;
    }
    const custom = this.profile.terminologyOverrides[concept];
    if (custom) return custom;
    // Generic fallback
    return concept.charAt(0).toUpperCase() + concept.slice(1);
  }

  /**
   * Get compliance rules for a framework, optionally filtered by gate.
   */
  getComplianceRules(framework: ComplianceFramework, gate?: string): ComplianceRule[] {
    const rules = COMPLIANCE_RULE_PACKS[framework] ?? [];
    if (!gate) return rules;
    return rules.filter(
      (r) => !r.applicableGate || r.applicableGate.includes(gate)
    );
  }

  /**
   * Get all compliance rules across all active frameworks for a gate.
   */
  getAllComplianceRules(gate?: string): ComplianceRule[] {
    return this.profile.complianceFrameworks.flatMap((fw) =>
      this.getComplianceRules(fw, gate)
    );
  }

  /**
   * Update the profile (merge-overlay). Validated via zod on every change.
   */
  updateProfile(updates: Partial<DeliveryProfile>): void {
    this.profile = DeliveryProfileSchema.parse({
      ...this.profile,
      ...updates,
    });
  }

  /**
   * Check whether a given compliance framework is active for this workspace.
   */
  isComplianceActive(framework: ComplianceFramework): boolean {
    return this.profile.complianceFrameworks.includes(framework);
  }

  /**
   * Check whether a given methodology is active.
   */
  isMethodologyActive(methodology: Methodology): boolean {
    return this.profile.methodologies.includes(methodology);
  }
}
