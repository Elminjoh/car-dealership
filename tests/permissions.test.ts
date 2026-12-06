import { describe, expect, it } from "vitest";
import { can } from "@/lib/permissions";

describe("role permissions", () => {
  it("only admins see sell-my-car requests, staff accounts and settings", () => {
    for (const p of ["sellRequests.manage", "users.manage", "settings.manage"] as const) {
      expect(can("ADMIN", p)).toBe(true);
      expect(can("SALES", p)).toBe(false);
      expect(can("EDITOR", p)).toBe(false);
    }
  });
  it("sales reps manage leads and pricing but not listings or content", () => {
    expect(can("SALES", "leads.manage")).toBe(true);
    expect(can("SALES", "inventory.pricing")).toBe(true);
    expect(can("SALES", "inventory.manage")).toBe(false);
    expect(can("SALES", "content.manage")).toBe(false);
  });
  it("editors manage listings and pages but not leads or sales", () => {
    expect(can("EDITOR", "inventory.manage")).toBe(true);
    expect(can("EDITOR", "content.manage")).toBe(true);
    expect(can("EDITOR", "leads.manage")).toBe(false);
    expect(can("EDITOR", "sales.manage")).toBe(false);
    expect(can("EDITOR", "inventory.delete")).toBe(false);
  });
});
