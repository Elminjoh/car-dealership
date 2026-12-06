// Opening hours and appointment slot generation (pure, unit-tested).

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAYS)[number];
export type DayHours = { closed: boolean; open: string; close: string };
export type OpeningHours = Record<DayKey, DayHours>;

export const DAY_LABELS: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export const DEFAULT_HOURS: OpeningHours = {
  mon: { closed: false, open: "09:00", close: "18:00" },
  tue: { closed: false, open: "09:00", close: "18:00" },
  wed: { closed: false, open: "09:00", close: "18:00" },
  thu: { closed: false, open: "09:00", close: "18:00" },
  fri: { closed: false, open: "09:00", close: "18:00" },
  sat: { closed: false, open: "09:00", close: "17:00" },
  sun: { closed: true, open: "10:00", close: "16:00" },
};

/** How long each viewing/test-drive slot is, in minutes. */
export const SLOT_MINUTES = 30;
/** How far ahead customers can book, in days. */
export const BOOKING_WINDOW_DAYS = 60;

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isTime(s: unknown): s is string {
  return typeof s === "string" && TIME_RE.test(s);
}

export function isDateString(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h! * 60 + m!;
}

export function fromMinutes(mins: number): string {
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

/** Parse stored JSON, falling back to defaults for anything missing/invalid. */
export function parseHours(json: string | null | undefined): OpeningHours {
  let raw: unknown = null;
  try {
    raw = json ? JSON.parse(json) : null;
  } catch {
    raw = null;
  }
  const out = {} as OpeningHours;
  for (const day of DAYS) {
    const v = (raw as Record<string, Partial<DayHours>> | null)?.[day];
    const def = DEFAULT_HOURS[day];
    out[day] = {
      closed: typeof v?.closed === "boolean" ? v.closed : def.closed,
      open: isTime(v?.open) ? v.open : def.open,
      close: isTime(v?.close) ? v.close : def.close,
    };
  }
  return out;
}

/** Day of week for a YYYY-MM-DD date, independent of server timezone. */
export function dayKeyFor(date: string): DayKey {
  const jsDay = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return DAYS[(jsDay + 6) % 7]!;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Every slot start time for a date, within opening hours. */
export function slotsForDate(hours: OpeningHours, date: string, slotMinutes = SLOT_MINUTES): string[] {
  const day = hours[dayKeyFor(date)];
  if (day.closed) return [];
  const open = toMinutes(day.open);
  const close = toMinutes(day.close);
  const slots: string[] = [];
  for (let t = open; t + slotMinutes <= close; t += slotMinutes) slots.push(fromMinutes(t));
  return slots;
}

/**
 * Bookable slots for a vehicle on a date: within opening hours, not already
 * booked, not in the past, and within the booking window.
 */
export function availableSlots(opts: {
  hours: OpeningHours;
  date: string;
  booked: string[];
  now: { date: string; time: string };
  slotMinutes?: number;
}): string[] {
  const { hours, date, booked, now } = opts;
  if (!isDateString(date)) return [];
  if (date < now.date || date > addDays(now.date, BOOKING_WINDOW_DAYS)) return [];
  const taken = new Set(booked);
  return slotsForDate(hours, date, opts.slotMinutes).filter(
    (slot) => !taken.has(slot) && (date > now.date || slot > now.time),
  );
}

/** Group consecutive days with identical hours: "Mon – Fri  09:00 – 18:00". */
export function summariseHours(hours: OpeningHours): { days: string; hours: string }[] {
  const short = (d: DayKey) => DAY_LABELS[d].slice(0, 3);
  const label = (h: DayHours) => (h.closed ? "Closed" : `${h.open} – ${h.close}`);
  const groups: { from: DayKey; to: DayKey; hours: string }[] = [];
  for (const day of DAYS) {
    const text = label(hours[day]);
    const last = groups[groups.length - 1];
    if (last && last.hours === text) last.to = day;
    else groups.push({ from: day, to: day, hours: text });
  }
  return groups.map((g) => ({
    days: g.from === g.to ? short(g.from) : `${short(g.from)} – ${short(g.to)}`,
    hours: g.hours,
  }));
}
