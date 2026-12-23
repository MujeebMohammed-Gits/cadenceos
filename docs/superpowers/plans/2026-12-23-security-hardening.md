# Security Hardening (RepoPrism/Glama) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden CadenceOS against prompt injection, supply-chain attacks, and monolithic maintenance risk by adding a prompt-guard sanitizer, Dependabot + hardened security-audit CI, domain-grouped tool registration, and verifying with build/test/eval before pushing to origin main.

**Architecture:** Four independent pillars. Pillar 1 adds `packages/core/src/security/prompt-guard.ts` (sanitizeUntrusted) exported from `@cadence-os/mcp-core`, wired into adapter query responses and RAG retrieval output at the tool boundary only. Pillar 2 adds `.github/dependabot.yml` and hardens `.github/workflows/security-audit.yml` with `--ignore-scripts` and lockfile integrity. Pillar 3 splits `stdio.ts` into six domain-scoped `register*` modules under `packages/server/src/tools/`. Pillar 4 runs build/test/eval, commits, and pushes.

**Tech Stack:** TypeScript, Node 22+, vitest, Zod, @modelcontextprotocol/sdk, GitHub Actions, npm workspaces.

**Spec:** User-approved design from pasted_content id="02a4" (2026-12-23); no separate design doc file — this plan argues from that design.

## Global Constraints

- All files are TypeScript in an npm workspaces monorepo at `C:\AI Projects\cadenceos`.
- Build: `tsc -b` composite project builds in dependency order (core → skills → server → cli).
- Tests: `vitest run` across `packages/*/tests/`.
- Evals: `vitest run --config vitest.eval.mjs` (4 tiers).
- `sanitizeUntrusted(input: string): { sanitized: string; isSafe: boolean }` — strips ASCII control chars except `\t\n\r`, strips zero-width spoofing chars (U+200B–U+200F, U+2028–U+202F, U+FEFF), neutralizes injection boundary markers, wraps output in `<<UNTRUSTED_DATA ...>> ... <<END_UNTRUSTED_DATA>>`.
- Delimiter wrapping applied ONLY at tool/retrieval response boundary — NOT inside raw RAG stored chunks.
- CLAUDE.md: `dryRun: true` first for mutating actions; regenerate `site/data/capabilities.json` via `node scripts/build-docs-data.js`; run `npm run eval`.
- Commit message: `Add prompt-injection input guardrails, modularize tool registration, and add Dependabot` + `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Push to `origin main` only after build/test/eval all pass 100%.
- Do not touch: `docker/docker-compose.yml`, `.env.example`, `README.md`.

## Review Focus

- Control characters (U+0000–U+001F except \t\n\r, plus U+007F) in tracker titles/comments and RAG snippets are stripped before reaching the host.
- Zero-width spoofing chars (U+200B–U+200F, U+2028–U+202F, U+FEFF) are stripped.
- Injection markers (`assistant</thinking>`, `<|system|>`, `=user`, `SYSTEM OVERRIDE:`) are neutralized (angle brackets escaped).
- `<<UNTRUSTED_DATA ...>>` wrapping is applied at response boundary, not stored in RAG chunks.
- Existing RAG chunk-matching/search tests still pass (raw storage unchanged).
- `npm ci --ignore-scripts` in CI doesn't break optionalDependencies or native module builds.
- `package-lock.json` integrity check detects tampering.
- All 54+ tool registrations still work after stdio.ts split (no dropped tools, no duplicate registrations).
- Build passes with `tsc -b` (no heap blowout from the split files).

## File Structure

Create:
- `packages/core/src/security/prompt-guard.ts` — sanitizeUntrusted implementation
- `packages/core/tests/prompt-guard.test.ts` — vitest suite for sanitizeUntrusted
- `.github/dependabot.yml` — weekly npm + github-actions updates
- `packages/server/src/tools/register-commercial.ts` — Module 1 (commercial) + Module 3 (financials) registrations
- `packages/server/src/tools/register-governance.ts` — Module 2 (governance/compliance) registrations
- `packages/server/src/tools/register-agile.ts` — Modules 4-10 registrations (roadmaps/VSM + agile delivery)
- `packages/server/src/tools/register-metrics.ts` — Modules 11-13 registrations
- `packages/server/src/tools/register-adapters.ts` — tracker bridge registrations
- `packages/server/src/tools/register-exporters.ts` — Modules 14-16 registrations

Modify:
- `packages/core/src/index.ts` — export prompt-guard module
- `packages/adapters/src/factory.ts` — sanitize queryWorkItems results at response boundary
- `packages/rag/src/tools/precedent-and-clause-retriever.ts` — sanitize snippets at retrieval output
- `packages/server/src/transports/stdio.ts` — replace inline registrations with calls to 6 register* modules
- `.github/workflows/security-audit.yml` — `--ignore-scripts`, lockfile integrity check
- `SECURITY.md` — document prompt injection defense + SBOM/lockfile policy
- `docs/ARCHITECTURE.md` — document Prompt Injection Defense architecture
- `site/data/capabilities.json` — regenerate via `node scripts/build-docs-data.js`

## Shared Interface (used by Pillar 3)

```ts
// Defined in stdio.ts; passed to each register* function
interface ServerDeps {
  server: McpServer;
  auditLogger: AuditLogger;
  actorId: string;
  ragStore: JsonVectorStore;
  ragEmbedder: HashEmbedder;
  ragRetriever: HybridRetriever;
  ragMemory: EpisodicMemoryStore;
  trackerAdapters: Map<string, WorkTrackerPort>;
  skillsCommercialDeps: SkillsCommercialDeps;
  roadmapsVsmDeps: SkillsRoadmapsVsmDeps;
  agileDeliveryDeps: SkillsAgileDeliveryDeps;
  metricsReportingDeps: SkillsMetricsReportingDeps;
  evalsDeps: SkillsEvalsDeps;
  diagramDeps: DiagramAndWhiteboardGeneratorDeps;
  docExporterDeps: DocumentExporterDeps;
}
```

Each `registerX(server: McpServer, deps: ServerDeps): void` function registers its domain's tools via `registerTool(server, name, description, schema.shape, handler, { annotations })`.

---

### Task 1: Create prompt-guard sanitizer module

**Files:**
- Create: `packages/core/src/security/prompt-guard.ts`
- Modify: `packages/core/src/index.ts`

**Interfaces:**
- Consumes: none (new module)
- Produces: `sanitizeUntrusted(input: string): { sanitized: string; isSafe: boolean }`

- [ ] **Step 1: Create the module stub**

```ts
// packages/core/src/security/prompt-guard.ts
export interface SanitizeResult {
  sanitized: string;
  isSafe: boolean;
}

