import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["evals/**/*.test.ts"],
    exclude: ["node_modules", "dist", "**/*.tsbuildinfo"],
  },
});
