import { describe, expect, it } from "vitest";
import {
  addDays,
  availableSlots,
  dayKeyFor,
  DEFAULT_HOURS,
  isDateString,
  parseHours,
  slotsForDate,
  summariseHours,
} from "@/lib/hours";

describe("dayKeyFor", () => {
  it("maps dates to weekdays regardless of server timezone", () => {
    expect(dayKeyFor("2026-12-07")).toBe("mon");
    expect(dayKeyFor("2026-12-13")).toBe("sun");
  });
});

describe("isDateString", () => {
  it("rejects impossible dates and bad formats", () => {
    expect(isDateString("2026-02-30")).toBe(false);
    expect(isDateString("2026-2-3")).toBe(false);
    expect(isDateString("2026-12-08")).toBe(true);
  });
});

describe("slotsForDate", () => {
  it("creates 30-minute slots that finish by closing time", () => {
    const slots = slotsForDate(DEFAULT_HOURS, "2026-12-07"); // Monday 09:00–18:00
    expect(slots[0]).toBe("09:00");
    expect(slots.at(-1)).toBe("17:30");
    expect(slots).toHaveLength(18);
  });
  it("returns nothing on closed days", () => {
    expect(slotsForDate(DEFAULT_HOURS, "2026-12-13")).toEqual([]); // Sunday
  });
});

describe("availableSlots", () => {
  const now = { date: "2026-12-07", time: "10:15" };
  it("hides booked slots and slots already passed today", () => {
    const slots = availableSlots({ hours: DEFAULT_HOURS, date: "2026-12-07", booked: ["11:00"], now });
    expect(slots[0]).toBe("10:30");
    expect(slots).not.toContain("11:00");
  });
  it("rejects past dates and dates beyond the booking window", () => {
    expect(availableSlots({ hours: DEFAULT_HOURS, date: "2026-12-06", booked: [], now })).toEqual([]);
    expect(availableSlots({ hours: DEFAULT_HOURS, date: addDays(now.date, 61), booked: [], now })).toEqual([]);
  });
});

describe("parseHours", () => {
  it("falls back to defaults for invalid JSON or fields", () => {
    expect(parseHours("not json")).toEqual(DEFAULT_HOURS);
    const parsed = parseHours(JSON.stringify({ mon: { closed: false, open: "25:00", close: "16:00" } }));
    expect(parsed.mon).toEqual({ closed: false, open: "09:00", close: "16:00" });
  });
});

describe("summariseHours", () => {
  it("groups consecutive identical days", () => {
    expect(summariseHours(DEFAULT_HOURS)).toEqual([
      { days: "Mon – Fri", hours: "09:00 – 18:00" },
      { days: "Sat", hours: "09:00 – 17:00" },
      { days: "Sun", hours: "Closed" },
    ]);
  });
});