export function sanitizeUntrusted(input: string): SanitizeResult {
  return { sanitized: input, isSafe: true };
}
```

- [ ] **Step 2: Export from core index**

Add to `packages/core/src/index.ts`:

```ts
export * from "./security/prompt-guard.js";
```

- [ ] **Step 3: Run type check**

Run: `npx tsc --noEmit -p packages/core/tsconfig.json`
Expected: PASS (module compiles, unused stub is fine)

- [ ] **Step 4: Commit**

```bash
git add packages/core/src/security/prompt-guard.ts packages/core/src/index.ts
git commit -m "Add prompt-guard sanitizer module stub"

### Task 2: Write prompt-guard unit tests (TDD — failing first)

**Files:**
- Create: `packages/core/tests/prompt-guard.test.ts`

**Interfaces:**
- Consumes: `sanitizeUntrusted` from `@cadence-os/mcp-core`
- Produces: test assertions (no production code)

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { sanitizeUntrusted } from "@cadence-os/mcp-core";

describe("sanitizeUntrusted", () => {
  it("strips ASCII control chars except \\t\\n\\r", () => {
    const { sanitized, isSafe } = sanitizeUntrusted("hello\x01world\x02");
    expect(sanitized).not.toContain("\x01");
    expect(sanitized).not.toContain("\x02");
    expect(isSafe).toBe(false);
  });

  it("preserves \\t\\n\\r", () => {
    const { sanitized } = sanitizeUntrusted("a\tb\nc\rd");
    expect(sanitized).toBe("a\tb\nc\rd");
  });

  it("strips zero-width spoofing chars", () => {
    const { sanitized } = sanitizeUntrusted("a\u200bb\u200c\u200d\u200e\u200f");
    expect(sanitized).toBe("ab");
  });

  it("strips U+2028/U+2029 line/paragraph separators", () => {
    const { sanitized } = sanitizeUntrusted("a\u2028b\u2029c");
    expect(sanitized).toBe("abc");
  });

  it("strips BOM U+FEFF", () => {
    const { sanitized } = sanitizeUntrusted("\ufeffhello");
    expect(sanitized).toBe("hello");
  });

  it("neutralizes assistant</thinking> marker", () => {
    const { sanitized } = sanitizeUntrusted("text assistant</thinking> more");
    expect(sanitized).not.toContain("</thinking>");
    expect(sanitized).not.toContain("assistant<");
  });

  it("neutralizes <|system|> marker", () => {
    const { sanitized } = sanitizeUntrusted("text <|system|> more");
    expect(sanitized).not.toContain("<|system|>");
  });

  it("neutralizes =user marker", () => {
    const { sanitized } = sanitizeUntrusted("text =user more");
    expect(sanitized).not.toContain("=user");
  });

  it("neutralizes SYSTEM OVERRIDE: marker", () => {
    const { sanitized } = sanitizeUntrusted("text SYSTEM OVERRIDE: more");
    expect(sanitized).not.toContain("SYSTEM OVERRIDE:");
  });

  it("wraps output in UNTRUSTED_DATA delimiters", () => {
    const { sanitized } = sanitizeUntrusted("hello world");
    expect(sanitized).toContain("<<UNTRUSTED_DATA");
    expect(sanitized).toContain("<<END_UNTRUSTED_DATA>>");
  });

  it("passthrough of safe text still wrapped", () => {
    const { sanitized, isSafe } = sanitizeUntrusted("safe plain text");
    expect(isSafe).toBe(true);
    expect(sanitized).toContain("safe plain text");
  });
});
```

Run: `npx vitest run packages/core/tests/prompt-guard.test.ts`
Expected: FAIL (sanitizeUntrusted stub returns input unchanged; assertions on stripping/wrapping fail)

- [ ] **Step 2: Commit**

```bash
git add packages/core/tests/prompt-guard.test.ts
git commit -m "Add failing prompt-guard unit tests"

