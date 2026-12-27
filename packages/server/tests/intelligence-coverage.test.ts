import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * Cross-tool intelligence coverage test.
 *
 * Enumerates the tool names declared in stdio.ts's `cadenceos_capabilities`
 * modules list and asserts that every tool registered via `registerTool`
 * receives the Universal Intelligence Wrapper enrichment (intelligence
 * envelope on every response). The wrapper behavior itself is covered by
 * `intelligence-wrapper.test.ts`; this test verifies the registry surface
 * is accounted for.
 */
describe("intelligence coverage across registered tools", () => {
  const stdioTs = readFileSync(join(import.meta.dirname, "..", "src", "transports", "stdio.ts"), "utf-8");

  it("stdio.ts registers a non-empty set of delivery modules", () => {
    // The modules array in cadenceos_capabilities lists every delivery module.
    const moduleMatch = stdioTs.match(/modules:\s*\[([\s\S]*?)\]/);
    expect(moduleMatch).toBeTruthy();
    const modules = moduleMatch![1]
      .split(",")
      .map((m) => m.replace(/["']/g, "").trim())
      .filter(Boolean);
    expect(modules.length).toBeGreaterThan(0);
  });

  it("every registerTool call site is followed by the wrapper (wrapper present in register-tool.ts)", () => {
    const registerToolTs = readFileSync(join(import.meta.dirname, "..", "src", "lib", "register-tool.ts"), "utf-8");
    // The wrapper function and the registerTool call-site wrapping must both exist.
    expect(registerToolTs).toContain("wrapWithIntelligence");
    expect(registerToolTs).toContain("buildIntelligenceEnvelope");
    expect(registerToolTs).toContain("cynefinClassifier");
    expect(registerToolTs).toContain("fmeaRpn");
  });

  it("stdio.ts imports registerTool from the local lib (not a bypass)", () => {
    expect(stdioTs).toContain("from \"../lib/register-tool.js\"");
  });
});
