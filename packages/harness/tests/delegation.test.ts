import { describe, it, expect } from "vitest";
import { DeliveryPersonaDelegator } from "../src/delegation";

describe("DeliveryPersonaDelegator", () => {
  it("delegates bid-manager with its tool set", () => {
    const d = new DeliveryPersonaDelegator();
    const ctx = d.delegate("bid-manager", {
      workspaceId: "w1",
      actorId: "a1",
    });
    expect(ctx.persona).toBe("bid-manager");
    expect(ctx.workspaceId).toBe("w1");
    expect(ctx.allowedTools).toContain("rfp_tender_deconstructor");
    expect(ctx.allowedTools).toContain("sow_and_contract_generator");
    expect(ctx.allowedTools).not.toContain("budget_and_evm_controller");
  });

  it("delegates finops-controller with financial tools", () => {
    const d = new DeliveryPersonaDelegator();
    const ctx = d.delegate("finops-controller", {
      workspaceId: "w1",
      actorId: "a1",
    });
    expect(ctx.allowedTools).toContain("budget_and_evm_controller");
    expect(ctx.allowedTools).toContain("cost_of_delay_and_roi_calculator");
    expect(ctx.allowedTools).not.toContain("rfp_tender_deconstructor");
  });

  it("canUseTool reflects allowed tools", () => {
    const d = new DeliveryPersonaDelegator();
    const ctx = d.delegate("scrum-master", {
      workspaceId: "w1",
      actorId: "a1",
    });
    expect(d.canUseTool(ctx, "sprint_and_pi_plan_synthesizer")).toBe(true);
    expect(d.canUseTool(ctx, "sow_and_contract_generator")).toBe(false);
  });

  it("add/remove tool permission works", () => {
    const d = new DeliveryPersonaDelegator();
    const ctx = d.delegate("gds-assessor", {
      workspaceId: "w1",
      actorId: "a1",
    });
    expect(d.canUseTool(ctx, "executive_steering_report_generator")).toBe(false);
    d.addToolPermission("gds-assessor", "executive_steering_report_generator");
    expect(d.canUseTool(ctx, "executive_steering_report_generator")).toBe(true);
    d.removeToolPermission("gds-assessor", "executive_steering_report_generator");
    expect(d.canUseTool(ctx, "executive_steering_report_generator")).toBe(false);
  });
});
