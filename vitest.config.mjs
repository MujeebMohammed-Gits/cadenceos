import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    include: ["packages/*/tests/**/*.test.ts"],
    exclude: ["node_modules", "dist", "**/*.tsbuildinfo"],
  },
  resolve: {
    alias: {
      // Ensure @cadence-os/mcp-core always resolves to the workspace source
      // rather than a stale registry copy nested under packages/*/node_modules.
      // Without this, vitest on Linux can resolve to an old npm-published
      // version whose dist uses `export *` and fails to expose sanitizeUntrusted.
      "@cadence-os/mcp-core": path.resolve(import.meta.dirname, "packages/core/src/index.ts"),
    },
  },
});
