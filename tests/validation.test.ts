import { describe, expect, it } from "vitest";
import { bookingSchema, sellRequestSchema, signupSchema, vehicleSchema } from "@/lib/validation";
import { safeNext } from "@/lib/urls";

describe("signupSchema", () => {
  it("normalises email and checks passwords match", () => {
    const ok = signupSchema.safeParse({
      name: "Sam",
      email: " Sam@Example.COM ",
      phone: "07700 900123",
      password: "longenough",
      confirmPassword: "longenough",
    });
    expect(ok.success && ok.data.email).toBe("sam@example.com");
    const bad = signupSchema.safeParse({
      name: "Sam",
      email: "sam@example.com",
      phone: "07700 900123",
      password: "longenough",
      confirmPassword: "different",
    });
    expect(bad.success).toBe(false);
  });
});

describe("bookingSchema", () => {
  it("needs a date and time for viewings but only a message for enquiries", () => {
    expect(bookingSchema.safeParse({ vehicleId: "v1", type: "VIEWING", message: "" }).success).toBe(false);
    expect(
      bookingSchema.safeParse({
        vehicleId: "v1",
        type: "TEST_DRIVE",
        appointmentDate: "2026-12-08",
        appointmentTime: "10:30",
        message: "",
      }).success,
    ).toBe(true);
    expect(bookingSchema.safeParse({ vehicleId: "v1", type: "ENQUIRY", message: "Is it ULEZ?" }).success).toBe(true);
  });
});

describe("sellRequestSchema", () => {
  it("accepts formatted prices and mileage", () => {
    const r = sellRequestSchema.safeParse({
      registration: "ab12 cde",
      make: "Ford",
      model: "Fiesta",
      year: "2018",
      mileage: "45,000",
      fuelType: "PETROL",
      transmission: "MANUAL",
      condition: "GOOD",
      askingPrice: "£7,500",
      previousOwners: "",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.mileage).toBe(45000);
      expect(r.data.askingPrice).toBe(7500);
      expect(r.data.registration).toBe("AB12 CDE");
      expect(r.data.previousOwners).toBeUndefined();
    }
  });
  it("rejects a missing asking price instead of treating it as zero", () => {
    const r = sellRequestSchema.safeParse({
      registration: "AB12CDE",
      make: "Ford",
      model: "Fiesta",
      year: "2018",
      mileage: "45000",
      fuelType: "PETROL",
      transmission: "MANUAL",
      condition: "GOOD",
      askingPrice: "",
    });
    expect(r.success).toBe(false);
  });
});

describe("vehicleSchema", () => {
  it("parses MOT date and optional engine size", () => {
    const r = vehicleSchema.safeParse({
      make: "BMW",
      model: "3 Series",
      year: "2020",
      mileage: "30000",
      price: "18995",
      status: "AVAILABLE",
      fuelType: "DIESEL",
      transmission: "AUTOMATIC",
      bodyType: "SALOON",
      doors: "4",
      condition: "EXCELLENT",
      engineSize: "",
      motExpiry: "2027-03-01",
      accidentFree: true,
      featured: false,
      videoUrl: "",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.engineSize).toBeUndefined();
      expect(r.data.motExpiry?.toISOString()).toBe("2027-03-01T00:00:00.000Z");
    }
  });
});

describe("safeNext", () => {
  it("blocks off-site redirects", () => {
    expect(safeNext("/cars/abc")).toBe("/cars/abc");
    expect(safeNext("//evil.com")).toBe("/account");
    expect(safeNext("https://evil.com")).toBe("/account");
    expect(safeNext("/\\evil.com")).toBe("/account");
  });
});
