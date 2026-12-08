// @cadence-os/mcp-server — public API + CLI entrypoint
import { createStdioServer } from "./transports/stdio.js";
import { createStreamableHttpServer } from "./transports/streamable-http.js";
export { createStdioServer, createStreamableHttpServer };
export { authenticate, type AuthResult } from "./auth.js";
export { authorize, type RBACContext } from "./rbac.js";
export { tenantMiddleware, type TenantContext } from "./middleware/tenant.js";
export { AuditLogger } from "./security/audit-log.js";

import { fileURLToPath } from "url";
import { realpathSync, mkdirSync } from "fs";
import { join, normalize } from "path";

// Resolve this module's real path so entrypoint detection works through
// symlinks and mcp-proxy invocations (process.argv[1] may be a link or
// a relative path). Compare case/sep-normalised paths for Windows safety.
const SELF = (() => {
  try {
    return normalize(realpathSync(fileURLToPath(import.meta.url))).toLowerCase();
  } catch {
    return normalize(fileURLToPath(import.meta.url)).toLowerCase();
  }
})();
const SCRIPT = (() => {
  try {
    return process.argv[1]
      ? normalize(realpathSync(process.argv[1])).toLowerCase()
      : "";
  } catch {
    return normalize(process.argv[1] ?? "").toLowerCase();
  }
})();

const isEntrypoint = SCRIPT === SELF;

const DEFAULT_DATA_DIR = join(process.cwd(), "data");

function ensureDefaultDirectories(): void {
  try {
    mkdirSync(DEFAULT_DATA_DIR, { recursive: true });
  } catch (err) {
    // Non-fatal: per-tool storage dirs are created on demand. Report so
    // operators can see why a later write might fail.
    console.error(
      `[cadenceos] warning: could not create default data dir "${DEFAULT_DATA_DIR}": ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

async function main(): Promise<void> {
  const isHttp = process.env.TRANSPORT === "streamable-http";

  try {
    ensureDefaultDirectories();

    if (isHttp) {
      await createStreamableHttpServer();
      console.error("[cadenceos] streamable-http server ready");
    } else {
      await createStdioServer();
      console.error("[cadenceos] stdio server ready on stdin/stdout");
    }
  } catch (err) {
    console.error(
      `[cadenceos] startup failed: ${err instanceof Error ? err.message : String(err)}`
    );
    process.exit(1);
  }
}

// Surface unhandled async failures clearly instead of silently exiting.
process.on("unhandledRejection", (err) => {
  console.error(
    `[cadenceos] unhandled rejection: ${err instanceof Error ? err.message : String(err)}`
  );
  process.exit(1);
});

if (isEntrypoint) {
  void main();
}
