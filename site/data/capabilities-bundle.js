window.__capabilitiesBundle = {
  "generatedAt": "2026-12-27T18:46:14.694Z",
  "source": {
    "readme": "C:\\AI Projects\\cadenceos/README.md",
    "capabilityMatrix": "C:\\AI Projects\\cadenceos/docs/COMPLETE_CAPABILITY_MATRIX.md",
    "endToEndWorkflows": "C:\\AI Projects\\cadenceos/docs/END_TO_END_WORKFLOWS.md"
  },
  "registry": {
    "package": "@cadence-os/mcp",
    "version": "0.2.1",
    "mcpName": "io.github.MujeebMohammed-Gits/cadenceos",
    "entryPoint": "npx @cadence-os/mcp",
    "totalTools": 54,
    "deliveryTools": 49,
    "coreDiagnosticTools": 1,
    "trackerBridgeTools": 4,
    "modules": 16
  },
  "badges": {
    "mcprush": {
      "name": "mcprush",
      "badgeUrl": "https://img.shields.io/badge/mcprush-CadenceOS--MCP-blue",
      "link": "https://mcprush.com/server/MujeebMohammed-Gits/cadenceos",
      "label": "CadenceOS MCP"
    },
    "glama": {
      "name": "glama",
      "badgeUrl": "https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/score.svg",
      "link": "https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos",
      "label": "Glama Directory"
    },
    "mcpRegistry": {
      "name": "mcp-registry",
      "badgeUrl": "https://img.shields.io/badge/MCP%20Registry-io.github.MujeebMohammed--Gits%2Fcadenceos-blue",
      "link": "https://modelcontextprotocol.io",
      "label": "MCP Registry"
    },
    "npm": {
      "name": "npm",
      "badgeUrl": "https://img.shields.io/npm/v/@cadence-os/mcp?color=blue",
      "link": "https://www.npmjs.com/package/@cadence-os/mcp",
      "label": "npm Registry"
    },
    "github": {
      "name": "github",
      "badgeUrl": null,
      "link": "https://github.com/MujeebMohammed-Gits/cadenceos",
      "label": "GitHub Repository"
    }
  },
  "sectors": [
    "public_gds",
    "private_enterprise",
    "global_consulting",
    "custom"
  ],
  "methodologies": [
    "scrum",
    "kanban",
    "xp",
    "crystal",
    "safe",
    "less",
    "prince2",
    "msp",
    "agilepm",
    "itil4"
  ],
  "complianceFrameworks": [
    "gds_14_point",
    "iso_27001",
    "iso_9001",
    "soc2_type_ii",
    "wcag_2_2_aa"
  ],
  "targetSectors": [
    "Public Sector",
    "Private Enterprise",
    "Global Consulting",
    "Software & Audit Delivery"
  ],
  "modules": [
    {
      "number": 1,
      "name": "Commercial, Bidding & Pre-Sales",
      "toolCount": 5,
      "package": "packages/skills-commercial",
      "hitl": "Yes, all 5 tools wrapped in `HitlEnforcer`",
      "tools": [
        {
          "name": "rfp_tender_deconstructor",
          "purpose": "Extracts mandatory/desirable requirements, evaluation criteria, deadlines and compliance risk flags from RFP text. Deterministic parse of sections, criteria, deadlines, effort estimate and confidence score.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`rfpText`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`docId`",
              "required": false,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`pageRanges`",
              "required": false,
              "type": "`array[tuple[number, number]]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "sections[]",
              "description": "`{ id, title, startPage?, endPage?, summary, requirements[] }`"
            },
            {
              "name": "mandatoryCriteria[]",
              "description": "`string[]`"
            },
            {
              "name": "evaluationCriteria[]",
              "description": "`string[]`"
            },
            {
              "name": "deadlines[]",
              "description": "`{ label, date?, type: \"submission\\|clarification\\|award\\|other\" }`"
            },
            {
              "name": "estimatedEffortHours",
              "description": "`number` (>=0)"
            },
            {
              "name": "confidence",
              "description": "`number` (0..1)"
            },
            {
              "name": "citations[]",
              "description": "`{ docId, section, page }`"
            }
          ],
          "whereToUse": "Public Sector (GDS tenders), Private Enterprise (RFP responses), Global Consulting (bid qualification), Software/Audit Delivery (SOW scoping).",
          "examplePrompt": "Deconstruct this UK government RFP into structured requirement rows with deadlines using `rfp_tender_deconstructor` with sector `public_gds`.",
          "hitl": true
        },
        {
          "name": "compliance_and_bid_matrix_builder",
          "purpose": "Maps RFP deconstruction output to Full / Partial / Non-Compliant against a capability profile with GO / NO-GO / CONDITIONAL recommendation.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`deconstruction`",
              "required": true,
              "type": "`RfpTenderDeconstructorOutput`",
              "description": ""
            },
            {
              "name": "`noGoCriteria`",
              "required": true,
              "type": "`string[]`",
              "description": ""
            },
            {
              "name": "`capabilityProfile`",
              "required": true,
              "type": "`Record<string, unknown>`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "matrix[]",
              "description": "`{ criterion, met: boolean, gap?, evidence?, weight: number (0..1) }`"
            },
            {
              "name": "score",
              "description": "`number` (0..100)"
            },
            {
              "name": "goNoGoRecommendation",
              "description": "`\"GO\" \\| \"NO-GO\" \\| \"CONDITIONAL\"`"
            },
            {
              "name": "rationale",
              "description": "`string`"
            }
          ],
          "whereToUse": "Bid/no-go decision gates, compliance gap analysis, capability profiling.",
          "examplePrompt": "Build a bid compliance matrix and emit a GO/NO-GO callout using `compliance_and_bid_matrix_builder` with my capability profile and the deconstructed RFP.",
          "hitl": true
        },
        {
          "name": "wbs_and_effort_estimator",
          "purpose": "Bottom-up WBS with three-point PERT effort (optimistic/most-likely/pessimistic), standard deviation, and P50/P85/P95 confidence intervals.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`scopeItems[]`",
              "required": true,
              "type": "`array[{ id, name, parentId?, complexity: \"trivial\\",
              "description": ""
            },
            {
              "name": "`methodology`",
              "required": true,
              "type": "`Methodology`",
              "description": ""
            },
            {
              "name": "`teamProfile`",
              "required": true,
              "type": "`Record<string, unknown>`",
              "description": ""
            },
            {
              "name": "`confidenceFactors`",
              "required": false,
              "type": "`string[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "wbs[]",
              "description": "`{ id, parentId?, name, effortOptimistic, effortMostLikely, effortPessimistic, pertEffort, confidenceRange: [number, number] }`"
            },
            {
              "name": "totalEffortHours",
              "description": "`number` (>=0)"
            },
            {
              "name": "criticalPath",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Program planning, effort estimation, bid pricing, capacity planning.",
          "examplePrompt": "Produce a PERT WBS with effort ranges for a cloud migration program using `wbs_and_effort_estimator` with methodology `safe`.",
          "hitl": true
        },
        {
          "name": "sow_and_contract_generator",
          "purpose": "Sector-tailored SOW / Call-Off Contract markdown with deliverables, milestones, acceptance criteria and change control.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`wbs`",
              "required": true,
              "type": "`WbsEffortEstimatorOutput`",
              "description": ""
            },
            {
              "name": "`ratecard`",
              "required": true,
              "type": "`Record<string, number>`",
              "description": ""
            },
            {
              "name": "`client`",
              "required": true,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`parties`",
              "required": true,
              "type": "`string[]`",
              "description": ""
            },
            {
              "name": "`terms`",
              "required": true,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`governingLaw`",
              "required": true,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "sowMarkdown",
              "description": "`string` (full SOW markdown)"
            },
            {
              "name": "docxPath?",
              "description": "`string` (optional exported path)"
            },
            {
              "name": "clauses[]",
              "description": "`string[]`"
            },
            {
              "name": "changeControlProcedure",
              "description": "`string`"
            },
            {
              "name": "acceptanceCriteria[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Contract generation, SOW drafting, statement of work for client engagements.",
          "examplePrompt": "Generate a `public_gds`-tailored SOW for a digital service with milestones using `sow_and_contract_generator`.",
          "hitl": true
        },
        {
          "name": "change_request_impact_analyzer",
          "purpose": "Evaluates scope changes against SOW baselines for schedule shift, critical path impact and commercial variation cost.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`changeDescription`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`currentPlan`",
              "required": true,
              "type": "`Record<string, unknown>`",
              "description": ""
            },
            {
              "name": "`baseline`",
              "required": false,
              "type": "`Record<string, unknown>`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "impactOnEffortHours",
              "description": "`number`"
            },
            {
              "name": "impactOnScheduleDays",
              "description": "`number`"
            },
            {
              "name": "impactOnCost",
              "description": "`number`"
            },
            {
              "name": "riskLevel",
              "description": "`\"LOW\" \\| \"MEDIUM\" \\| \"HIGH\"`"
            },
            {
              "name": "recommendation",
              "description": "`\"ACCEPT\" \\| \"REJECT\" \\| \"ESCALATE\"`"
            }
          ],
          "whereToUse": "Change control boards, scope change assessment, commercial variation analysis.",
          "examplePrompt": "Analyze a mid-build scope change's cost and schedule impact against the SOW baseline using `change_request_impact_analyzer`.",
          "hitl": true
        }
      ]
    },
    {
      "number": 2,
      "name": "Governance, Public Sector, Compliance",
      "toolCount": 4,
      "package": "packages/skills-commercial",
      "hitl": "",
      "tools": [
        {
          "name": "project_and_team_charter_generator",
          "purpose": "Project & Team Charter, PRINCE2 PID, RACI/DACI matrix, team topology, working agreements and escalation matrix.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`project`",
              "required": true,
              "type": "`{ id: uuid, name, description, sponsor }`",
              "description": ""
            },
            {
              "name": "`stakeholders[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, role, influence: 1-5, interest: 1-5 }]`",
              "description": ""
            },
            {
              "name": "`methodology`",
              "required": true,
              "type": "`Methodology`",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": true,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`teamTopologyPreference`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "charter",
              "description": "`string` (charter markdown)"
            },
            {
              "name": "pid?",
              "description": "`string` (PRINCE2 PID)"
            },
            {
              "name": "raci[]",
              "description": "`{ activity, roles: Record<string, \"R\"\\|\"A\"\\|\"C\"\\|\"I\"> }`"
            },
            {
              "name": "teamTopology",
              "description": "`string`"
            },
            {
              "name": "workingAgreements[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Project initiation, PRINCE2 PID, team onboarding, governance setup.",
          "examplePrompt": "Draft a PRINCE2 PID with a RACI matrix for a new initiative using `project_and_team_charter_generator` with sector `public_gds`.",
          "hitl": false
        },
        {
          "name": "governance_and_compliance_auditor",
          "purpose": "Deterministic rule-pack audit for GDS 14-point, PRINCE2, MSP, ISO 27001/9001, SOC 2 Type II and WCAG 2.2 AA.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`artifacts[]`",
              "required": true,
              "type": "`array[{ id: uuid, type, content, url? }]`",
              "description": ""
            },
            {
              "name": "`framework`",
              "required": true,
              "type": "`ComplianceFramework`",
              "description": ""
            },
            {
              "name": "`gate`",
              "required": false,
              "type": "`\"alpha\"\\",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "results[]",
              "description": "`{ controlId, control, status: \"PASS\"\\|\"FAIL\"\\|\"PARTIAL\"\\|\"NOT_APPLICABLE\", evidence, gap?, remediation? }`"
            },
            {
              "name": "overallScore",
              "description": "`number` (0..100)"
            },
            {
              "name": "gateRecommendation",
              "description": "`\"PASS\"\\|\"FAIL\"\\|\"CONDITIONAL_PASS\"`"
            }
          ],
          "whereToUse": "GDS service standard audits, ISO 27001 compliance, SOC 2 readiness, WCAG accessibility audits, gate reviews.",
          "examplePrompt": "Run a GDS 14-point service standard audit with sector `public_gds` using `governance_and_compliance_auditor` against `gds_14_point`, `iso_27001`, and `wcag_2_2_aa`.",
          "hitl": false
        },
        {
          "name": "raid_and_decision_log_manager",
          "purpose": "RAID log with probability × impact scoring, mitigation playbooks and ADR list.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`raidEntries[]`",
              "required": false,
              "type": "`array[{ type: \"risk\\",
              "description": ""
            },
            {
              "name": "`adrIds[]`",
              "required": false,
              "type": "`string[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "raidLog",
              "description": "`string` (formatted RAID log)"
            },
            {
              "name": "decisions[]",
              "description": "`{ id: uuid, decision, rationale, alternatives[], stakeholders[], date }`"
            },
            {
              "name": "openRisks[]",
              "description": "`{ id: uuid, risk, score, mitigation }`"
            },
            {
              "name": "overdueActions[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Risk registers, issue tracking, assumption logging, dependency management, decision records.",
          "examplePrompt": "Maintain a RAID log with scored risks, mitigations, and linked ADRs using `raid_and_decision_log_manager`.",
          "hitl": false
        },
        {
          "name": "stakeholder_and_comms_planner",
          "purpose": "Power/Interest matrix and communication cadence plan with RACI overlap flags.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`stakeholders[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, role?, influence: 1-5, interest: 1-5 }]`",
              "description": ""
            },
            {
              "name": "`projectPhases[]`",
              "required": true,
              "type": "`string[]`",
              "description": ""
            },
            {
              "name": "`commsCadence`",
              "required": true,
              "type": "`Record<string, string>`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "commsPlan[]",
              "description": "`{ stakeholderId: uuid, channel, frequency, owner, template, nextDue? }`"
            },
            {
              "name": "raciOverlap[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Stakeholder communication planning, executive comms, RACI overlap detection.",
          "examplePrompt": "Produce a comms cadence plan for executive and delivery stakeholders with RACI overlap flags using `stakeholder_and_comms_planner`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 3,
      "name": "Financials, Project Costs, Margin & Funding",
      "toolCount": 4,
      "package": "packages/skills-commercial",
      "hitl": "",
      "tools": [
        {
          "name": "ratecard_and_resource_cost_modeler",
          "purpose": "Blended rate, role cost model, monthly burn and gross-margin quote.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`roles[]`",
              "required": true,
              "type": "`array[{ role, rate: number >=0, allocationPct: number (0-100) }]`",
              "description": ""
            },
            {
              "name": "`onshoreOffshoreMix`",
              "required": true,
              "type": "`number` (0-1)",
              "description": ""
            },
            {
              "name": "`marginTargetPct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            },
            {
              "name": "`overheadPct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "blendedRate",
              "description": "`number` (>=0)"
            },
            {
              "name": "costModel[]",
              "description": "`{ role, monthlyCost: number >=0 }`"
            },
            {
              "name": "monthlyBurn",
              "description": "`number` (>=0)"
            },
            {
              "name": "quote",
              "description": "`{ revenue, cost, grossMarginPct }`"
            }
          ],
          "whereToUse": "Rate card modeling, burn rate calculation, commercial quotes, margin analysis.",
          "examplePrompt": "Model monthly burn and gross margin for a 6-squad delivery program using `ratecard_and_resource_cost_modeler`.",
          "hitl": false
        },
        {
          "name": "budget_and_evm_controller",
          "purpose": "Full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with variance-threshold status.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`pv`",
              "required": true,
              "type": "`number`",
              "description": ""
            },
            {
              "name": "`ev`",
              "required": true,
              "type": "`number`",
              "description": ""
            },
            {
              "name": "`ac`",
              "required": true,
              "type": "`number`",
              "description": ""
            },
            {
              "name": "`bac`",
              "required": true,
              "type": "`number`",
              "description": ""
            },
            {
              "name": "`periodLabel`",
              "required": true,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "cv",
              "description": "`number\\|null` (Cost Variance)"
            },
            {
              "name": "sv",
              "description": "`number` (Schedule Variance)"
            },
            {
              "name": "cpi",
              "description": "`number\\|null` (Cost Performance Index)"
            },
            {
              "name": "spi",
              "description": "`number` (Schedule Performance Index)"
            },
            {
              "name": "eac",
              "description": "`number\\|null` (Estimate at Completion)"
            },
            {
              "name": "etc",
              "description": "`number\\|null` (Estimate to Complete)"
            },
            {
              "name": "vac",
              "description": "`number\\|null` (Variance at Completion)"
            },
            {
              "name": "tcpi",
              "description": "`number\\|null` (To Complete Performance Index)"
            },
            {
              "name": "status",
              "description": "`\"ON_TRACK\" \\| \"AT_RISK\" \\| \"OFF_TRACK\"`"
            }
          ],
          "whereToUse": "EVM health checks, cost/schedule variance analysis, forecast-at-completion, project financial controls.",
          "examplePrompt": "Compute EVM health (CPI/SPI) and forecast Estimate at Completion (EAC) using `budget_and_evm_controller`.",
          "hitl": false
        },
        {
          "name": "funding_and_milestone_billing_planner",
          "purpose": "CapEx/OpEx funding tranches and milestone invoicing schedule with spend controls.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`totalBudget`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`tranches[]`",
              "required": true,
              "type": "`array[{ name, pct: number (0-100), gateCriteria[] }]`",
              "description": ""
            },
            {
              "name": "`milestones[]`",
              "required": true,
              "type": "`array[{ name, date: datetime, deliverable }]`",
              "description": ""
            },
            {
              "name": "`capexOpexSplit`",
              "required": true,
              "type": "`tuple[number, number]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "fundingPlan[]",
              "description": "`{ tranche, amount: number >=0, gateCriteria[], status: \"planned\"\\|\"released\"\\|\"withheld\" }`"
            },
            {
              "name": "invoiceSchedule[]",
              "description": "`{ milestone, amount: number >=0, dueDate: datetime, type: \"CapEx\"\\|\"OpEx\" }`"
            }
          ],
          "whereToUse": "Funding tranche planning, milestone billing, CapEx/OpEx budgeting, spend controls.",
          "examplePrompt": "Lay out CapEx funding tranches tied to milestone gates with spend controls using `funding_and_milestone_billing_planner`.",
          "hitl": false
        },
        {
          "name": "cost_of_delay_and_roi_calculator",
          "purpose": "WSJF, CD3, NPV, payback period and ROI% cost-of-delay calculator.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`valuePerPeriod`",
              "required": true,
              "type": "`number`",
              "description": ""
            },
            {
              "name": "`delayPeriods`",
              "required": true,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`investment`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`cashflows[]`",
              "required": true,
              "type": "`array[{ period: int >=0, amount }]`",
              "description": ""
            },
            {
              "name": "`discountRate`",
              "required": true,
              "type": "`number`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "wsjf",
              "description": "`number` (Weighted Shortest Job First)"
            },
            {
              "name": "cd3",
              "description": "`number` (Cost of Delay divided by Duration cubed)"
            },
            {
              "name": "npv",
              "description": "`number` (Net Present Value)"
            },
            {
              "name": "paybackPeriod",
              "description": "`number\\|null`"
            },
            {
              "name": "roiPct",
              "description": "`number`"
            }
          ],
          "whereToUse": "Initiative prioritization, ROI analysis, cost of delay, portfolio ranking.",
          "examplePrompt": "Rank a portfolio of initiatives by WSJF and cost of delay using `cost_of_delay_and_roi_calculator`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 4,
      "name": "Product Strategy, Roadmaps & Master Project Planner",
      "toolCount": 3,
      "package": "packages/skills-roadmaps-vsm",
      "hitl": "",
      "tools": [
        {
          "name": "product_roadmap_builder",
          "purpose": "Outcome-based Now/Next/Later roadmaps aligned to strategic themes & OKRs.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`objectives[]`",
              "required": true,
              "type": "`array[{ id: uuid, outcome, successMetric }]`",
              "description": ""
            },
            {
              "name": "`initiatives[]`",
              "required": true,
              "type": "`array[{ id, objectiveId?, effort, value }]`",
              "description": ""
            },
            {
              "name": "`timeframe`",
              "required": true,
              "type": "`\"quarterly\"\\",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "roadmap[]",
              "description": "`{ horizon: \"Now\"\\|\"Next\"\\|\"Later\", items[]: { id, initiativeId, outcome, targetDate? }, metrics[] }`"
            }
          ],
          "whereToUse": "Product roadmap creation, OKR alignment, horizon planning.",
          "examplePrompt": "Build a Now/Next/Later roadmap for Q3 OKRs using `product_roadmap_builder`.",
          "hitl": false
        },
        {
          "name": "team_and_art_roadmap_planner",
          "purpose": "Multi-squad / SAFe ART Program Board swimlanes with cross-team dependencies and capacity bottleneck detection.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`squads[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, capacity: number >=0 }]`",
              "description": ""
            },
            {
              "name": "`dependencies[]`",
              "required": true,
              "type": "`array[{ from: uuid, to: uuid, type }]`",
              "description": ""
            },
            {
              "name": "`piCadenceWeeks`",
              "required": true,
              "type": "`number` (int, positive)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "programBoard[]",
              "description": "`{ squadId, piObjectives[], dependenciesOnOtherSquads[] }`"
            },
            {
              "name": "crossTeamDependencies[]",
              "description": "`string[]`"
            },
            {
              "name": "syncCadence",
              "description": "`string`"
            }
          ],
          "whereToUse": "SAFe PI planning, program board creation, dependency management, multi-squad coordination.",
          "examplePrompt": "Lay out an ART Program Board with dependency swimlanes for a PI using `team_and_art_roadmap_planner`.",
          "hitl": false
        },
        {
          "name": "master_project_planner",
          "purpose": "Deterministic CPM forward/backward pass (ES/EF/LS/LF, floats, critical path), cycle detection, baseline variance, and crashing/fast-tracking compression.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`tasks[]`",
              "required": true,
              "type": "`array[{ id, name, durationDays: int positive, dependencies[], resources[] }]`",
              "description": ""
            },
            {
              "name": "`baseline`",
              "required": false,
              "type": "`Record<string, number>`",
              "description": ""
            },
            {
              "name": "`resourceConstraints`",
              "required": true,
              "type": "`Record<string, number>`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "criticalPath",
              "description": "`string[]`"
            },
            {
              "name": "totalFloat",
              "description": "`Record<string, number>`"
            },
            {
              "name": "taskSchedule[]",
              "description": "`{ taskId, es, ef, ls, lf, totalFloat, freeFloat, isCritical }`"
            },
            {
              "name": "resourceLeveledSchedule[]",
              "description": "`{ task, start, end, resource }`"
            },
            {
              "name": "baselineVariance[]",
              "description": "`{ task, baselineDays, actualDays, variance }`"
            },
            {
              "name": "compressionOptions[]",
              "description": "`{ option, daysSaved, costIncrease }`"
            }
          ],
          "whereToUse": "CPM scheduling, critical path analysis, schedule compression, resource leveling.",
          "examplePrompt": "Run a CPM schedule showing the critical path and total float for each activity using `master_project_planner`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 5,
      "name": "Value Stream Management & Lean Flow",
      "toolCount": 3,
      "package": "packages/skills-roadmaps-vsm",
      "hitl": "",
      "tools": [
        {
          "name": "value_stream_mapper",
          "purpose": "Idea-to-production value stream map: total process/lead time, rolled %C&A, and flow efficiency PT/LT.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`processSteps[]`",
              "required": true,
              "type": "`array[{ id, name, processTimeHours, waitTimeHours, cAndAPercent: 0-100 }]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "totalLeadTimeHours",
              "description": "`number` (>=0)"
            },
            {
              "name": "totalProcessTimeHours",
              "description": "`number` (>=0)"
            },
            {
              "name": "pctCAndA",
              "description": "`number` (0-100)"
            },
            {
              "name": "flowEfficiencyPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "valueAddedRatio",
              "description": "`number` (0-100)"
            },
            {
              "name": "steps[]",
              "description": "`{ id, leadTimeSharePct: 0-100 }`"
            }
          ],
          "whereToUse": "VSM mapping, lead time analysis, flow efficiency measurement, % complete & accurate.",
          "examplePrompt": "Map idea-to-production lead time and rolled % complete & accurate using `value_stream_mapper`.",
          "hitl": false
        },
        {
          "name": "bottleneck_and_waste_analyzer",
          "purpose": "Little's Law constraint analysis with queue/rework waste classification and recommended WIP limits.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`queueLengths`",
              "required": true,
              "type": "`Record<string, number >=0>`",
              "description": ""
            },
            {
              "name": "`cycleTimes`",
              "required": true,
              "type": "`Record<string, number >=0>`",
              "description": ""
            },
            {
              "name": "`wip`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "bottleneckStepId",
              "description": "`string\\|null`"
            },
            {
              "name": "wasteTypes[]",
              "description": "`(\"WAITING\"\\|\"REWORK\"\\|\"OVERPRODUCTION\"\\|\"HANDOFF\")[]`"
            },
            {
              "name": "littleLawValidation",
              "description": "`{ L, lambda, W, consistent: boolean }`"
            },
            {
              "name": "recommendedWipLimits",
              "description": "`Record<string, int >=0>`"
            }
          ],
          "whereToUse": "Bottleneck identification, waste classification, WIP limit setting, Little's Law validation.",
          "examplePrompt": "Classify rework waste and set recommended WIP limits via Little's Law using `bottleneck_and_waste_analyzer`.",
          "hitl": false
        },
        {
          "name": "flow_efficiency_optimizer",
          "purpose": "Simulates queue reduction, rework elimination, and batch-size improvements to forecast lead-time savings.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`currentVsm`",
              "required": true,
              "type": "`ValueStreamMapperOutput`",
              "description": ""
            },
            {
              "name": "`wipLimits`",
              "required": false,
              "type": "`Record<string, number >=0>`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "optimizedWipLimits",
              "description": "`Record<string, number >=0>`"
            },
            {
              "name": "expectedFlowEfficiencyPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "experiments[]",
              "description": "`{ hypothesis, change, successMetric }`"
            }
          ],
          "whereToUse": "Flow improvement experiments, batch size optimization, lead-time reduction forecasting.",
          "examplePrompt": "Forecast lead-time savings from halving the average batch size using `flow_efficiency_optimizer`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 6,
      "name": "Backlog Engineering & Product Discovery",
      "toolCount": 3,
      "package": "packages/skills-agile-delivery",
      "hitl": "",
      "tools": [
        {
          "name": "epic_and_story_decomposer",
          "purpose": "Breaks Initiatives/PRDs/SOW deliverables into Epics → Features → Vertical-Sliced User Stories → Subtasks (MoSCoW / XP).",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`initiative`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`methodology`",
              "required": true,
              "type": "`Methodology`",
              "description": ""
            },
            {
              "name": "`userPersonas[]`",
              "required": true,
              "type": "`array[{ name, goal, pain }]`",
              "description": ""
            },
            {
              "name": "`sizeCap`",
              "required": false,
              "type": "`number` (int, positive)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "epics[]",
              "description": "`{ id: uuid, name, objective }`"
            },
            {
              "name": "features[]",
              "description": "`{ id: uuid, epicId, name }`"
            },
            {
              "name": "stories[]",
              "description": "`{ id: uuid, featureId, title, description, sizePoints: int positive, moscoW: \"M\"\\|\"S\"\\|\"C\"\\|\"W\", persona }`"
            },
            {
              "name": "subtasks[]",
              "description": "`{ id: uuid, storyId, name }`"
            }
          ],
          "whereToUse": "PRD decomposition, user story writing, MoSCoW prioritization, backlog creation.",
          "examplePrompt": "Decompose a PRD into vertical-sliced user stories with MoSCoW prioritization using `epic_and_story_decomposer`.",
          "hitl": false
        },
        {
          "name": "acceptance_criteria_and_bdd_writer",
          "purpose": "Generates strict Gherkin Given/When/Then scenarios, negative/edge cases, and NFRs for security, performance, and WCAG 2.2.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`story`",
              "required": true,
              "type": "`{ id: uuid, title, description }`",
              "description": ""
            },
            {
              "name": "`nfrs[]`",
              "required": true,
              "type": "`array[{ type: \"performance\"\\",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "gherkin[]",
              "description": "`{ scenario, given, when, then }`"
            },
            {
              "name": "nfrTestabilityScore",
              "description": "`number` (0-100)"
            },
            {
              "name": "automatable",
              "description": "`boolean`"
            }
          ],
          "whereToUse": "BDD scenario writing, acceptance criteria, test automation planning, NFR documentation.",
          "examplePrompt": "Write Gherkin scenarios plus negative and edge cases for a checkout user story using `acceptance_criteria_and_bdd_writer`.",
          "hitl": false
        },
        {
          "name": "backlog_hygiene_and_readiness_auditor",
          "purpose": "Enforces Definition of Ready, flags stale items, missing estimates, orphan tasks, and duplicates.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`backlogItems[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, description, size: int positive, ac: boolean, priority: int positive, estimate: number >=0, owner }]`",
              "description": ""
            },
            {
              "name": "`dorChecklist[]`",
              "required": true,
              "type": "`string[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "dorResults[]",
              "description": "`{ itemId: uuid, ready: boolean, missing[] }`"
            },
            {
              "name": "readinessPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "recommendations[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Backlog grooming, DoR enforcement, stale item detection, orphan task cleanup.",
          "examplePrompt": "Audit the backlog for DoR compliance and surface stale or orphaned items using `backlog_hygiene_and_readiness_auditor`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 7,
      "name": "Sprint / PI Planning & Estimation",
      "toolCount": 4,
      "package": "packages/skills-agile-delivery",
      "hitl": "",
      "tools": [
        {
          "name": "team_capacity_and_roster_calculator",
          "purpose": "Computes net sprint/PI capacity factoring PTO, bank holidays, focus factor, BAU tax, and onboarding ramp-up.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`teamMembers[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, role, focusFactorPct: 0-100 }]`",
              "description": ""
            },
            {
              "name": "`pto[]`",
              "required": true,
              "type": "`array[{ memberId: uuid, days: int >=0 }]`",
              "description": ""
            },
            {
              "name": "`holidays[]`",
              "required": true,
              "type": "`datetime[]`",
              "description": ""
            },
            {
              "name": "`baUTaxPct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            },
            {
              "name": "`rampUpPct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            },
            {
              "name": "`sprintLengthDays`",
              "required": true,
              "type": "`number` (int, positive)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "grossCapacityHours",
              "description": "`number` (>=0)"
            },
            {
              "name": "effectiveCapacityHours",
              "description": "`number` (>=0)"
            },
            {
              "name": "roster[]",
              "description": "`{ memberId, availableDays, capacityHours }`"
            }
          ],
          "whereToUse": "Sprint capacity planning, PI capacity, roster planning, availability forecasting.",
          "examplePrompt": "Compute net PI capacity for an 8-person squad with PTO and BAU tax using `team_capacity_and_roster_calculator`.",
          "hitl": false
        },
        {
          "name": "velocity_and_predictability_analyzer",
          "purpose": "Rolling 3–6 sprint velocity, standard deviation, commitment-to-completion reliability %, and forecast range.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`historicalVelocities[]`",
              "required": true,
              "type": "`array[number >=0]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "averageVelocity",
              "description": "`number` (>=0)"
            },
            {
              "name": "stdDev",
              "description": "`number` (>=0)"
            },
            {
              "name": "predictabilityPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "forecastRange",
              "description": "`tuple[number >=0, number >=0]`"
            }
          ],
          "whereToUse": "Velocity tracking, predictability measurement, sprint forecasting.",
          "examplePrompt": "Analyze rolling velocity and produce a forecast range for the next sprint using `velocity_and_predictability_analyzer`.",
          "hitl": false
        },
        {
          "name": "story_point_and_complexity_calibrator",
          "purpose": "Anchors candidate stories against historical reference baselines to flag estimation drift.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`stories[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, description }]`",
              "description": ""
            },
            {
              "name": "`referenceStoryId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`referencePoints`",
              "required": true,
              "type": "`number` (int, positive)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "calibrated[]",
              "description": "`{ id: uuid, points: \"1\"\\|\"2\"\\|\"3\"\\|\"5\"\\|\"8\"\\|\"13\"\\|\"21\", rationale }`"
            },
            {
              "name": "outliers[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Story point calibration, estimation consistency, planning poker anchoring.",
          "examplePrompt": "Calibrate a candidate story's points against historical reference baselines using `story_point_and_complexity_calibrator`.",
          "hitl": false
        },
        {
          "name": "sprint_and_pi_plan_synthesizer",
          "purpose": "Drafts outcome-driven Sprint Goals and SAFe PI Objectives aligned to milestone plans and net capacity.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`backlog[]`",
              "required": true,
              "type": "`array[{ id: uuid, sizePoints: int positive, priority: int positive, ready: boolean }]`",
              "description": ""
            },
            {
              "name": "`capacityHours`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`sprintGoal`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`piObjectives[]`",
              "required": false,
              "type": "`string[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "sprintGoal",
              "description": "`string`"
            },
            {
              "name": "committedStories[]",
              "description": "`{ id: uuid, sizePoints: int positive }`"
            },
            {
              "name": "committedPoints",
              "description": "`number` (>=0)"
            },
            {
              "name": "capacityUtilizationPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "carryOver[]",
              "description": "`string[]`"
            },
            {
              "name": "piObjectivesMapping",
              "description": "`Record<string, string[]>`"
            }
          ],
          "whereToUse": "Sprint planning, PI objective setting, capacity-based commitment, carry-over management.",
          "examplePrompt": "Draft PI Objectives for the upcoming PI aligned to milestone plans using `sprint_and_pi_plan_synthesizer`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 8,
      "name": "Agile Execution & Daily Flow Operations",
      "toolCount": 4,
      "package": "packages/skills-agile-delivery",
      "hitl": "",
      "tools": [
        {
          "name": "daily_standup_and_async_check_in_synthesizer",
          "purpose": "Correlates Git PRs, CI/CD build runs, and tracker ticket transitions into blocker-first standup updates.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`prs[]`",
              "required": true,
              "type": "`array[{ id: uuid, number: int positive, title, author: uuid, status: \"open\\",
              "description": ""
            },
            {
              "name": "`ciRuns[]`",
              "required": true,
              "type": "`array[{ id: uuid, pipeline, status: \"passing\\",
              "description": ""
            },
            {
              "name": "`ticketTransitions[]`",
              "required": true,
              "type": "`array[{ ticketId: uuid, fromStatus, toStatus, transitionedAt, transitionedBy }]`",
              "description": ""
            },
            {
              "name": "`teamMembers[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, role, focusFactorPct }]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "standupUpdates[]",
              "description": "`{ memberId, memberName, yesterday, today, blockers[] }`"
            },
            {
              "name": "blockers[]",
              "description": "`{ id: uuid, description, ownerId, severity: \"low\\|medium\\|high\", acknowledged }`"
            },
            {
              "name": "ciFailures[]",
              "description": "`{ pipeline, durationMinutes, relatedWorkItemId? }`"
            },
            {
              "name": "prStatus[]",
              "description": "`{ prNumber, title, author, status, ciStatus, linkedWorkItemId? }`"
            }
          ],
          "whereToUse": "Daily standup synthesis, blocker identification, CI failure correlation, PR status aggregation.",
          "examplePrompt": "Synthesize a blocker-first standup update from open PRs and ticket transitions using `daily_standup_and_async_check_in_synthesizer`.",
          "hitl": false
        },
        {
          "name": "aging_wip_and_blocker_detector",
          "purpose": "Flags items exceeding cycle-time SLA thresholds and unacknowledged blockers.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`workItems[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, status, cycleTimeHours, enteredStatusAt, assigneeId? }]`",
              "description": ""
            },
            {
              "name": "`cycleTimeSlaHours`",
              "required": true,
              "type": "`number` (positive)",
              "description": ""
            },
            {
              "name": "`blockers[]`",
              "required": true,
              "type": "`array[{ id, workItemId, description, acknowledged, acknowledgedAt? }]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "agingItems[]",
              "description": "`{ itemId, title, cycleTimeHours, slaHours, overByHours, assigneeId? }`"
            },
            {
              "name": "unacknowledgedBlockers[]",
              "description": "`{ blockerId, workItemId, description, ageHours }`"
            },
            {
              "name": "escalations[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Aging WIP identification, blocker escalation, SLA breach detection, flow governance.",
          "examplePrompt": "Flag WIP items past their cycle-time SLA and unacknowledged blockers using `aging_wip_and_blocker_detector`.",
          "hitl": false
        },
        {
          "name": "scope_creep_and_churn_guard",
          "purpose": "Tracks mid-sprint scope additions, removals, and point re-estimates against sprint commitment baselines.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`initialCommitmentPoints`",
              "required": true,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`additions[]`",
              "required": true,
              "type": "`array[{ id, title, sizePoints, addedAt }]`",
              "description": ""
            },
            {
              "name": "`removals[]`",
              "required": true,
              "type": "`array[{ id, title, sizePoints, removedAt }]`",
              "description": ""
            },
            {
              "name": "`reEstimates[]`",
              "required": true,
              "type": "`array[{ id, title, oldPoints, newPoints, reEstimatedAt }]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "scopeCreepPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "churnPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "netPointChange",
              "description": "`number` (int)"
            },
            {
              "name": "withinBaseline",
              "description": "`boolean`"
            },
            {
              "name": "additionsPoints",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "removalsPoints",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "reEstimateDelta",
              "description": "`number` (int)"
            }
          ],
          "whereToUse": "Scope creep detection, sprint churn monitoring, commitment protection.",
          "examplePrompt": "Detect mid-sprint scope creep and point churn versus the sprint commitment baseline using `scope_creep_and_churn_guard`.",
          "hitl": false
        },
        {
          "name": "pr_to_workitem_traceability_auditor",
          "purpose": "Verifies commits/PRs link to valid work items and approved Epic/SOW scope.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`prs[]`",
              "required": true,
              "type": "`array[{ id: uuid, number: int positive, title, author: uuid, linkedWorkItemId?, linkedEpicId?, linkedSowId? }]`",
              "description": ""
            },
            {
              "name": "`workItems[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, status }]`",
              "description": ""
            },
            {
              "name": "`epics[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, approved: boolean }]`",
              "description": ""
            },
            {
              "name": "`sows[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, approved: boolean }]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "traceabilityResults[]",
              "description": "`{ prNumber, linkedWorkItem, linkedEpic, linkedSow, traceable }`"
            },
            {
              "name": "unlinkedPRs[]",
              "description": "`{ prNumber, title }`"
            },
            {
              "name": "untrackedWorkItems[]",
              "description": "`{ itemId, title }`"
            },
            {
              "name": "traceabilityPct",
              "description": "`number` (0-100)"
            }
          ],
          "whereToUse": "PR traceability audits, commit-to-work-item linking, scope compliance verification.",
          "examplePrompt": "Audit that every merged PR in the sprint traces to an approved work item using `pr_to_workitem_traceability_auditor`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 9,
      "name": "Quality, Security, Compliance & Release Readiness",
      "toolCount": 3,
      "package": "packages/skills-agile-delivery",
      "hitl": "",
      "tools": [
        {
          "name": "dod_and_gate_compliance_verifier",
          "purpose": "Verifies Definition of Done: automated tests, peer review approvals, SAST/DAST scans, SOC2/ISO27001/GDS evidence, documentation.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`workItem`",
              "required": true,
              "type": "`{ id: uuid, title, type }`",
              "description": ""
            },
            {
              "name": "`automatedTestsPassed`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            },
            {
              "name": "`testCoveragePct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            },
            {
              "name": "`peerReviewApproved`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            },
            {
              "name": "`sastScanPassed`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            },
            {
              "name": "`dastScanPassed`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            },
            {
              "name": "`complianceEvidence[]`",
              "required": true,
              "type": "`array[{ framework, evidenceId, valid }]`",
              "description": ""
            },
            {
              "name": "`documentationComplete`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "dodPassed",
              "description": "`boolean`"
            },
            {
              "name": "gateResults[]",
              "description": "`{ gate, passed: boolean, evidence }`"
            },
            {
              "name": "missingEvidence[]",
              "description": "`string[]`"
            },
            {
              "name": "complianceScore",
              "description": "`number` (0-100)"
            }
          ],
          "whereToUse": "DoD gate checks, release readiness verification, compliance evidence validation.",
          "examplePrompt": "Verify the DoD gate (tests, reviews, SAST/DAST, evidence) before a release using `dod_and_gate_compliance_verifier`.",
          "hitl": false
        },
        {
          "name": "release_notes_and_changelog_generator",
          "purpose": "Synthesizes merged PRs and completed tickets into technical changelogs, ops notes, and customer/citizen-facing release notes.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`mergedPRs[]`",
              "required": true,
              "type": "`array[{ id, number: int positive, title, author, mergedAt, labels[] }]`",
              "description": ""
            },
            {
              "name": "`completedTickets[]`",
              "required": true,
              "type": "`array[{ id, title, type: \"feature\"\\",
              "description": ""
            },
            {
              "name": "`version`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`releaseDate`",
              "required": true,
              "type": "`datetime`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "changelog",
              "description": "`string` (technical changelog)"
            },
            {
              "name": "opsNotes",
              "description": "`string` (operations notes)"
            },
            {
              "name": "customerReleaseNotes",
              "description": "`string` (customer-facing notes)"
            },
            {
              "name": "breakingChanges[]",
              "description": "`string[]`"
            },
            {
              "name": "featureCount",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "bugFixCount",
              "description": "`number` (int, >=0)"
            }
          ],
          "whereToUse": "Release notes generation, changelog creation, customer communications, ops handoff.",
          "examplePrompt": "Generate citizen-facing release notes from the last two weeks of merged PRs using `release_notes_and_changelog_generator`.",
          "hitl": false
        },
        {
          "name": "deployment_risk_and_readiness_scorer",
          "purpose": "Scores release risk by diff size, critical module churn, test coverage delta, and rollback readiness.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`diffSizeLines`",
              "required": true,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`criticalModuleCount`",
              "required": true,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`testCoverageDeltaPct`",
              "required": true,
              "type": "`number` (-100 to 100)",
              "description": ""
            },
            {
              "name": "`rollbackPlanExists`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            },
            {
              "name": "`featureFlagsCount`",
              "required": true,
              "type": "`number` (int, >=0)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "riskScore",
              "description": "`number` (0-100)"
            },
            {
              "name": "riskLevel",
              "description": "`\"LOW\"\\|\"MEDIUM\"\\|\"HIGH\"\\|\"CRITICAL\"`"
            },
            {
              "name": "riskFactors[]",
              "description": "`string[]`"
            },
            {
              "name": "readinessChecklist[]",
              "description": "`{ item, passed: boolean }`"
            }
          ],
          "whereToUse": "Release risk scoring, go/no-go decisions, deployment readiness, rollback planning.",
          "examplePrompt": "Score release risk ahead of a production deploy and recommend go/no-go using `deployment_risk_and_readiness_scorer`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 10,
      "name": "ITIL 4 & ServiceOps Bridge",
      "toolCount": 2,
      "package": "packages/skills-agile-delivery",
      "hitl": "",
      "tools": [
        {
          "name": "change_enablement_and_cab_assessor",
          "purpose": "Classifies ITIL 4 Standard/Normal/Emergency changes, evaluates CAB readiness, blast radius, and backout plans.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`changeType`",
              "required": true,
              "type": "`\"standard\"\\",
              "description": ""
            },
            {
              "name": "`affectedServices[]`",
              "required": true,
              "type": "`string[]` (min 1)",
              "description": ""
            },
            {
              "name": "`blastRadius`",
              "required": true,
              "type": "`\"localized\"\\",
              "description": ""
            },
            {
              "name": "`backoutPlanExists`",
              "required": true,
              "type": "`boolean`",
              "description": ""
            },
            {
              "name": "`cabApproval[]`",
              "required": true,
              "type": "`array[{ approverId: uuid, name, role, approved }]`",
              "description": ""
            },
            {
              "name": "`changeWindow`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "changeCategory",
              "description": "`string`"
            },
            {
              "name": "cabReady",
              "description": "`boolean`"
            },
            {
              "name": "blastRadiusAssessment",
              "description": "`string`"
            },
            {
              "name": "backoutPlanValid",
              "description": "`boolean`"
            },
            {
              "name": "recommendedApprovers[]",
              "description": "`string[]`"
            },
            {
              "name": "riskLevel",
              "description": "`\"LOW\"\\|\"MEDIUM\"\\|\"HIGH\"`"
            }
          ],
          "whereToUse": "ITIL change management, CAB readiness assessment, change classification, backout planning.",
          "examplePrompt": "Classify a proposed change as Standard / Normal / Emergency for CAB review using `change_enablement_and_cab_assessor`.",
          "hitl": false
        },
        {
          "name": "incident_and_problem_flow_correlator",
          "purpose": "Correlates production incidents/problems back to backlog technical debt items, root-cause trends, and DORA MTTR/CFR impact.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`incidents[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, severity: \"P1\"\\",
              "description": ""
            },
            {
              "name": "`problems[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, rootCause, status }]`",
              "description": ""
            },
            {
              "name": "`techDebtItems[]`",
              "required": true,
              "type": "`array[{ id, title, severity, linkedProblemId? }]`",
              "description": ""
            },
            {
              "name": "`mttrMinutes`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`cfrPct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "correlations[]",
              "description": "`{ incidentId, linkedProblemId?, linkedTechDebtId?, correlationType }`"
            },
            {
              "name": "rootCauseTrends[]",
              "description": "`string[]`"
            },
            {
              "name": "doraImpact",
              "description": "`{ mttrMinutes, cfrPct }`"
            },
            {
              "name": "recommendedActions[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Incident-to-tech-debt correlation, problem management, root cause analysis, DORA impact tracking.",
          "examplePrompt": "Correlate a P1 incident to related tech-debt items and MTTR impact using `incident_and_problem_flow_correlator`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 11,
      "name": "Metrics, Monte Carlo Forecasting & DORA",
      "toolCount": 3,
      "package": "packages/skills-metrics-reporting",
      "hitl": "",
      "tools": [
        {
          "name": "flow_metrics_engine",
          "purpose": "Computes Cycle Time / Lead Time percentiles (P50/P85/P95), Throughput, WIP count, Flow Efficiency, and Aging WIP.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`workItems[]`",
              "required": true,
              "type": "`array[{ id, title, status, createdAt, startedAt?, completedAt?, enteredStatusAt, cycleTimeHours?, leadTimeHours? }]`",
              "description": ""
            },
            {
              "name": "`timeWindowStart`",
              "required": true,
              "type": "`datetime`",
              "description": ""
            },
            {
              "name": "`timeWindowEnd`",
              "required": true,
              "type": "`datetime`",
              "description": ""
            },
            {
              "name": "`workflowStates[]`",
              "required": false,
              "type": "`string[]`",
              "description": ""
            },
            {
              "name": "`wipLimit`",
              "required": false,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "cycleTime",
              "description": "`{ p50, p85, p95, mean }`"
            },
            {
              "name": "leadTime",
              "description": "`{ p50, p85, p95, mean }`"
            },
            {
              "name": "throughput",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "wipCount",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "flowEfficiencyPct",
              "description": "`number` (0-100)"
            },
            {
              "name": "agingWip[]",
              "description": "`{ itemId, title, cycleTimeHours, overByHours }`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Cycle time analysis, flow efficiency, WIP monitoring, aging work identification.",
          "examplePrompt": "Compute cycle-time percentiles and aging WIP for the current board using `flow_metrics_engine`.",
          "hitl": false
        },
        {
          "name": "monte_carlo_delivery_forecaster",
          "purpose": "Runs seeded 10,000-trial throughput simulations for completion-date and throughput forecasting with cold-start fallback.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`historicalThroughput[]`",
              "required": true,
              "type": "`array[number >=0]`",
              "description": ""
            },
            {
              "name": "`mode`",
              "required": true,
              "type": "`\"forecast-completion-date\"\\",
              "description": ""
            },
            {
              "name": "`itemsRemaining`",
              "required": false,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`targetDate`",
              "required": false,
              "type": "`datetime`",
              "description": ""
            },
            {
              "name": "`trials`",
              "required": false,
              "type": "`number` (int, positive, default 10000)",
              "description": ""
            },
            {
              "name": "`seed`",
              "required": false,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "trials",
              "description": "`number` (int, positive)"
            },
            {
              "name": "seed?",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "p50/p70/p85/p95",
              "description": "`{ completionDate?, itemCount? }`"
            },
            {
              "name": "coldStart",
              "description": "`boolean`"
            },
            {
              "name": "fallbackUsed",
              "description": "`boolean`"
            },
            {
              "name": "forecastSummary",
              "description": "`string`"
            },
            {
              "name": "confidenceInterval",
              "description": "`tuple[datetime?, datetime?]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Delivery date forecasting, throughput simulation, probabilistic planning, commitment setting.",
          "examplePrompt": "Run a seeded 10,000-trial completion-date forecast for the current backlog using `monte_carlo_delivery_forecaster`.",
          "hitl": false
        },
        {
          "name": "dora_and_devops_metrics_aggregator",
          "purpose": "Computes Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR and DORA Elite/High/Medium/Low tier.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`deployments[]`",
              "required": true,
              "type": "`array[{ id, environment, deployedAt, success, changeFailure? }]`",
              "description": ""
            },
            {
              "name": "`leadTimes[]`",
              "required": true,
              "type": "`array[{ id, minutes }]`",
              "description": ""
            },
            {
              "name": "`mttrMinutes`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`deploymentFrequencyPerWeek`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "deploymentFrequencyPerWeek",
              "description": "`number` (>=0)"
            },
            {
              "name": "leadTimeForChanges",
              "description": "`{ p50, p85, p95, mean }`"
            },
            {
              "name": "changeFailureRatePct",
              "description": "`number` (0-100)"
            },
            {
              "name": "mttrMinutes",
              "description": "`number` (>=0)"
            },
            {
              "name": "doraTier",
              "description": "`\"ELITE\"\\|\"HIGH\"\\|\"MEDIUM\"\\|\"LOW\"`"
            },
            {
              "name": "recommendations[]",
              "description": "`string[]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "DORA metrics calculation, DevOps performance assessment, tier classification, improvement recommendations.",
          "examplePrompt": "Compute the team's DORA tier and Change Failure Rate using `dora_and_devops_metrics_aggregator`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 12,
      "name": "Executive Delivery Reporting & Portfolio Governance",
      "toolCount": 2,
      "package": "packages/skills-metrics-reporting",
      "hitl": "",
      "tools": [
        {
          "name": "executive_steering_report_generator",
          "purpose": "Compiles Weekly/Monthly/Board/Client Delivery Reports with RAG status, PRINCE2 Highlight Report, milestone burnup, EVM health, Top RAIDs and Decisions Needed.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`reportType`",
              "required": true,
              "type": "`\"weekly\"\\",
              "description": ""
            },
            {
              "name": "`periodStart`",
              "required": true,
              "type": "`datetime`",
              "description": ""
            },
            {
              "name": "`periodEnd`",
              "required": true,
              "type": "`datetime`",
              "description": ""
            },
            {
              "name": "`squadName`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`milestones[]`",
              "required": true,
              "type": "`array[{ id, name, targetDate, completed, actualDate? }]`",
              "description": ""
            },
            {
              "name": "`raids[]`",
              "required": true,
              "type": "`array[{ id, type: \"risk\\",
              "description": ""
            },
            {
              "name": "`budget`",
              "required": true,
              "type": "`{ total, spent, bac, ev, pv, ac }`",
              "description": ""
            },
            {
              "name": "`decisionsNeeded[]`",
              "required": true,
              "type": "`array[{ id, title, description, dueDate }]`",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "reportId",
              "description": "`string` (uuid)"
            },
            {
              "name": "reportType",
              "description": "`\"weekly\"\\|\"monthly\"\\|\"board\"\\|\"client\"`"
            },
            {
              "name": "period",
              "description": "`{ start, end }`"
            },
            {
              "name": "ragStatus",
              "description": "`\"RED\"\\|\"AMBER\"\\|\"GREEN\"`"
            },
            {
              "name": "ragRationale",
              "description": "`string`"
            },
            {
              "name": "highlightReport",
              "description": "`{ projectStatus, milestoneSummary, topRisks[], decisionsRequired[] }`"
            },
            {
              "name": "milestoneBurnup[]",
              "description": "`{ milestone, plannedPct, actualPct }`"
            },
            {
              "name": "evmHealth",
              "description": "`{ cpi?, spi?, status }`"
            },
            {
              "name": "topRaids[]",
              "description": "`string[]`"
            },
            {
              "name": "decisionsNeeded[]",
              "description": "`string[]`"
            },
            {
              "name": "nextSteps[]",
              "description": "`string[]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Board reporting, executive dashboards, PRINCE2 highlight reports, stakeholder updates.",
          "examplePrompt": "Compile a board steering report with RAG status and top RAIDs using `executive_steering_report_generator`.",
          "hitl": false
        },
        {
          "name": "qbr_and_portfolio_rollup_synthesizer",
          "purpose": "Aggregates multi-squad KPIs, OKR progress, dependency risks and budget burn into QBR / Portfolio rollups.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`quarter`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`squads[]`",
              "required": true,
              "type": "`array[{ id: uuid, name, kpis: Record<string, number> }]`",
              "description": ""
            },
            {
              "name": "`okrs[]`",
              "required": true,
              "type": "`array[{ id, objective, keyResults[]: { id, target, current, confidence: 0-100 } }]`",
              "description": ""
            },
            {
              "name": "`dependencies[]`",
              "required": true,
              "type": "`array[{ id, from, to, type, risk: \"LOW\"\\",
              "description": ""
            },
            {
              "name": "`budgetBurn[]`",
              "required": true,
              "type": "`array[{ project, planned: number >=0, actual: number >=0 }]`",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "rollupId",
              "description": "`string` (uuid)"
            },
            {
              "name": "quarter",
              "description": "`string`"
            },
            {
              "name": "portfolioKpis",
              "description": "`Record<string, number>`"
            },
            {
              "name": "okrProgress[]",
              "description": "`{ objective, progressPct, status }`"
            },
            {
              "name": "dependencyRisks[]",
              "description": "`string[]`"
            },
            {
              "name": "budgetBurn[]",
              "description": "`{ project, variancePct, status }`"
            },
            {
              "name": "squadRollups[]",
              "description": "`{ squadId, squadName, kpiSummary }`"
            },
            {
              "name": "executiveSummary",
              "description": "`string`"
            },
            {
              "name": "recommendations[]",
              "description": "`string[]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "QBR preparation, portfolio rollup, OKR tracking, budget variance analysis.",
          "examplePrompt": "Synthesize a quarterly business review portfolio rollup across squads using `qbr_and_portfolio_rollup_synthesizer`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 13,
      "name": "Retrospectives & Continuous Improvement",
      "toolCount": 2,
      "package": "packages/skills-metrics-reporting",
      "hitl": "",
      "tools": [
        {
          "name": "retro_evidence_and_sentiment_gatherer",
          "purpose": "Synthesizes objective sprint evidence into structured prompts for 4Ls, Sailboat, Starfish and Mad/Sad/Glad retrospectives.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`sprintId`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`sprintGoal`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`carryoverRatePct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            },
            {
              "name": "`prReviewLatencyHours`",
              "required": true,
              "type": "`number` (>=0)",
              "description": ""
            },
            {
              "name": "`incidentCount`",
              "required": true,
              "type": "`number` (int, >=0)",
              "description": ""
            },
            {
              "name": "`scopeChurnPct`",
              "required": true,
              "type": "`number` (0-100)",
              "description": ""
            },
            {
              "name": "`teamSentiment[]`",
              "required": true,
              "type": "`array[{ memberId: uuid, sentiment: \"positive\\",
              "description": ""
            },
            {
              "name": "`format`",
              "required": true,
              "type": "`\"4Ls\"\\",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "evidenceId",
              "description": "`string` (uuid)"
            },
            {
              "name": "sprintId",
              "description": "`string`"
            },
            {
              "name": "format",
              "description": "`\"4Ls\"\\|\"sailboat\"\\|\"starfish\"\\|\"mad-sad-glad\"`"
            },
            {
              "name": "evidenceSummary",
              "description": "`{ carryoverRatePct, prReviewLatencyHours, incidentCount, scopeChurnPct }`"
            },
            {
              "name": "structuredPrompt",
              "description": "`string`"
            },
            {
              "name": "categories[]",
              "description": "`{ category, items[] }`"
            },
            {
              "name": "suggestedActions[]",
              "description": "`string[]`"
            },
            {
              "name": "sentimentSummary",
              "description": "`{ positive, neutral, negative }`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Retrospective preparation, sprint evidence gathering, sentiment analysis, retro facilitation.",
          "examplePrompt": "Gather objective sprint evidence to seed a 4Ls retrospective using `retro_evidence_and_sentiment_gatherer`.",
          "hitl": false
        },
        {
          "name": "retro_action_accountability_tracker",
          "purpose": "Tracks retrospective improvement commitments across sprints and measures subsequent flow/DORA improvement.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`retroId`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`actions[]`",
              "required": true,
              "type": "`array[{ id: uuid, title, owner, status: \"open\\",
              "description": ""
            },
            {
              "name": "`previousFlowMetrics`",
              "required": true,
              "type": "`{ flowEfficiencyPct, cycleTimeP95Hours, throughput }`",
              "description": ""
            },
            {
              "name": "`currentFlowMetrics`",
              "required": true,
              "type": "`{ flowEfficiencyPct, cycleTimeP95Hours, throughput }`",
              "description": ""
            },
            {
              "name": "`previousDora`",
              "required": true,
              "type": "`{ deploymentFrequencyPerWeek, leadTimeForChangesHours, changeFailureRatePct, mttrMinutes }`",
              "description": ""
            },
            {
              "name": "`currentDora`",
              "required": true,
              "type": "`{ deploymentFrequencyPerWeek, leadTimeForChangesHours, changeFailureRatePct, mttrMinutes }`",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "trackerId",
              "description": "`string` (uuid)"
            },
            {
              "name": "retroId",
              "description": "`string`"
            },
            {
              "name": "actionStatus[]",
              "description": "`{ id, status, completed, improvedMetric?, improvementPct? }`"
            },
            {
              "name": "overallImprovement",
              "description": "`{ flowEfficiencyDeltaPct, doraTierChange, mttrDeltaMinutes }`"
            },
            {
              "name": "atRiskActions[]",
              "description": "`string[]`"
            },
            {
              "name": "recommendations[]",
              "description": "`string[]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Retro action tracking, improvement measurement, DORA impact tracking, action accountability.",
          "examplePrompt": "Track retro action items and measure resulting DORA improvement across sprints using `retro_action_accountability_tracker`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 14,
      "name": "Document Exporters & Diagrams",
      "toolCount": 2,
      "package": "packages/exporters",
      "hitl": "",
      "tools": [
        {
          "name": "diagram_and_whiteboard_generator",
          "purpose": "Transforms roadmaps, VSM, WBS, SAFe PI boards and workflows into Miro / Mural / Lucidchart / Draw.io / Mermaid / PlantUML artifacts.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`diagramType`",
              "required": true,
              "type": "`\"roadmap\"\\",
              "description": ""
            },
            {
              "name": "`sourceData`",
              "required": true,
              "type": "`Record<string, unknown>`",
              "description": ""
            },
            {
              "name": "`format`",
              "required": true,
              "type": "`\"miro\"\\",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "artifactType",
              "description": "`string`"
            },
            {
              "name": "content",
              "description": "`string` (diagram content: XML, JSON, CSV, Mermaid, PlantUML)"
            },
            {
              "name": "bytes?",
              "description": "`Uint8Array`"
            },
            {
              "name": "fileName",
              "description": "`string` (e.g. `vsm.drawio`, `roadmap.mermaid`)"
            },
            {
              "name": "validation",
              "description": "`{ valid: boolean, errors: string[] }`"
            }
          ],
          "whereToUse": "Architecture diagrams, value stream maps, WBS trees, PI program boards, workflow visualization, whiteboard exports.",
          "examplePrompt": "Generate a Draw.io value-stream map from the current backlog flow using `diagram_and_whiteboard_generator` with format `drawio`.",
          "hitl": false
        },
        {
          "name": "document_exporter",
          "purpose": "Exports delivery documents (.docx, .xlsx, .pdf, markdown, json, csv) with HITL dry_run and audit logging.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`format`",
              "required": true,
              "type": "`\"docx\"\\",
              "description": ""
            },
            {
              "name": "`content`",
              "required": true,
              "type": "`Record<string, unknown>`",
              "description": ""
            },
            {
              "name": "`fileName`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [],
          "whereToUse": "SOW/charter export (.docx), EVM/bid packs (.xlsx), status reports (.pdf), data interchange (.json/.csv/.md).",
          "examplePrompt": "Export the EVM pack to `.xlsx` after confirming with `dryRun: false` using `document_exporter`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 15,
      "name": "Knowledge Base & RAG",
      "toolCount": 3,
      "package": "packages/rag",
      "hitl": "",
      "tools": [
        {
          "name": "knowledge_base_ingestor",
          "purpose": "Ingests delivery knowledge documents into the RAG index with citation preservation.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`documents[]`",
              "required": true,
              "type": "`array[{ id, title, content: string (min 1), metadata?: { sector?, client?, projectId?, artifactType?, confidentiality? } }]`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "indexedCount",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "docIds[]",
              "description": "`string[]`"
            },
            {
              "name": "chunksIndexed",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "citationsMap",
              "description": "`Record<string, { section, page }[]>`"
            }
          ],
          "whereToUse": "Document ingestion, knowledge base building, citation-enabled retrieval.",
          "examplePrompt": "Ingest a past SOW and its compliance review so later queries can cite it by source using `knowledge_base_ingestor`.",
          "hitl": false
        },
        {
          "name": "precedent_and_clause_retriever",
          "purpose": "Retrieves precedents and clauses via hybrid BM25+vector search with citations.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`query`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`artifactType`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`confidentiality`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`topK`",
              "required": false,
              "type": "`number` (int, positive, default 5)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "precedents[]",
              "description": "`{ docId, section, page, snippet, confidence, citation }`"
            },
            {
              "name": "clauses[]",
              "description": "`{ clauseId, text, sourceDoc, reuseCount }`"
            }
          ],
          "whereToUse": "Clause retrieval, precedent search, contract template discovery, legal research.",
          "examplePrompt": "Find the 'termination for convenience' clause across previous SOWs with source citations using `precedent_and_clause_retriever`.",
          "hitl": false
        },
        {
          "name": "project_memory_manager",
          "purpose": "Stores cross-sprint project memory decisions with recency-weighted retrieval.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`decision`",
              "required": true,
              "type": "`{ title: string (min 1), rationale: string (min 1), stakeholders: string[], sprint?, projectId }`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "memoryId",
              "description": "`string`"
            },
            {
              "name": "stored",
              "description": "`boolean`"
            },
            {
              "name": "retrievableQuery",
              "description": "`string`"
            },
            {
              "name": "crossSprintLinks[]",
              "description": "`string[]`"
            }
          ],
          "whereToUse": "Architecture decision recording, cross-sprint memory, institutional knowledge retention.",
          "examplePrompt": "Record a key architecture decision and retrieve it again next sprint with recency weighting using `project_memory_manager`.",
          "hitl": false
        }
      ]
    },
    {
      "number": 16,
      "name": "Agent Evaluation, Guardrails & Self-Audit",
      "toolCount": 2,
      "package": "packages/skills-evals",
      "hitl": "",
      "tools": [
        {
          "name": "artifact_quality_and_compliance_evaluator",
          "purpose": "Grades generated SOWs, stories, charters, and steering reports against sector rubrics, GDS 14-point / ISO / SOC2 standards, and completeness checklists.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`artifactId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`artifactType`",
              "required": true,
              "type": "`\"sow\"\\",
              "description": ""
            },
            {
              "name": "`content`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            },
            {
              "name": "`complianceFrameworks[]`",
              "required": false,
              "type": "`ComplianceFramework[]`",
              "description": ""
            },
            {
              "name": "`rubricId`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "evaluationId",
              "description": "`string` (uuid)"
            },
            {
              "name": "artifactId",
              "description": "`string` (uuid)"
            },
            {
              "name": "artifactType",
              "description": "`\"sow\"\\|\"user_story\"\\|\"charter\"\\|\"steering_report\"\\|\"other\"`"
            },
            {
              "name": "overallScore",
              "description": "`number` (int, 0-100)"
            },
            {
              "name": "grade",
              "description": "`\"A\"\\|\"B\"\\|\"C\"\\|\"D\"\\|\"F\"`"
            },
            {
              "name": "passed",
              "description": "`boolean`"
            },
            {
              "name": "completenessChecklist[]",
              "description": "`{ id, checked: boolean, detail }`"
            },
            {
              "name": "complianceResults[]",
              "description": "`{ framework, ruleId, passed: boolean, detail }`"
            },
            {
              "name": "recommendations[]",
              "description": "`string[]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Artifact quality grading, compliance checking, SOW review, document quality assurance.",
          "examplePrompt": "Grade a generated SOW against the `gds_14_point` rubric and completeness checklist using `artifact_quality_and_compliance_evaluator`.",
          "hitl": false
        },
        {
          "name": "hallucination_and_citation_verifier",
          "purpose": "Cross-checks financial figures, ticket IDs, dates, and RAG source citations against source tool outputs to flag unsupported claims.",
          "inputSchemaName": "",
          "inputFields": [
            {
              "name": "`claimText`",
              "required": true,
              "type": "`string` (min 1)",
              "description": ""
            },
            {
              "name": "`sourceOutputs[]`",
              "required": false,
              "type": "`array[Record<string, unknown>]` (default [])",
              "description": ""
            },
            {
              "name": "`entities[]`",
              "required": false,
              "type": "`array[\"financial_figure\"\\",
              "description": ""
            },
            {
              "name": "`sector`",
              "required": false,
              "type": "`Sector`",
              "description": ""
            },
            {
              "name": "`methodologies[]`",
              "required": false,
              "type": "`Methodology[]`",
              "description": ""
            },
            {
              "name": "`workspaceId`",
              "required": true,
              "type": "`string` (uuid)",
              "description": ""
            },
            {
              "name": "`dryRun`",
              "required": false,
              "type": "`boolean` (default true)",
              "description": ""
            },
            {
              "name": "`confirmationToken`",
              "required": false,
              "type": "`string`",
              "description": ""
            },
            {
              "name": "`idempotencyKey`",
              "required": false,
              "type": "`string`",
              "description": ""
            }
          ],
          "outputSchemaName": "",
          "outputFields": [
            {
              "name": "verificationId",
              "description": "`string` (uuid)"
            },
            {
              "name": "claimText",
              "description": "`string`"
            },
            {
              "name": "overallVerdict",
              "description": "`\"verified\"\\|\"unverified\"\\|\"unsupported\"\\|\"contradicted\"`"
            },
            {
              "name": "citationFidelity",
              "description": "`number` (0-1)"
            },
            {
              "name": "unsupportedCount",
              "description": "`number` (int, >=0)"
            },
            {
              "name": "flaggedClaims[]",
              "description": "`{ claim, status, reason, sourceMatch? }`"
            },
            {
              "name": "recommendations[]",
              "description": "`string[]`"
            },
            {
              "name": "terminology",
              "description": "`Record<string, string>`"
            }
          ],
          "whereToUse": "Fact-checking generated documents, citation verification, hallucination detection, audit trail validation.",
          "examplePrompt": "Verify financial figures and citations in a steering report against source tool outputs using `hallucination_and_citation_verifier`.",
          "hitl": false
        }
      ]
    }
  ],
  "trackerAdapters": [
    {
      "name": "Jira",
      "required": [
        "JIRA_BASE_URL",
        "JIRA_API_TOKEN (or JIRA_TOKEN)"
      ],
      "optional": [
        "JIRA_EMAIL",
        "CADENCE_WORKSPACE_ID"
      ],
      "fallback": "MockSandbox",
      "description": "Base URL e.g. https://{site}.atlassian.net/rest/api/3"
    },
    {
      "name": "Azure DevOps",
      "required": [
        "AZDO_ORG_URL",
        "AZDO_PAT"
      ],
      "optional": [
        "AZDO_PROJECT (default: default)"
      ],
      "fallback": "MockSandbox",
      "description": "https://dev.azure.com/{org}"
    },
    {
      "name": "GitHub",
      "required": [
        "GITHUB_TOKEN"
      ],
      "optional": [
        "GITHUB_OWNER (default: owner)",
        "GITHUB_BASE_URL (default: https://api.github.com)"
      ],
      "fallback": "MockSandbox",
      "description": "GitHub personal access token"
    },
    {
      "name": "Asana",
      "required": [
        "ASANA_TOKEN"
      ],
      "optional": [
        "ASANA_WORKSPACE_GID",
        "ASANA_BASE_URL (default: https://app.asana.com/api/1.0)"
      ],
      "fallback": "MockSandbox",
      "description": "Asana personal access token"
    },
    {
      "name": "Custom REST/GraphQL",
      "required": [
        "CADENCEOS_CUSTOM_CONNECTORS"
      ],
      "optional": [],
      "fallback": "N/A",
      "description": "Comma-separated paths to ConnectorSpec JSON files"
    }
  ],
  "exporterFormats": [
    {
      "format": "docx",
      "extension": ".docx",
      "library": "docx",
      "description": "ZIP with word/document.xml",
      "validation": "Parsable document.xml"
    },
    {
      "format": "xlsx",
      "extension": ".xlsx",
      "library": "exceljs",
      "description": "ZIP with workbook.xml + sheet XML",
      "validation": "Valid XLSX structure"
    },
    {
      "format": "pdf",
      "extension": ".pdf",
      "library": "pdf-lib",
      "description": "%PDF- header + %%EOF trailer",
      "validation": "Valid PDF bytes"
    },
    {
      "format": "markdown",
      "extension": ".md",
      "library": "Pure JS",
      "description": ".md text",
      "validation": "Well-formed markdown"
    },
    {
      "format": "json",
      "extension": ".json",
      "library": "Pure JS",
      "description": ".json text",
      "validation": "Valid JSON"
    },
    {
      "format": "csv",
      "extension": ".csv",
      "library": "Pure JS",
      "description": ".csv text",
      "validation": "Well-formed CSV"
    }
  ],
  "diagramFormats": [
    {
      "format": "mermaid",
      "extension": ".mmd",
      "library": "Mermaid.js",
      "description": "Mermaid.js graph TD",
      "validation": "Balanced brackets"
    },
    {
      "format": "plantuml",
      "extension": ".iuml",
      "library": "PlantUML",
      "description": "PlantUML @startuml...@enduml",
      "validation": "Start/end markers"
    },
    {
      "format": "drawio",
      "extension": ".drawio",
      "library": "Draw.io (mxfile XML)",
      "description": "Draw.io mxfile XML",
      "validation": "Valid mxfile root"
    },
    {
      "format": "vsdx",
      "extension": ".vsdx",
      "library": "Visio XML",
      "description": "Visio XML skeleton",
      "validation": "VisioDocument root"
    },
    {
      "format": "miro",
      "extension": ".miro.json",
      "library": "Miro REST",
      "description": "Miro board JSON",
      "validation": "Board + widgets"
    },
    {
      "format": "mural",
      "extension": ".mural.json",
      "library": "Mural REST",
      "description": "Mural board JSON",
      "validation": "Title + nodes"
    },
    {
      "format": "lucidchart",
      "extension": ".lucidchart.csv",
      "library": "Lucidchart CSV",
      "description": "Lucidchart CSV import",
      "validation": "Header row"
    }
  ],
  "workflows": [
    {
      "number": 1,
      "title": "Commercial Bid & RFP-to-Contract Pipeline",
      "goal": "Take a raw RFP/tender document through deconstruction, compliance matrix, PERT WBS, EVM baseline, SOW generation, and export to an `.xlsx` bid pack.",
      "steps": [
        {
          "step": 1,
          "tool": "rfp_tender_deconstructor        (sector: public_gds, rfpText)",
          "params": ""
        },
        {
          "step": 2,
          "tool": "compliance_and_bid_matrix_builder (deconstruction output, noGoCriteria, capabilityProfile)",
          "params": ""
        },
        {
          "step": 3,
          "tool": "wbs_and_effort_estimator        (scopeItems, methodology: safe, teamProfile)",
          "params": ""
        },
        {
          "step": 4,
          "tool": "budget_and_evm_controller       (pv, ev, ac, bac, periodLabel)",
          "params": ""
        },
        {
          "step": 5,
          "tool": "sow_and_contract_generator      (wbs output, ratecard, client, parties, terms, governingLaw, sector)",
          "params": ""
        },
        {
          "step": 6,
          "tool": "document_exporter               (format: xlsx, content: bid pack sheets, dryRun: true → confirm)",
          "params": ""
        }
      ],
      "prompt": "Deconstruct this RFP tender with `rfp_tender_deconstructor` using sector `public_gds`. Then build a compliance matrix with `compliance_and_bid_matrix_builder` against our capability profile, emitting a GO/NO-GO recommendation. If GO, produce a three-point PERT WBS with `wbs_and_effort_estimator` (methodology: safe). Run full Earned Value Management (CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI) with `budget_and_evm_controller`. Generate a sector-tailored SOW with `sow_and_contract_generator`. Finally export the complete bid pack (WBS, EVM, SOW) to `.xlsx` via `document_exporter` — preview with `dryRun: true`, capture the confirmationToken + idempotencyKey, then confirm with `dryRun: false`.",
      "checklist": [
        "rfp_tender_deconstructor returns sections[], mandatoryCriteria[], evaluationCriteria[], deadlines[], estimatedEffortHours, confidence",
        "compliance_and_bid_matrix_builder returns goNoGoRecommendation of \"GO\" or \"CONDITIONAL\", score 0-100, matrix[] with met/gap/weight",
        "wbs_and_effort_estimator returns wbs[] with pertEffort, confidenceRange, totalEffortHours, criticalPath[]",
        "budget_and_evm_controller returns cpi, spi, eac, status (\"ON_TRACK\"\\|\"AT_RISK\"\\|\"OFF_TRACK\")",
        "sow_and_contract_generator returns sowMarkdown, clauses[], acceptanceCriteria[], changeControlProcedure",
        "document_exporter dry-run returns confirmationToken + idempotencyKey; confirmed run returns filePath, size, format: \"xlsx\"; .xlsx is valid ZIP with workbook.xml",
        "AuditLogger.verifyChain() returns true after all mutating calls"
      ]
    },
    {
      "number": 2,
      "title": "UK Public Sector GDS & Regulatory Assurance Pipeline",
      "goal": "Run a GDS 14-point service standard audit (plus ISO 27001 / SOC 2 / WCAG 2.2), log non-compliant criteria as RAID items, get HITL confirmation, and export a `.docx` assurance pack.",
      "steps": [
        {
          "step": 1,
          "tool": "governance_and_compliance_auditor   (artifacts[], framework: gds_14_point, gate: alpha|beta|live)",
          "params": ""
        },
        {
          "step": 2,
          "tool": "governance_and_compliance_auditor   (artifacts[], framework: iso_27001)",
          "params": ""
        },
        {
          "step": 3,
          "tool": "governance_and_compliance_auditor   (artifacts[], framework: soc2_type_ii)",
          "params": ""
        },
        {
          "step": 4,
          "tool": "governance_and_compliance_auditor   (artifacts[], framework: wcag_2_2_aa)",
          "params": ""
        },
        {
          "step": 5,
          "tool": "raid_and_decision_log_manager       (raidEntries from FAIL/PARTIAL results, adrIds)",
          "params": ""
        },
        {
          "step": 6,
          "tool": "artifact_quality_and_compliance_evaluator (assurance pack content, complianceFrameworks: [gds_14_point, iso_27001, soc2_type_ii, wcag_2_2_aa])",
          "params": ""
        },
        {
          "step": 7,
          "tool": "document_exporter                   (format: docx, content: assurance pack, dryRun: true → confirm)",
          "params": ""
        }
      ],
      "prompt": "Run a GDS 14-point service standard audit on my delivery using `governance_and_compliance_auditor` with sector `public_gds`. Check compliance against `gds_14_point`, `iso_27001`, `soc2_type_ii`, and `wcag_2_2_aa`. For every FAIL or PARTIAL criterion, create a RAID entry with `raid_and_decision_log_manager` (type: \"risk\", impact × probability scored). Grade the assurance pack with `artifact_quality_and_compliance_evaluator` against all four frameworks. Then export the full remediation roadmap to `.docx` via `document_exporter` — preview with `dryRun: true`, capture confirmationToken + idempotencyKey, then confirm with `dryRun: false`.",
      "checklist": [
        "governance_and_compliance_auditor returns results[] with status: \"PASS\"\\|\"FAIL\"\\|\"PARTIAL\"\\|\"NOT_APPLICABLE\", overallScore 0-100, gateRecommendation",
        "raid_and_decision_log_manager returns raidLog, openRisks[] with score (impact × probability), decisions[]",
        "artifact_quality_and_compliance_evaluator returns overallScore 0-100, grade: \"A\"\\|\"B\"\\|\"C\"\\|\"D\"\\|\"F\", complianceResults[] per framework",
        "document_exporter dry-run returns tokens; confirmed run returns filePath, size, format: \"docx\"; .docx is valid ZIP with word/document.xml",
        "AuditLogger.verifyChain() returns true"
      ]
    },
    {
      "number": 3,
      "title": "Live Engineering & Tracker Execution Pipeline",
      "goal": "Break down a PRD into stories, query live work items from Jira/Azure DevOps/GitHub/Asana, sync status changes, and post standup comments back to the tracker.",
      "steps": [
        {
          "step": 1,
          "tool": "epic_and_story_decomposer         (initiative, methodology, userPersonas)",
          "params": ""
        },
        {
          "step": 2,
          "tool": "acceptance_criteria_and_bdd_writer (story, nfrs)",
          "params": ""
        },
        {
          "step": 3,
          "tool": "tracker_list_active_connectors     (read-only: which trackers configured)",
          "params": ""
        },
        {
          "step": 4,
          "tool": "tracker_query_work_items           (tracker: jira|azure-devops|github|asana, query, maxResults)",
          "params": ""
        },
        {
          "step": 5,
          "tool": "tracker_sync_work_items            (tracker, operation: create|update|transition, itemId?, payload, dryRun: true → confirm)",
          "params": ""
        },
        {
          "step": 6,
          "tool": "tracker_post_status_comment        (tracker, itemId, comment, dryRun: true → confirm)",
          "params": ""
        }
      ],
      "prompt": "Decompose this PRD into Epics → Features → Vertical-Sliced User Stories with `epic_and_story_decomposer` (methodology: scrum). Write Gherkin acceptance criteria with `acceptance_criteria_and_bdd_writer`. List active tracker connectors with `tracker_list_active_connectors`. Query live work items from Jira with `tracker_query_work_items` (tracker: jira, query: JQL). Sync status changes with `tracker_sync_work_items` (operation: transition, itemId, payload) — preview with dryRun: true, then confirm with dryRun: false. Post a standup summary comment with `tracker_post_status_comment` — preview, then confirm.",
      "checklist": [
        "epic_and_story_decomposer returns epics[], features[], stories[] (with sizePoints, moscoW), subtasks[]",
        "acceptance_criteria_and_bdd_writer returns gherkin[] (given/when/then), nfrTestabilityScore 0-100, automatable",
        "tracker_list_active_connectors returns connectors[] with name, type, configured",
        "tracker_query_work_items returns tracker-specific items (Jira issues, ADO work items, GitHub issues, Asana tasks)",
        "tracker_sync_work_items dry-run returns confirmationToken + idempotencyKey; confirmed run mutates the live tracker",
        "tracker_post_status_comment dry-run returns tokens; confirmed run posts comment to ticket",
        "AuditLogger.verifyChain() returns true after all sync/comment calls"
      ]
    },
    {
      "number": 4,
      "title": "Portfolio Forecasting & Flow Optimization Pipeline",
      "goal": "Run Value Stream Management, bottleneck analysis, flow metrics, Monte Carlo forecasting, DORA metrics, and produce an executive dashboard.",
      "steps": [
        {
          "step": 1,
          "tool": "value_stream_mapper              (processSteps[])",
          "params": ""
        },
        {
          "step": 2,
          "tool": "bottleneck_and_waste_analyzer    (queueLengths, cycleTimes, wip)",
          "params": ""
        },
        {
          "step": 3,
          "tool": "flow_metrics_engine              (workItems[], timeWindowStart, timeWindowEnd)",
          "params": ""
        },
        {
          "step": 4,
          "tool": "monte_carlo_delivery_forecaster  (historicalThroughput, mode, itemsRemaining, trials: 10000)",
          "params": ""
        },
        {
          "step": 5,
          "tool": "dora_and_devops_metrics_aggregator (deployments[], leadTimes[], mttrMinutes, deploymentFrequencyPerWeek)",
          "params": ""
        },
        {
          "step": 6,
          "tool": "executive_steering_report_generator (reportType: board, periodStart, periodEnd, squadName, milestones, raids, budget, decisionsNeeded)",
          "params": ""
        },
        {
          "step": 7,
          "tool": "diagram_and_whiteboard_generator   (diagramType: vsm, format: drawio, sourceData: VSM output)",
          "params": ""
        },
        {
          "step": 8,
          "tool": "document_exporter                  (format: docx or xlsx, executive dashboard, dryRun: true → confirm)",
          "params": ""
        }
      ],
      "prompt": "Map our idea-to-production value stream with `value_stream_mapper`. Run Little's Law bottleneck analysis with `bottleneck_and_waste_analyzer`. Compute flow metrics (cycle time P50/P85/P95, throughput, WIP, flow efficiency) with `flow_metrics_engine`. Run a seeded 10,000-trial Monte Carlo completion-date forecast with `monte_carlo_delivery_forecaster`. Compute DORA metrics (deployment frequency, lead time, change failure rate, MTTR, tier) with `dora_and_devops_metrics_aggregator`. Compile a board steering report with RAG status, milestone burnup, EVM health, and top RAIDs with `executive_steering_report_generator`. Generate a Draw.io VSM diagram with `diagram_and_whiteboard_generator` (format: drawio). Export the executive dashboard to `.docx` via `document_exporter` — preview with dryRun: true, then confirm with dryRun: false.",
      "checklist": [
        "value_stream_mapper returns totalLeadTimeHours, totalProcessTimeHours, pctCAndA, flowEfficiencyPct, steps[]",
        "bottleneck_and_waste_analyzer returns bottleneckStepId, wasteTypes[], littleLawValidation.consistent, recommendedWipLimits",
        "flow_metrics_engine returns cycleTime.{p50,p85,p95,mean}, leadTime.{p50,p85,p95,mean}, throughput, wipCount, flowEfficiencyPct, agingWip[]",
        "monte_carlo_delivery_forecaster returns p50/p70/p85/p95.{completionDate,itemCount}, coldStart, fallbackUsed, forecastSummary",
        "dora_and_devops_metrics_aggregator returns doraTier: \"ELITE\"\\|\"HIGH\"\\|\"MEDIUM\"\\|\"LOW\", changeFailureRatePct, mttrMinutes",
        "executive_steering_report_generator returns ragStatus: \"RED\"\\|\"AMBER\"\\|\"GREEN\", highlightReport, milestoneBurnup[], evmHealth",
        "diagram_and_whiteboard_generator returns validation.valid === true, content (Draw.io XML), fileName ending in .drawio",
        "document_exporter confirmed run returns filePath, size, format",
        "AuditLogger.verifyChain() returns true"
      ]
    },
    {
      "number": 5,
      "title": "Architecture & Visual Whiteboard Blueprinting Pipeline",
      "goal": "Discover system architecture, generate diagrams in multiple whiteboard formats, and export as a shareable artifact.",
      "steps": [
        {
          "step": 1,
          "tool": "master_project_planner          (tasks[], resourceConstraints, baseline?)",
          "params": ""
        },
        {
          "step": 2,
          "tool": "team_and_art_roadmap_planner    (squads[], dependencies[], piCadenceWeeks)",
          "params": ""
        },
        {
          "step": 3,
          "tool": "diagram_and_whiteboard_generator (diagramType: roadmap, format: mermaid|drawio|miro|mural|lucidchart|plantuml|vsdx, sourceData)",
          "params": ""
        },
        {
          "step": 4,
          "tool": "diagram_and_whiteboard_generator (diagramType: vsm, format: drawio, sourceData)",
          "params": ""
        },
        {
          "step": 5,
          "tool": "diagram_and_whiteboard_generator (diagramType: wbs, format: mermaid, sourceData)",
          "params": ""
        },
        {
          "step": 6,
          "tool": "document_exporter                 (format: docx or pdf, architecture brief, dryRun: true → confirm)",
          "params": ""
        }
      ],
      "prompt": "Run CPM scheduling with `master_project_planner` to identify the critical path. Lay out a SAFe ART Program Board with `team_and_art_roadmap_planner`. Generate architecture diagrams in multiple formats with `diagram_and_whiteboard_generator`: Mermaid roadmap, Draw.io VSM, Miro board JSON, Lucidchart CSV. Export the complete blueprint pack (CPM schedule, program board, diagrams) to `.docx` via `document_exporter` — preview with dryRun: true, capture confirmationToken + idempotencyKey, then confirm with dryRun: false.",
      "checklist": [
        "master_project_planner returns criticalPath[], taskSchedule[] (with es/ef/ls/lf, totalFloat, isCritical), compressionOptions[]",
        "team_and_art_roadmap_planner returns programBoard[], crossTeamDependencies[], syncCadence",
        "diagram_and_whiteboard_generator returns validation.valid === true for each format; content matches format (Mermaid graph TD, Draw.io mxfile XML, Miro JSON, Lucidchart CSV, PlantUML @startuml...@enduml, Visio VisioDocument XML)",
        "document_exporter confirmed run returns filePath, size, format",
        "AuditLogger.verifyChain() returns true"
      ]
    },
    {
      "number": 6,
      "title": "ITIL 4 ServiceOps & Incident/Change Governance Pipeline",
      "goal": "Assess a proposed change through ITIL 4 CAB gate, correlate incidents to tech debt, get HITL dry-run confirmation, and maintain SHA-256 audit trail.",
      "steps": [
        {
          "step": 1,
          "tool": "incident_and_problem_flow_correlator  (incidents[], problems[], techDebtItems[], mttrMinutes, cfrPct)",
          "params": ""
        },
        {
          "step": 2,
          "tool": "change_enablement_and_cab_assessor    (changeType, affectedServices[], blastRadius, backoutPlanExists, cabApproval[], changeWindow)",
          "params": ""
        },
        {
          "step": 3,
          "tool": "raid_and_decision_log_manager          (raidEntries from change risk, adrIds)",
          "params": ""
        },
        {
          "step": 4,
          "tool": "change_enablement_and_cab_assessor     (confirm with dryRun: false, confirmationToken, idempotencyKey)",
          "params": ""
        },
        {
          "step": 5,
          "tool": "artifact_quality_and_compliance_evaluator (change assessment content, complianceFrameworks: [iso_27001, soc2_type_ii])",
          "params": ""
        },
        {
          "step": 6,
          "tool": "document_exporter                      (format: docx, CAB pack, dryRun: true → confirm)",
          "params": ""
        }
      ],
      "prompt": "Correlate production incidents to backlog tech-debt items and DORA MTTR/CFR impact with `incident_and_problem_flow_correlator`. Classify the proposed change as ITIL 4 Standard / Normal / Emergency with `change_enablement_and_cab_assessor` (changeType, affectedServices, blastRadius, backoutPlanExists, cabApproval, changeWindow) — preview with dryRun: true. Log change risks as RAID entries with `raid_and_decision_log_manager`. Confirm the change assessment with `change_enablement_and_cab_assessor` using dryRun: false, confirmationToken, idempotencyKey. Grade the CAB pack with `artifact_quality_and_compliance_evaluator` against ISO 27001 and SOC 2. Export the CAB decision pack to `.docx` via `document_exporter` — preview with dryRun: true, then confirm with dryRun: false.",
      "checklist": [
        "incident_and_problem_flow_correlator returns correlations[], rootCauseTrends[], doraImpact.{mttrMinutes, cfrPct}, recommendedActions[]",
        "change_enablement_and_cab_assessor dry-run returns confirmationToken + idempotencyKey; confirmed run returns changeCategory, cabReady, blastRadiusAssessment, backoutPlanValid, riskLevel",
        "raid_and_decision_log_manager returns raidLog, openRisks[] with score, decisions[]",
        "artifact_quality_and_compliance_evaluator returns overallScore 0-100, grade, complianceResults[] per framework",
        "document_exporter confirmed run returns filePath, size, format: \"docx\"",
        "AuditLogger.verifyChain() returns true after all mutating calls (change assessment, RAID, export)",
        "All tool responses include intelligence.modelsApplied (non-empty array)",
        "intelligence.confidenceScore is within [0, 1]",
        "Monte Carlo output is deterministic: same seed ⇒ same P50/P85/P95",
        "CUSUM/EWMA drift detectors do not alarm on stable series",
        "No hardcoded tool/module counts — regenerate via"
      ]
    }
  ]
};
