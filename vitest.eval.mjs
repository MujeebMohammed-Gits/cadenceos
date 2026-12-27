import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    include: ["evals/**/*.test.ts"],
    exclude: ["node_modules", "dist", "**/*.tsbuildinfo"],
  },
  resolve: {
    alias: {
      // Ensure @cadence-os/mcp-core resolves to the workspace source
      // (which has the intelligence layer) rather than stale nested
      // packages/*/node_modules/@cadence-os/mcp-core registry copies.
      "@cadence-os/mcp-core": path.resolve(import.meta.dirname, "packages/core/src/index.ts"),
    },
  },
});
