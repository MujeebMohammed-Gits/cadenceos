# Module 16 — Agent Evaluation, Guardrails & Self-Audit

Purpose: Grade generated artifacts (SOWs, stories, charters, steering reports)
against sector rubrics / GDS 14-point / ISO / SOC2, and verify claims &
citations against source tool outputs.

Tools:
- `artifact_quality_and_compliance_evaluator`
- `hallucination_and_citation_verifier`

## artifact_quality_and_compliance_evaluator

Input: `artifactId` (uuid), `artifactType` (`sow`|`user_story`|`charter`|`steering_report`|`other`), `content` (string, min 1), `sector`, `methodologies`, `complianceFrameworks`, `rubricId`, `workspaceId` (uuid), `dryRun` (default true), `confirmationToken`, `idempotencyKey`.

Output: `evaluationId`, `artifactId`, `artifactType`, `overallScore` (0-100), `grade` (A-F), `passed` (>=70), `completenessChecklist`[], `complianceResults`[], `recommendations`[], `terminology`.

HITL: dry_run returns single-use token + key + preview
({evaluationId, overallScore, grade, passed}); confirm consumes them; replay
throws. Audit-logged with hash chain.

## hallucination_and_citation_verifier

Input: `claimText` (string, min 1), `sourceOutputs` (array of record, default []),
`entities` (array of `financial_figure`|`ticket_id`|`date`|`citation`),
`sector`, `methodologies`, `workspaceId`, `dryRun`, `confirmationToken`,
`idempotencyKey`.

Output: `verificationId`, `claimText`, `overallVerdict`
(`verified`|`unverified`|`unsupported`|`contradicted`), `citationFidelity` (0-1),
`unsupportedCount`, `flaggedClaims`[], `recommendations`[], `terminology`.

HITL: same dry_run/confirm/replay contract. Audit-logged.

Worked example (dry_run):
```
tool: artifact_quality_and_compliance_evaluator
input: { artifactId: "<uuid>", artifactType: "sow", content: "...",
         complianceFrameworks: ["gds_14_point", "wcag_2_2_aa"],
         workspaceId: "<uuid>" }
guard: { dryRun: true }
→ data: { dryRun: true, confirmationToken, idempotencyKey,
          preview: { evaluationId, overallScore, grade, passed } }
```
Then confirm with `dryRun: false`, the token, and the key.