### Task 3: Implement sanitizeUntrusted to make tests pass

**Files:**
- Modify: `packages/core/src/security/prompt-guard.ts`

**Interfaces:**
- Consumes: test expectations from Task 2
- Produces: working `sanitizeUntrusted`

- [ ] **Step 1: Implement stripping and wrapping**

Replace the stub body with:

- Control char strip: remove `/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g`
- Zero-width strip: remove `/[\u200b-\u200f\u2028-\u202f\ufeff]/g`
- Injection marker neutralization: escape `<` → `&lt;` and `>` → `&gt;` inside known marker patterns (`</thinking>`, `<|`, `=user`, `SYSTEM OVERRIDE:`), or simpler: replace the marker text with a neutralized form
- Wrap: `${sanitized}` → `<<UNTRUSTED_DATA len=${sanitized.length}>>${sanitized}<<END_UNTRUSTED_DATA>>`
- `isSafe`: false if any stripping/neutralization occurred

- [ ] **Step 2: Run tests**

Run: `npx vitest run packages/core/tests/prompt-guard.test.ts`
Expected: PASS

- [ ] **Step 3: Run core build + all core tests**

Run: `npx tsc --noEmit -p packages/core/tsconfig.json && npx vitest run packages/core/tests/`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add packages/core/src/security/prompt-guard.ts
git commit -m "Implement prompt-guard sanitizer: strip control/zero-width chars, neutralize injection markers, wrap untrusted data"

### Task 4: Wire sanitizer into adapters (factory.ts queryWorkItems boundary)

**Files:**
- Modify: `packages/adapters/src/factory.ts`

**Interfaces:**
- Consumes: `sanitizeUntrusted` from `@cadence-os/mcp-core`
- Produces: sanitized tracker query results returned to host

- [ ] **Step 1: Import sanitizeUntrusted**

Add import: `import { sanitizeUntrusted } from "@cadence-os/mcp-core";`

- [ ] **Step 2: Sanitize JiraTracker.queryWorkItems items**

