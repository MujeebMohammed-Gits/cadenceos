// Tier 4 — Deterministic rubric evaluator with pluggable LLM-as-a-Judge.
//
// Scores artifact completeness against sector rubrics. Deterministic by
// default; an optional `judge` callback (LLM-as-a-Judge) can be plugged in for
// semantic scoring while the deterministic path remains the source of truth.
export type RubricId = "sow" | "gherkin" | "gds_14_point" | "executive_report";

export type RubricCriterion = {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
};

export type RubricResult = {
  rubricId: RubricId;
  score: number; // 0-100
  grade: "A" | "B" | "C" | "D" | "F";
  passed: boolean;
  breakdown: RubricCriterion[];
  judgeUsed: boolean;
};

export type RubricJudge = (params: {
  rubricId: RubricId;
  content: string;
  deterministic: RubricResult;
}) => Promise<{ score: number; grade: string; note: string }>;

function gradeFor(score: number): RubricResult["grade"] {
  return score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
}

function check(content: string, patterns: RegExp[]): { passed: boolean; detail: string } {
  const hits = patterns.filter((p) => p.test(content));
  return {
    passed: hits.length === patterns.length,
    detail: `${hits.length}/${patterns.length} criterion elements evidenced`,
  };
}

const SOW_CRITERIA: Array<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "purpose", name: "Purpose / objective", patterns: [/purpose|objective|goal/i] },
  { id: "scope", name: "Scope", patterns: [/scope|in scope|out of scope|boundary/i] },
  { id: "deliverables", name: "Deliverables", patterns: [/deliverable/i] },
  { id: "acceptance", name: "Acceptance criteria / DoD", patterns: [/acceptance criteria|definition of done/i] },
  { id: "timeline", name: "Timeline / milestones", patterns: [/timeline|milestone|due date|phase/i] },
  { id: "pricing", name: "Pricing / cost", patterns: [/price|cost|budget|fee|\$/i] },
  { id: "changeControl", name: "Change control", patterns: [/change control|variation/i] },
  { id: "governance", name: "Governance / sign-off", patterns: [/governance|sign.?off|approval|stakeholder/i] },
];

const GHERKIN_CRITERIA: Array<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "given", name: "Given precondition", patterns: [/given/i] },
  { id: "when", name: "When action", patterns: [/when/i] },
  { id: "then", name: "Then outcome", patterns: [/then/i] },
  { id: "negative", name: "Negative / edge case", patterns: [/negative|edge case|invalid|should not|cannot/i] },
  { id: "nfr", name: "Non-functional requirement", patterns: [/performance|security|wcag|accessibility|scalability/i] },
];

const GDS_CRITERIA: Array<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "gds-1", name: "Understand user needs", patterns: [/user need|user needs/i] },
  { id: "gds-2", name: "Ongoing user research", patterns: [/user research|research with users/i] },
  { id: "gds-3", name: "Simple service", patterns: [/simple|minimal assistance/i] },
  { id: "gds-4", name: "Consistent service", patterns: [/consistent|consistency/i] },
  { id: "gds-5", name: "Accessible", patterns: [/accessible|accessibility|wcag/i] },
  { id: "gds-6", name: "Tools and systems", patterns: [/tools|systems|technology/i] },
  { id: "gds-7", name: "Works well", patterns: [/perform|reliable|works well/i] },
  { id: "gds-8", name: "Easy to use", patterns: [/easy to use|unaided/i] },
  { id: "gds-9", name: "End-to-end test", patterns: [/end.to.end|e2e|test the service/i] },
  { id: "gds-10", name: "Works across channels", patterns: [/mobile|tablet|desktop|channels/i] },
  { id: "gds-11", name: "Encourage take-up", patterns: [/take-up|eligible|adoption/i] },
  { id: "gds-12", name: "Handle data securely", patterns: [/data securely|data protection|privacy/i] },
  { id: "gds-13", name: "Manage data appropriately", patterns: [/retain|collect|data appropriately/i] },
  { id: "gds-14", name: "Manage performance", patterns: [/measure|manage service performance|performance/i] },
];

const EXEC_CRITERIA: Array<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "rag", name: "RAG status", patterns: [/red|amber|green/i] },
  { id: "milestones", name: "Milestone summary", patterns: [/milestone/i] },
  { id: "evm", name: "EVM health", patterns: [/evm|cpi|spi|earned value/i] },
  { id: "decisions", name: "Decisions needed", patterns: [/decision/i] },
  { id: "nextSteps", name: "Next steps", patterns: [/next step/i] },
];

const RUBRICS: Record<RubricId, Array<{ id: string; name: string; patterns: RegExp[] }>> = {
  sow: SOW_CRITERIA,
  gherkin: GHERKIN_CRITERIA,
  gds_14_point: GDS_CRITERIA,
  executive_report: EXEC_CRITERIA,
};

export function rubricEvaluate(
  params: { rubricId: RubricId; content: string; judge?: RubricJudge },
): Promise<RubricResult> {
  const { rubricId, content, judge } = params;
  const criteria = RUBRICS[rubricId];
  const breakdown: RubricCriterion[] = criteria.map((c) => {
    const { passed, detail } = check(content, c.patterns);
    return { id: c.id, name: c.name, passed, detail };
  });
  const passedCount = breakdown.filter((b) => b.passed).length;
  const score = Math.round((passedCount / criteria.length) * 100);
  const result: RubricResult = {
    rubricId,
    score,
    grade: gradeFor(score),
    passed: score >= 70,
    breakdown,
    judgeUsed: false,
  };

  if (judge) {
    return judge({ rubricId, content, deterministic: result }).then((judged) => ({
      ...result,
      score: judged.score,
      grade: judged.grade as RubricResult["grade"],
      judgeUsed: true,
      breakdown: [...result.breakdown, { id: "judge", name: "LLM-as-a-Judge", passed: true, detail: judged.note }],
    }));
  }
  return Promise.resolve(result);
}
