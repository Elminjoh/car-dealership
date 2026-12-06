import "server-only";
import { cache } from "react";
import { db } from "./db";
import { DEFAULT_HOURS, parseHours } from "./hours";

/** Used the first time the site runs; everything is editable in Admin → Settings / Content. */
export const DEFAULT_SETTINGS = {
  dealershipName: "Northgate Motors",
  tagline: "Quality used cars, honestly priced",
  phone: "01234 567890",
  email: "sales@example.com",
  address: "1 Forecourt Way\nAnytown\nAB1 2CD",
  mapUrl: null as string | null,
  openingHours: JSON.stringify(DEFAULT_HOURS),
  heroTitle: "Find your next car",
  heroSubtitle: "Hand-picked, fully inspected used cars with transparent history. Book a viewing or test drive online in seconds.",
  aboutText:
    "We're an independent family-run dealership. Every car is inspected, HPI checked and comes with a full history report, so you know exactly what you're buying.",
};

export const getSettings = cache(async () => {
  let row = await db.siteSettings.findUnique({ where: { id: 1 } });
  if (!row) {
    row = await db.siteSettings
      .create({ data: { id: 1, ...DEFAULT_SETTINGS } })
      .catch(() => db.siteSettings.findUniqueOrThrow({ where: { id: 1 } }));
  }
  return { ...row, hours: parseHours(row.openingHours) };
});

export type Settings = Awaited<ReturnType<typeof getSettings>>;

export function splitList(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}