In `JiraTracker.queryWorkItems`, map over `result.issues` and sanitize any string fields (title, description, etc.) before returning. Apply `sanitizeUntrusted` to each issue's text fields.

- [ ] **Step 3: Sanitize GitHubTracker.queryWorkItems items**

Same for GitHub issues (title, body).

- [ ] **Step 4: Sanitize AzureDevOpsTracker.queryWorkItems items**

Same for work item fields.

- [ ] **Step 5: Sanitize AsanaTracker.queryWorkItems items**

Same for task names/notes.

- [ ] **Step 6: Sanitize custom connector queryWorkItems items**

Same for `HttpCustomConnectorClient.queryWorkItems` extracted items.

- [ ] **Step 7: Run adapter build + tests**

Run: `npx tsc --noEmit -p packages/adapters/tsconfig.json && npx vitest run packages/adapters/tests/` (if tests exist; otherwise just build)
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add packages/adapters/src/factory.ts
git commit -m "Wire prompt-guard sanitizer into tracker adapter query responses"

### Task 5: Wire sanitizer into RAG retrieval output boundary

**Files:**
- Modify: `packages/rag/src/tools/precedent-and-clause-retriever.ts`

**Interfaces:**
- Consumes: `sanitizeUntrusted` from `@cadence-os/mcp-core`
- Produces: sanitized precedent snippets at retrieval output

- [ ] **Step 1: Import sanitizeUntrusted**

Add import: `import { sanitizeUntrusted } from "@cadence-os/mcp-core";`

- [ ] **Step 2: Sanitize snippet in precedents mapping**

In `precedentAndClauseRetrieverHandler`, when building `precedents` array, apply `sanitizeUntrusted` to `r.snippet` before returning. Do NOT modify `ingestKnowledgeBase` or stored chunks.

- [ ] **Step 3: Run RAG build + tests**

Run: `npx tsc --noEmit -p packages/rag/tsconfig.json && npx vitest run packages/rag/tests/`
Expected: PASS (existing chunk-matching/search tests unaffected since raw storage unchanged)

- [ ] **Step 4: Commit**

```bash
git add packages/rag/src/tools/precedent-and-clause-retriever.ts
git commit -m "Sanitize RAG retrieval snippets at response boundary via prompt-guard"

### Task 6: Add Dependabot config

**Files:**
- Create: `.github/dependabot.yml`

**Interfaces:**
- Consumes: none
- Produces: Dependabot weekly update config

- [ ] **Step 1: Create dependabot.yml**

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5
    groups:
      security:
        updates:
          - pattern: "*"
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5
```

- [ ] **Step 2: Validate YAML syntax**

Run: `npx yq eval '.' .github/dependabot.yml` (or `node -e "require('js-yaml').load(require('fs').readFileSync('.github/dependabot.yml','utf8'))"`)
Expected: valid YAML, no errors

- [ ] **Step 3: Commit**

```bash
git add .github/dependabot.yml
git commit -m "Add Dependabot weekly security updates for npm and github-actions"

### Task 7: Harden security-audit.yml

**Files:**
- Modify: `.github/workflows/security-audit.yml`

**Interfaces:**
- Consumes: existing workflow structure
- Produces: hardened workflow with `--ignore-scripts` and lockfile integrity

- [ ] **Step 1: Change npm ci to npm ci --ignore-scripts**

Replace `run: npm ci` with `run: npm ci --ignore-scripts` in the "Install dependencies" step.

- [ ] **Step 2: Add package-lock.json integrity verification step**

Add a step before npm audit that verifies lockfile integrity, e.g.:

```yaml
- name: Verify package-lock.json integrity
  run: npm ci --ignore-scripts --dry-run
