# Supply Chain Security & Package Metadata Hardening — Design

**Date:** 2026-12-20
**Status:** Proposed (awaiting approval to implement)
**Scope:** Root `package.json` + 14 workspace packages under `packages/*/`; new `.github/workflows/publish-npm.yml` and `security-audit.yml`; new root `SECURITY.md`.

## Intent and why
The `@cadence-os/*` npm packages need maximum Supply Chain Security and Quality scores on Socket.dev and Glama. Current recon shows:
- None of the 14 workspace packages have `author` or `engines`; most lack `description` (blank descriptions hurt Socket scores).
- Root lacks `author`, `keywords`, and `publishConfig.provenance`; root description has mojibake encoding (`CadenceOS Ã¢â‚¬â€ AI...`).
- No root `SECURITY.md`; no SLSA provenance publishing workflow; no security-audit CI workflow.
- `ci.yml` already runs `npm ci` → `npm run build` → `npm test` → `npm run eval` on node 22 & 24 for every push/PR.

## Goals
1. Complete, accurate metadata on all 14 workspace packages + root: `description`, `license: MIT`, `author: "Mujeeb Mohammed"`, `homepage`, `repository` (`type: git`, real URL + `directory: packages/<pkg>`), `bugs`, `keywords`, `engines.node`, `publishConfig` (`access: public`, `provenance: true`).
2. Supply-chain audit: `npm audit --audit-level=high` clean; remove unused deps; lockfile uses `sha512-` integrity hashes; zero dynamic code execution (`child_process`, `eval`, `new Function`, dynamic `require()`); Zod-validated input before any file/network access.
3. Add root `SECURITY.md` documenting the security model (HITL `dryRun` confirmation tokens, SHA-256 `AuditLogger`, `MockSandbox` zero-network default, bearer auth for HTTP mode, vulnerability disclosure contact).
4. Add `.github/workflows/publish-npm.yml` (version-tag `v*` + `workflow_dispatch` triggers; `id-token: write`; `npm publish --workspaces --access public --provenance` for SLSA provenance attestations) and `security-audit.yml` (`npm audit --audit-level=high` + TypeScript + test checks on every push/PR).
5. Verify: `npm test`, `npm run build`, `npm run eval` all clean; if green, bump all packages to `0.2.2`, commit, push to `origin main`.

## Non-goals
- Changing package runtime code beyond metadata/CI/docs.
- Actually publishing to npm (the provenance workflow is authored; publishing is a separate release decision).
- Fixing transitive-dependency vulnerabilities beyond what `npm audit --audit-level=high` flags as directly actionable.

## Anti-goals
- Do not bump versions unless `npm test` + `npm run build` + `npm run eval` all pass clean.
- Do not install one-off tooling (e.g. `depcheck` via npx) unless clearly justified; a targeted import scan is equivalent here.

## Constraints (from CLAUDE.md / repo)
- `dryRun: true` first before any mutating action (N/A to metadata/CI docs, but noted for the security model documented in SECURITY.md).
- Root is `"type": "module"`. Build = per-package `tsc -b`; test = `vitest run`; eval = `vitest run --config vitest.eval.mjs`.
- Do not introduce new runtime dependencies unless justified.

## Approaches considered
- **Follow the spec literally for metadata** (chosen). One sensible way: add/fix every field the spec lists across all 15 package.json files. Metadata is mechanical; there's no real alternative that satisfies the goal.
- **depcheck via npx** (rejected): requires network and a one-off tool; a targeted import/scan of `dependencies` vs. actual imports is equivalent here and needs no install.
- **Spec's `homepage: https://github.io` / `repository.url: https://github.com`** (rejected as written): these look like typos. Existing packages use `https://github.com` and `git+https://github.com/MujeebMohammed-Gits/cadenceos.git`. Proposal: use `https://github.com` for homepage; keep the real repo URL and add the `directory` field.

## The how
**Metadata (14 workspace packages + root):** write one-line `description` per package role; add `author: "Mujeeb Mohammed"`, `engines: { node: ">=20.0.0" }`, `publishConfig.provenance: true`; ensure `license`, `repository` + `directory`, `bugs`, `homepage`, `keywords` present everywhere; fix root description encoding.

**Dependency/runtime audit:** run `npm audit`; manually scan each package's `dependencies`/`devDependencies` against actual imports (grep) to spot unused deps; confirm `fetch` call sites in adapters are Zod-guarded (adapters already depends on `zod`); confirm no `child_process`/`eval`/`new Function`/`require(` in source (recon: none, except `eval` in `packages/skills/SKILL.md` docs which is fine).

**Files to add/modify:**
- `package.json` (root) + `packages/*/package.json` (14) — metadata enrichment.
- `.github/workflows/publish-npm.yml` (new) — SLSA provenance publish.
- `.github/workflows/security-audit.yml` (new) — audit + TS + test on push/PR.
- `SECURITY.md` (new, root) — security model + disclosure contact.

**Verification & release:** `npm test`, `npm run build`, `npm run eval`; if all green, bump every package to `0.2.2`, `git add .`, commit, push `origin main`.

## Open questions (need your answer)
1. `homepage`: use `https://github.com` (matches existing packages) instead of the spec's `https://github.io`?
2. `repository.url`: keep the real URL `git+https://github.com/MujeebMohammed-Gits/cadenceos.git` and add `directory: packages/<pkg>`, rather than the spec's bare `https://github.com`?
3. `engines.node`: spec says `>=20.0.0`, but root/CI use `>=22.0.0` / node 22 & 24. Keep `>=22.0.0` on root or set `>=20.0.0` everywhere as the spec says?
4. Version bump to `0.2.2`: proceed only if `npm test` + `npm run build` + `npm run eval` all pass?

## Approval requested
Approve this design so I can implement: metadata edits across 15 package.json files, two new workflow files, `SECURITY.md`, then verify/build/test/eval, bump to `0.2.2`, commit, and push to `origin main`.
