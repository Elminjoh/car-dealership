import { describe, expect, it } from "vitest";
import { buildVehicleWhere, filtersToQuery, parseVehicleFilters } from "@/lib/vehicle-filters";

describe("parseVehicleFilters", () => {
  it("parses budget, enums and repeated features; ignores junk", () => {
    const f = parseVehicleFilters({
      maxPrice: "£15,000",
      fuel: "DIESEL",
      transmission: "SPACESHIP",
      feature: ["Sat nav", "Heated seats"],
      sort: "price_asc",
      page: "-3",
    });
    expect(f.maxPrice).toBe(15000);
    expect(f.fuel).toBe("DIESEL");
    expect(f.transmission).toBeUndefined();
    expect(f.features).toEqual(["Sat nav", "Heated seats"]);
    expect(f.sort).toBe("price_asc");
    expect(f.page).toBe(1);
  });
});

describe("buildVehicleWhere", () => {
  it("never shows sold cars publicly, even if status is requested", () => {
    const where = buildVehicleWhere(parseVehicleFilters({ status: "SOLD" }), { publicOnly: true });
    expect(where).toEqual({ AND: [{ status: { in: ["AVAILABLE", "PENDING"] } }] });
  });
  it("requires every selected feature", () => {
    const where = buildVehicleWhere(parseVehicleFilters({ feature: ["Sat nav", "Tow bar"] }), { publicOnly: false });
    expect(where.AND).toEqual([
      { features: { some: { name: "Sat nav" } } },
      { features: { some: { name: "Tow bar" } } },
    ]);
  });
  it("matches each keyword against several fields", () => {
    const where = buildVehicleWhere(parseVehicleFilters({ q: "ford focus" }), { publicOnly: true });
    expect(Array.isArray(where.AND) && where.AND.length).toBe(3);
  });
});

describe("filtersToQuery", () => {
  it("round-trips filters and drops defaults", () => {
    const f = parseVehicleFilters({ make: "Ford", feature: ["Sat nav"], page: "1" });
    expect(filtersToQuery(f, { page: 2 })).toBe("?make=Ford&page=2&feature=Sat+nav");
  });
});
