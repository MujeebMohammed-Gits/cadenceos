import { describe, it, expect } from "vitest";
import { DeliveryProfileEngine } from "../src/delivery-profile";

describe("DeliveryProfileEngine", () => {
  it("defaults to private_enterprise + scrum", () => {
    const engine = new DeliveryProfileEngine();
    expect(engine.getSector()).toBe("private_enterprise");
    expect(engine.getMethodologies()).toContain("scrum");
    expect(engine.getComplianceFrameworks()).toEqual([]);
  });

  it("accepts custom sector + frameworks", () => {
    const engine = new DeliveryProfileEngine({
      workspaceId: "11111111-1111-1111-1111-111111111111",
      sector: "public_gds",
      complianceFrameworks: ["gds_14_point", "iso_27001"],
    });
    expect(engine.getSector()).toBe("public_gds");
    expect(engine.isComplianceActive("gds_14_point")).toBe(true);
    expect(engine.isComplianceActive("soc2_type_ii")).toBe(false);
  });

  it("resolves methodology terminology", () => {
    const engine = new DeliveryProfileEngine({
      methodologies: ["safe"],
    });
    expect(engine.resolveTerminology("timebox")).toBe("Program Increment (PI)");
    expect(engine.resolveTerminology("planning")).toBe("PI Planning");
  });

  it("falls back to capitalized concept when no override", () => {
    const engine = new DeliveryProfileEngine();
    expect(engine.resolveTerminology("unknown_concept")).toBe("Unknown_concept");
  });

  it("returns compliance rules for active framework", () => {
    const engine = new DeliveryProfileEngine({
      complianceFrameworks: ["gds_14_point"],
    });
    const rules = engine.getComplianceRules("gds_14_point");
    expect(rules.length).toBeGreaterThan(0);
    expect(rules[0].id).toBe("gds-1");
  });

  it("filters compliance rules by gate", () => {
    const engine = new DeliveryProfileEngine({
      complianceFrameworks: ["gds_14_point"],
    });
    const liveRules = engine.getComplianceRules("gds_14_point", "live");
    const alphaRules = engine.getComplianceRules("gds_14_point", "alpha");
    expect(liveRules.length).toBeGreaterThan(0);
    const hasGds14 = liveRules.some((r) => r.id === "gds-14");
    const hasGds5Alpha = alphaRules.some((r) => r.id === "gds-5");
    expect(hasGds14).toBe(true);
    expect(hasGds5Alpha).toBe(true);
  });

  it("updateProfile validates via zod", () => {
    const engine = new DeliveryProfileEngine();
    engine.updateProfile({ sector: "global_consulting" });
    expect(engine.getSector()).toBe("global_consulting");
  });
});