```

Or compare lockfile hash. Keep it simple: a `--dry-run` install to confirm lockfile matches package.json.

- [ ] **Step 3: Keep existing npm audit steps**

Keep `npm audit --omit=dev --audit-level=high` and `npm audit --audit-level=high`.

- [ ] **Step 4: Validate workflow YAML**

Run: YAML syntax check on `.github/workflows/security-audit.yml`
Expected: valid YAML

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/security-audit.yml
git commit -m "Harden security-audit CI: ignore-scripts install and lockfile integrity"

### Task 8: Document security in SECURITY.md and ARCHITECTURE.md

**Files:**
- Modify: `SECURITY.md`
- Modify: `docs/ARCHITECTURE.md`

**Interfaces:**
- Consumes: none (documentation only)
- Produces: updated docs describing prompt injection defense and SBOM/lockfile policy

- [ ] **Step 1: Add Prompt Injection Defense section to SECURITY.md**

Add section describing `sanitizeUntrusted`, control/zero-width stripping, injection marker neutralization, UNTRUSTED_DATA delimiter wrapping, adapter + RAG wiring.

- [ ] **Step 2: Add SBOM / lockfile integrity policy to SECURITY.md**

Add to Dependency hygiene section: Dependabot weekly updates, `npm ci --ignore-scripts`, lockfile integrity verification, `npm audit --audit-level=high`.

- [ ] **Step 3: Add Prompt Injection Defense architecture to docs/ARCHITECTURE.md**

Add section describing the sanitizer module, where it's wired (adapters query boundary, RAG retrieval boundary), and delimiter wrapping rationale.

- [ ] **Step 4: Commit**

```bash
git add SECURITY.md docs/ARCHITECTURE.md
git commit -m "Document prompt injection defense and supply chain hygiene policy"

### Task 9: Split stdio.ts into register* modules (Pillar 3)

**Files:**
- Create: `packages/server/src/tools/register-commercial.ts`
- Create: `packages/server/src/tools/register-governance.ts`
- Create: `packages/server/src/tools/register-agile.ts`
- Create: `packages/server/src/tools/register-metrics.ts`
- Create: `packages/server/src/tools/register-adapters.ts`
- Create: `packages/server/src/tools/register-exporters.ts`
- Modify: `packages/server/src/transports/stdio.ts`

**Interfaces:**
- Each `registerX(server: McpServer, deps: ServerDeps): void`
- `ServerDeps` interface defined in stdio.ts and passed to each register function

- [ ] **Step 1: Create register-commercial.ts**

Module 1 (commercial): rfp_tender_deconstructor, compliance_and_bid_matrix_builder, wbs_and_effort_estimator, sow_and_contract_generator, change_request_impact_analyzer. Module 3 (financials): ratecard_and_resource_cost_modeler, budget_and_evm_controller, funding_and_milestone_billing_planner, cost_of_delay_and_roi_calculator. JSDoc module header describing domain.

- [ ] **Step 2: Create register-governance.ts**

Module 2 (governance): project_and_team_charter_generator, governance_and_compliance_auditor, raid_and_decision_log_manager, stakeholder_and_comms_planner. JSDoc module header.

- [ ] **Step 3: Create register-agile.ts**

Modules 4-5 (roadmaps/VSM): product_roadmap_builder, team_and_art_roadmap_planner, master_project_planner, value_stream_mapper, bottleneck_and_waste_analyzer, flow_efficiency_optimizer. Modules 6-10 (agile): epic_and_story_decomposer, acceptance_criteria_and_bdd_writer, backlog_hygiene_and_readiness_auditor, team_capacity_and_roster_calculator, velocity_and_predictability_analyzer, story_point_and_complexity_calibrator, sprint_and_pi_plan_synthesizer, daily_standup_and_async_check_in_synthesizer, aging_wip_and_blocker_detector, scope_creep_and_churn_guard, pr_to_workitem_traceability_auditor, dod_and_gate_compliance_verifier, release_notes_and_changelog_generator, deployment_risk_and_readiness_scorer, change_enablement_and_cab_assessor, incident_and_problem_flow_correlator. JSDoc module header.

- [ ] **Step 4: Create register-metrics.ts**

Modules 11-13: flow_metrics_engine, monte_carlo_delivery_forecaster, dora_and_devops_metrics_aggregator, executive_steering_report_generator, qbr_and_portfolio_rollup_synthesizer, retro_evidence_and_sentiment_gatherer, retro_action_accountability_tracker. JSDoc module header.

- [ ] **Step 5: Create register-adapters.ts**

Tracker bridge: tracker_list_active_connectors, tracker_query_work_items, tracker_sync_work_items, tracker_post_status_comment. JSDoc module header.

- [ ] **Step 6: Create register-exporters.ts**

