// Fact-Forcing Gate header: see packages/skills-agile-delivery/package.json
// @cadence-os/mcp-skills-agile-delivery — Module 9: release_notes_and_changelog_generator
//
// Synthesizes merged PRs and completed tickets into technical changelogs,
// ops notes, and customer/citizen-facing release notes.
import { z } from "zod";
import {
  type HitlGuard,
  ReleaseNotesAndChangelogGeneratorInputSchema,
  type ReleaseNotesAndChangelogGeneratorInput,
  ReleaseNotesAndChangelogGeneratorOutputSchema,
  type ReleaseNotesAndChangelogGeneratorOutput,
} from "@cadence-os/mcp-core";
import { HitlEnforcer, type AuditLoggerPort, type SkillsAgileDeliveryDeps } from "./hitl.js";

const enforcer = new HitlEnforcer();
const DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000000";

function generateReleaseNotes(input: ReleaseNotesAndChangelogGeneratorInput): ReleaseNotesAndChangelogGeneratorOutput {
  const { mergedPRs, completedTickets, version, releaseDate } = input;

  const features = completedTickets.filter((t: { type: string }) => t.type === "feature");
  const bugs = completedTickets.filter((t: { type: string }) => t.type === "bug");

  const breakingChanges = mergedPRs.filter((pr: { labels: string[]; number: number; title: string }) =>
    pr.labels.some((l: string) => l.toLowerCase().includes("breaking")),
  ).map((pr: { number: number; title: string }) => `PR #${pr.number}: ${pr.title}`);

  const changelog = [
    `# Changelog v${version}`,
    `Release date: ${releaseDate}`,
    "",
    "## Features",
    ...features.map((t: { title: string; sizePoints: number }) => `- ${t.title} (${t.sizePoints} pts)`),
    "",
    "## Bug Fixes",
    ...bugs.map((t: { title: string }) => `- ${t.title}`),
    "",
    "## Pull Requests",
    ...mergedPRs.map((pr: { number: number; title: string; author: string }) => `- #${pr.number} ${pr.title} (by ${pr.author})`),
    "",
  ].join("\n");

  const opsNotes = [
    `# Operations Notes v${version}`,
    `Deployed: ${releaseDate}`,
    "",
    "## Deployment Checklist",
    "- [ ] Feature flags reviewed",
    "- [ ] Rollback plan verified",
    "- [ ] Monitoring alerts active",
    "",
  ].join("\n");

  const customerNotes = [
    `# Release Notes v${version}`,
    `Released: ${releaseDate}`,
    "",
    "## What's New",
    ...features.map((t: { title: string }) => `- ${t.title}`),
    "",
    "## Fixed",
    ...bugs.map((t: { title: string }) => `- ${t.title}`),
    "",
  ].join("\n");

  return {
    changelog,
    opsNotes,
    customerReleaseNotes: customerNotes,
    breakingChanges,
    featureCount: features.length,
    bugFixCount: bugs.length,
  };
}

export async function releaseNotesAndChangelogGeneratorHandler(
  input: unknown,
  guard: HitlGuard = { dryRun: true },
  deps: SkillsAgileDeliveryDeps,
): Promise<{
  ok: boolean;
  data?: {
    dryRun: true;
    confirmationToken: string;
    idempotencyKey: string;
    preview: { featureCount: number; bugFixCount: number; breakingChangeCount: number };
  } | {
    dryRun: false;
    confirmationToken: string;
    idempotencyKey: string;
    result: ReleaseNotesAndChangelogGeneratorOutput;
  };
  error?: { code: string; message: string };
  meta: { tool: string; version: string; traceId: string; dryRun: boolean; tokensUsed: number };
}> {
  const { auditLogger, actorId } = deps;
  const tool = "release_notes_and_changelog_generator";
  const meta = {
    tool,
    version: "0.1.0",
    traceId: crypto.randomUUID(),
    dryRun: true,
    tokensUsed: 0,
  };

  let parsed: ReleaseNotesAndChangelogGeneratorInput;
  try {
    parsed = ReleaseNotesAndChangelogGeneratorInputSchema.parse(input);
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
    const output = ReleaseNotesAndChangelogGeneratorOutputSchema.parse(generateReleaseNotes(parsed));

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
            featureCount: output.featureCount,
            bugFixCount: output.bugFixCount,
            breakingChangeCount: output.breakingChanges.length,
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
        result: output,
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
      error: {
        code: "release-notes-and-changelog-generator-error",
        message: err instanceof Error ? err.message : String(err),
      },
      meta,
    };
  }
}
