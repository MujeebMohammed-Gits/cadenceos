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
- `npm audit --audit-level=high` must be clean on every push/PR (`.github/workflows/security-audit.yml`).
- Unused dependencies are removed to shrink the transitive tree.
- `child_process`, `eval`, `new Function`, and dynamic `require()` are not used in package source; outbound `fetch` calls (adapters only) are Zod-validated before any network access.

## Vulnerability Disclosure

Report security vulnerabilities to **Mujeeb Mohammed** via the repository issue tracker at https://github.com or the `bugs.url` listed in each package's `package.json`.

Please include:
- Affected package(s) and version(s)
- Steps to reproduce
- Potential impact and severity
- Suggested remediation (if any)

We will acknowledge receipt within 5 business days and keep you informed of the remediation timeline. Public disclosure is coordinated after a fix is released.

## SLSA Provenance

Releases tagged `v*` are published to npm with cryptographic SLSA Build Provenance attestations via `.github/workflows/publish-npm.yml` (`id-token: write`, `npm publish --workspaces --access public --provenance`). Attestations appear on npm and Socket.dev for each published `@cadence-os/*` package.