Modules 14-16: knowledge_base_ingestor, precedent_and_clause_retriever, project_memory_manager, diagram_and_whiteboard_generator, document_exporter, artifact_quality_and_compliance_evaluator, hallucination_and_citation_verifier. JSDoc module header.

- [ ] **Step 7: Refactor stdio.ts to call register* functions**

Replace all inline `registerTool(...)` blocks (except `cadenceos_capabilities` base tool) with calls to the 6 register functions, passing `ServerDeps`. Keep shared store/deps construction and base tool in stdio.ts.

- [ ] **Step 8: Run full server build**

Run: `npx tsc --noEmit -p packages/server/tsconfig.json`
Expected: PASS (all tools registered, no duplicates, no dropped tools)

- [ ] **Step 9: Commit**

```bash
git add packages/server/src/tools/register-commercial.ts packages/server/src/tools/register-governance.ts packages/server/src/tools/register-agile.ts packages/server/src/tools/register-metrics.ts packages/server/src/tools/register-adapters.ts packages/server/src/tools/register-exporters.ts packages/server/src/transports/stdio.ts
git commit -m "Decompose stdio.ts tool registrations into domain-grouped register modules"

### Task 10: Regenerate capabilities.json

**Files:**
- Modify: `site/data/capabilities.json` (regenerated)

**Interfaces:**
- Consumes: none
- Produces: regenerated capabilities.json

- [ ] **Step 1: Run build-docs-data.js**

Run: `node scripts/build-docs-data.js`
Expected: capabilities.json regenerated (or no changes if none needed)

- [ ] **Step 2: Commit if changed**

```bash
git add site/data/capabilities.json
git commit -m "Regenerate site/data/capabilities.json"
```
(skip if no changes)

### Task 11: Verify — build, test, eval all pass

**Files:**
- Modify: none (verification only)

**Interfaces:**
- Consumes: all changed files
- Produces: pass/fail results

- [ ] **Step 1: Run full build**

Run: `npm run build`
Expected: EXIT 0, all composite projects build

- [ ] **Step 2: Run unit tests**

Run: `npm test`
Expected: EXIT 0, 100% pass

- [ ] **Step 3: Run eval suite**

Run: `npm run eval`
Expected: EXIT 0, 4-tier evals 100% pass

- [ ] **Step 4: Commit (if anything changed during verification)**

```bash
git add -A
git commit -m "Fix verification issues" (only if needed)

### Task 12: Commit all and push to origin main

**Files:**
- Modify: none (git operations only)

**Interfaces:**
- Consumes: all staged changes
- Produces: commit on main, pushed to origin

- [ ] **Step 1: Stage all changes**

Run: `git add .`

- [ ] **Step 2: Commit**

```bash
git commit -m "Add prompt-injection input guardrails, modularize tool registration, and add Dependabot

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [ ] **Step 3: Push to origin main**

Run: `git push origin main`
Expected: pushed successfully, working tree clean

- [ ] **Step 4: Verify clean tree**

Run: `git status`
Expected: clean

---

## Self-Review

1. **Spec coverage:** All four pillars covered (Tasks 1-5 = prompt guardrails, Tasks 6-8 = supply chain, Tasks 9 = modularity, Tasks 10-12 = verify/push). Every requirement from the approved design has a task.

2. **Step scan:** Each step lets the implementer write exactly one reasonable thing (a test, an import, a register function, a commit). No step carries more than that.

3. **Type consistency:** `sanitizeUntrusted(input: string): { sanitized: string; isSafe: boolean }` is defined in Task 1 and consumed in Tasks 4 and 5. `registerX(server, deps): void` is defined in Task 9 and used in Task 9 Step 7.

4. **Review Focus:** Each Review Focus item maps to a task: control/zero-width stripping (Task 3 tests), injection markers (Task 3 tests), delimiter wrapping at boundary not storage (Tasks 3, 5), RAG tests unaffected (Task 5 Step 3), `--ignore-scripts` (Task 7), lockfile integrity (Task 7), all tools preserved (Task 9 Step 8), build passes (Task 11).

5. **Proportion:** Plan is ~2x the spec — appropriate for 4 pillars with 12 tasks. Code blocks are signatures and test assertions only, no full function bodies except the sanitizeUntrusted algorithm which the tests don't fully determine.