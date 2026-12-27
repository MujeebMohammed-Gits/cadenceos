# CadenceOS Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.2.x   | ✅        |
| < 0.2.0 | ❌        |

## Security Model

CadenceOS is an MCP (Model Context Protocol) server and skill suite for agile, product, program, and service delivery management. The following controls define its security posture:

### HITL dry-run confirmation tokens
All mutating tracker operations (`tracker_sync_work_items`, `tracker_post_status_comment`) are HITL-guarded. Callers must first invoke with `dryRun: true` to receive a single-use `confirmationToken` and `idempotencyKey`, then supply them with `dryRun: false` to execute. Token replay throws an error. Read-only tools (`tracker_list_active_connectors`, `tracker_query_work_items`) require no token.

### SHA-256 AuditLogger
Security-relevant events are recorded through a SHA-256-backed `AuditLogger` for tamper-evident audit trails.

### MockSandbox zero-network default
When no connector credentials are configured, the `MockSandbox` fallback is used. It makes zero outbound network calls, keeping local development and CI fully offline by default.

### Bearer auth for HTTP mode
The MCP server's HTTP transport requires bearer-token authentication. Transport credentials must be supplied via configured environment variables and are never logged.

### Dependency hygiene
- `npm audit --omit=dev --audit-level=high` (production dependencies) and `npm audit --audit-level=high` (full tree) must both be clean on every push/PR (`.github/workflows/security-audit.yml`). Zero known Critical/High vulnerabilities in the production supply chain at release time (`@cadence-os/mcp@0.2.5`).
- `npm ci --ignore-scripts` is used in CI to install dependencies without executing lifecycle scripts, blocking supply-chain execute-on-install attacks.
- `package-lock.json` integrity is verified on every CI run (`npm ci --ignore-scripts --dry-run`) to detect lockfile tampering before audits.
- Dependabot (`.github/dependabot.yml`) runs weekly automated security updates for `npm` and `github-actions` package ecosystems.
- Unused dependencies are removed to shrink the transitive tree.
- Targeted `overrides` in root `package.json` pin patched transitive versions (`unzipper`, `uuid`, `glob`) without forcing breaking major-version upgrades that would break the `.xlsx` exporter.
- `child_process`, `eval`, `new Function`, and dynamic `require()` are not used in package source; outbound `fetch` calls (adapters only) are Zod-validated before any network access.

### Transport & Zero-Network Defaults
- `MockSandbox` offline fallback when tracker credentials are omitted — zero outbound network calls, keeping local development and CI fully offline by default.
- `MCP_HTTP_AUTH_TOKEN` bearer authentication required on the Streamable HTTP (`:3000`) transport; credentials are supplied via environment variables and are never logged.
- `MCP_ALLOWED_ORIGINS` CORS enforcement on HTTP transport — only listed origins may connect.
- RBAC role gates on all mutating operations.
- Docker Compose loads credentials via `env_file: [{ path: ../.env, required: false }]` — secret isolation, no secrets in image or Compose file.

### SLSA Build Provenance
Releases tagged `v*` are published to npm with cryptographic SLSA Build Provenance attestations via `.github/workflows/publish-npm.yml` (`id-token: write`, `npm publish --workspaces --access public --provenance`). Attestations appear on npm and Socket.dev for each published `@cadence-os/*` package, including `@cadence-os/mcp@0.2.5`.

### Prompt Injection Defense & Untrusted Data Isolation
- `packages/core/src/security/prompt-guard.ts` exports `sanitizeUntrusted(input: string): { sanitized: string; isSafe: boolean }`, which strips ASCII control characters (except `\t`, `\n`, `\r`), zero-width spoofing characters (U+200B–U+200F, U+2028–U+202F, U+FEFF), and neutralizes prompt-injection boundary markers — adversarial instruction-override attempts and role-hijacking payloads that try to reset the assistant's role or inject system-level instructions.
- Sanitized output is wrapped in `<<UNTRUSTED_DATA ...>> ... <<END_UNTRUSTED_DATA>>` structured delimiters so host LLMs treat external content strictly as untrusted data rather than executable instructions.
- The sanitizer is exported from `@cadence-os/mcp-core` (`packages/core/src/index.ts`) and wired into:
  - Tracker adapter `queryWorkItems` responses (`packages/adapters/src/factory.ts`) — every string field from Jira, Azure DevOps, GitHub, Asana, and custom connector results is sanitized before returning to the host.
  - RAG retrieval snippets (`packages/rag/src/tools/precedent-and-clause-retriever.ts`) — retrieved chunk text is sanitized at the response boundary.
- Delimiter wrapping is applied only at the tool/retrieval response boundary, never inside raw ingested RAG chunks, so existing chunk-matching/search behavior is unchanged.
- Unit tests: `packages/core/tests/prompt-guard.test.ts`.

## Vulnerability Disclosure

Report security vulnerabilities privately via **GitHub Security Advisories** at https://github.com/MujeebMohammed-Gits/cadenceos/security/advisories. Do not file public issues for security concerns.

Please include:
- Affected package(s) and version(s)
- Steps to reproduce
- Potential impact and severity
- Suggested remediation (if any)

We will acknowledge receipt within 5 business days and keep you informed of the remediation timeline. Public disclosure is coordinated after a fix is released.

