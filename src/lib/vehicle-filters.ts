import type { BodyType, FuelType, Prisma, Transmission, VehicleStatus } from "@prisma/client";
import { BODY_LABELS, FUEL_LABELS, TRANSMISSION_LABELS, VEHICLE_STATUS_LABELS } from "./labels";

// Turns URL search params into a typed filter object and a Prisma `where`.
// Used by the public /cars search and the admin inventory list.

export type SearchParams = Record<string, string | string[] | undefined>;

export const SORTS = {
  newest: { label: "Newest listings", orderBy: [{ createdAt: "desc" }] },
  price_asc: { label: "Price: low to high", orderBy: [{ price: "asc" }] },
  price_desc: { label: "Price: high to low", orderBy: [{ price: "desc" }] },
  mileage_asc: { label: "Lowest mileage", orderBy: [{ mileage: "asc" }] },
  year_desc: { label: "Year: newest first", orderBy: [{ year: "desc" }, { createdAt: "desc" }] },
} satisfies Record<string, { label: string; orderBy: Prisma.VehicleOrderByWithRelationInput[] }>;

export type SortKey = keyof typeof SORTS;

export interface VehicleFilters {
  q?: string;
  make?: string;
  model?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  maxMileage?: number;
  fuel?: FuelType;
  transmission?: Transmission;
  body?: BodyType;
  doors?: number;
  features: string[];
  status?: VehicleStatus; // admin only
  sort: SortKey;
  page: number;
}

export function first(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  const t = s?.trim();
  return t ? t : undefined;
}

export function all(v: string | string[] | undefined): string[] {
  return (Array.isArray(v) ? v : v ? [v] : []).map((s) => s.trim()).filter(Boolean);
}

export function toInt(v: string | undefined, min = 0, max = Number.MAX_SAFE_INTEGER): number | undefined {
  if (!v) return undefined;
  const n = Number(v.replace(/[£,\s]/g, ""));
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function oneOf<K extends string>(labels: Record<K, string>, v: string | undefined): K | undefined {
  return v && v in labels ? (v as K) : undefined;
}

export function parseVehicleFilters(sp: SearchParams): VehicleFilters {
  const sort = first(sp.sort);
  return {
    q: first(sp.q)?.slice(0, 100),
    make: first(sp.make),
    model: first(sp.model),
    minPrice: toInt(first(sp.minPrice)),
    maxPrice: toInt(first(sp.maxPrice)),
    minYear: toInt(first(sp.minYear), 1900, 2100),
    maxYear: toInt(first(sp.maxYear), 1900, 2100),
    maxMileage: toInt(first(sp.maxMileage)),
    fuel: oneOf(FUEL_LABELS, first(sp.fuel)),
    transmission: oneOf(TRANSMISSION_LABELS, first(sp.transmission)),
    body: oneOf(BODY_LABELS, first(sp.body)),
    doors: toInt(first(sp.doors), 1, 9),
    features: all(sp.feature).slice(0, 20),
    status: oneOf(VEHICLE_STATUS_LABELS, first(sp.status)),
    sort: sort && sort in SORTS ? (sort as SortKey) : "newest",
    page: toInt(first(sp.page), 1, 10_000) ?? 1,
  };
}

/**
 * Case-insensitive "contains". SQLite's LIKE is already case-insensitive;
 * Postgres needs `mode: "insensitive"`.
 */
export function textContains(value: string): Prisma.StringFilter {
  const postgres = (process.env.DATABASE_URL ?? "").startsWith("postgres");
  return (postgres ? { contains: value, mode: "insensitive" } : { contains: value }) as Prisma.StringFilter;
}

export function buildVehicleWhere(f: VehicleFilters, opts: { publicOnly: boolean }): Prisma.VehicleWhereInput {
  const and: Prisma.VehicleWhereInput[] = [];

  if (opts.publicOnly) and.push({ status: { in: ["AVAILABLE", "PENDING"] } });
  else if (f.status) and.push({ status: f.status });

  if (f.q) {
    // Every word must match somewhere: "bmw 3 series" → make/model/variant/colour.
    for (const word of f.q.split(/\s+/).filter(Boolean).slice(0, 6)) {
      const fields: Prisma.VehicleWhereInput[] = [
        { make: textContains(word) },
        { model: textContains(word) },
        { variant: textContains(word) },
        { colour: textContains(word) },
      ];
      if (!opts.publicOnly) fields.push({ registration: textContains(word.toUpperCase()) });
      and.push({ OR: fields });
    }
  }
  if (f.make) and.push({ make: f.make });
  if (f.model) and.push({ model: f.model });
  if (f.minPrice !== undefined || f.maxPrice !== undefined)
    and.push({ price: { gte: f.minPrice, lte: f.maxPrice } });
  if (f.minYear !== undefined || f.maxYear !== undefined) and.push({ year: { gte: f.minYear, lte: f.maxYear } });
  if (f.maxMileage !== undefined) and.push({ mileage: { lte: f.maxMileage } });
  if (f.fuel) and.push({ fuelType: f.fuel });
  if (f.transmission) and.push({ transmission: f.transmission });
  if (f.body) and.push({ bodyType: f.body });
  if (f.doors) and.push({ doors: f.doors });
  for (const name of f.features) and.push({ features: { some: { name } } });

  return and.length ? { AND: and } : {};
}

/** Build a query string from filters, e.g. for pagination links. */
export function filtersToQuery(f: VehicleFilters, overrides: Partial<VehicleFilters> = {}): string {
  const merged = { ...f, ...overrides };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (key === "features") continue;
    if (value === undefined || value === "" || (key === "page" && value === 1) || (key === "sort" && value === "newest"))
      continue;
    params.set(key, String(value));
  }
  for (const feat of merged.features ?? []) params.append("feature", feat);
  const s = params.toString();
  return s ? `?${s}` : "";
}

export function countActiveFilters(f: VehicleFilters): number {
  const keys: (keyof VehicleFilters)[] = [
    "q",
    "make",
    "model",
    "minPrice",
    "maxPrice",
    "minYear",
    "maxYear",
    "maxMileage",
    "fuel",
    "transmission",
    "body",
    "doors",
  ];
  return keys.filter((k) => f[k] !== undefined).length + f.features.length;
}
