// Tier 4 — Deterministic + pluggable LLM-as-a-Judge rubric evaluator.
//
// Scores SOW completeness, Gherkin BDD testability, GDS 14-point accuracy, and
// Executive Report clarity. Deterministic path is the source of truth; an
// optional judge callback simulates LLM-as-a-Judge pluggability.
import { describe, it, expect } from "vitest";
import { rubricEvaluate, type RubricJudge } from "./rubric";

const completeSow =
  "Purpose: replace the legacy platform. Scope: in scope is the customer portal; out of scope is legacy data migration. " +
  "Deliverables: portal, API, admin dashboard. Acceptance criteria: performance < 2s, WCAG 2.2 AA, security sign-off. " +
  "Timeline: milestones at M1/M2/M3 with due dates. Pricing: £450,000 fixed fee. Change control: variations via CCB. " +
  "Governance: sponsor approval and stakeholder sign-off required.";

const incompleteSow = "Purpose: build a thing.";

const completeGherkin =
  "Feature: login\n" +
  "  Given a registered user with valid credentials\n" +
  "  When the user submits the login form\n" +
  "  Then the user is redirected to the dashboard\n" +
  "  Given an invalid password\n" +
  "  When the user submits the form\n" +
  "  Then an error is shown (negative edge case)\n" +
  "  Performance: page loads under 1s; security: session cookie HttpOnly; WCAG 2.2 AA compliant.";

const incompleteGherkin = "Feature: login\n  User can log in.";

const completeGds =
  "Understand user needs through research with users. Design a simple service with minimal assistance. " +
  "Design a consistent service. Make it accessible and WCAG compliant. Understand tools and systems. " +
  "Build a service that works well and is reliable. Easy to use unaided. Test end to end. " +
  "Works across mobile, tablet, desktop channels. Encourage take-up by eligible users. " +
  "Handle user data securely with data protection and privacy. Manage data appropriately, retain only as needed. " +
  "Measure and manage service performance.";

const incompleteGds = "Build a service.";

const completeExec =
  "RAG status: amber. Milestone summary: 3 of 5 milestones complete. EVM health: CPI 1.02, SPI 0.98. " +
  "Decisions needed: approve phase gate. Next steps: publish report to stakeholders.";

const incompleteExec = "The project is going well.";

describe("Tier 4 — deterministic rubric scoring", () => {
  it("scores a complete SOW as passing (high completeness)", async () => {
    const result = await rubricEvaluate({ rubricId: "sow", content: completeSow });
    expect(result.judgeUsed).toBe(false);
    expect(result.score).toBe(100);
    expect(result.grade).toBe("A");
    expect(result.passed).toBe(true);
    expect(result.breakdown.length).toBe(8);
  });

  it("scores an incomplete SOW as failing", async () => {
    const result = await rubricEvaluate({ rubricId: "sow", content: incompleteSow });
    expect(result.passed).toBe(false);
    expect(result.score).toBeLessThan(70);
  });

  it("scores complete Gherkin BDD as passing", async () => {
    const result = await rubricEvaluate({ rubricId: "gherkin", content: completeGherkin });
    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.grade).toBe("A");
  });

  it("scores incomplete Gherkin as failing", async () => {
    const result = await rubricEvaluate({ rubricId: "gherkin", content: incompleteGherkin });
    expect(result.passed).toBe(false);
    expect(result.score).toBeLessThan(70);
  });

  it("scores complete GDS 14-point as passing", async () => {
    const result = await rubricEvaluate({ rubricId: "gds_14_point", content: completeGds });
    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.breakdown.length).toBe(14);
  });

  it("scores incomplete GDS as failing", async () => {
    const result = await rubricEvaluate({ rubricId: "gds_14_point", content: incompleteGds });
    expect(result.passed).toBe(false);
    expect(result.score).toBeLessThan(70);
  });

  it("scores a complete executive report as passing", async () => {
    const result = await rubricEvaluate({ rubricId: "executive_report", content: completeExec });
    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.breakdown.length).toBe(5);
  });

  it("scores an incomplete executive report as failing", async () => {
    const result = await rubricEvaluate({ rubricId: "executive_report", content: incompleteExec });
    expect(result.passed).toBe(false);
    expect(result.score).toBeLessThan(70);
  });
});

describe("Tier 4 — pluggable LLM-as-a-Judge", () => {
  const judge: RubricJudge = async ({ deterministic }) => ({
    score: Math.min(100, deterministic.score + 10),
    grade: "A",
    note: "judge override",
  });

  it("applies the judge and sets judgeUsed when provided", async () => {
    const base = await rubricEvaluate({ rubricId: "sow", content: incompleteSow });
    const result = await rubricEvaluate({
      rubricId: "sow",
      content: incompleteSow,
      judge,
    });
    expect(result.judgeUsed).toBe(true);
    expect(result.score).toBe(Math.min(100, base.score + 10));
    expect(result.breakdown.some((b) => b.id === "judge")).toBe(true);
  });
});
