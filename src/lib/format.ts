// Formatting helpers. The dealership is UK-based: GBP, miles, en-GB dates.
// Change these constants to localise the whole site.

export const LOCALE = "en-GB";
export const CURRENCY = "GBP";
/** Timezone the dealership operates in (used for "today", timestamps, slots). */
export const DEALER_TZ = process.env.NEXT_PUBLIC_DEALER_TIMEZONE || "Europe/London";

const priceFmt = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 });
const numberFmt = new Intl.NumberFormat(LOCALE);

export function formatPrice(amount: number): string {
  return priceFmt.format(amount);
}

/** Compact price for chart axes: £12k, £1.2m. */
export function formatPriceShort(amount: number): string {
  if (amount >= 1_000_000) return `£${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (amount >= 1_000) return `£${Math.round(amount / 1_000)}k`;
  return formatPrice(amount);
}

export function formatNumber(n: number): string {
  return numberFmt.format(n);
}

export function formatMileage(miles: number): string {
  return `${numberFmt.format(miles)} miles`;
}

/** Timestamp (createdAt etc.) in dealership time: "6 Dec 2026, 14:05". */
export function formatDateTime(d: Date): string {
  return d.toLocaleString(LOCALE, {
    timeZone: DEALER_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Timestamp as a date only, in dealership time. */
export function formatDate(d: Date): string {
  return d.toLocaleDateString(LOCALE, { timeZone: DEALER_TZ, day: "numeric", month: "short", year: "numeric" });
}

/** Date-only fields (MOT expiry, sale date) are stored at UTC midnight. */
export function formatCalendarDate(d: Date): string {
  return d.toLocaleDateString(LOCALE, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

/** Date-only value → "YYYY-MM-DD" for <input type="date">. */
export function toDateInput(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

/** "2026-12-08" + "10:30" → "Tue 8 Dec 2026 at 10:30". */
export function formatAppointment(date: string | null, time: string | null): string {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00Z`);
  const day = d.toLocaleDateString(LOCALE, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return time ? `${day} at ${time}` : day;
}

/** Current date and time in the dealership timezone. */
export function dealerNow(now: Date = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEALER_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function vehicleTitle(v: { year: number; make: string; model: string }): string {
  return `${v.year} ${v.make} ${v.model}`;
}

export function saleRef(id: number): string {
  return `S-${String(id).padStart(5, "0")}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Split multi-line text into non-empty trimmed lines. */
export function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** Split text into paragraphs on blank lines. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
