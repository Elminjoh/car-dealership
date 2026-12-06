import type { Prisma } from "@prisma/client";
import { isDateString } from "./hours";
import { first, textContains, type SearchParams } from "./vehicle-filters";

export interface SaleFilters {
  q?: string;
  from?: string; // YYYY-MM-DD
  to?: string;
  staffId?: string;
}

export function parseSaleFilters(sp: SearchParams): SaleFilters {
  const from = first(sp.from);
  const to = first(sp.to);
  return {
    q: first(sp.q)?.slice(0, 100),
    from: isDateString(from) ? from : undefined,
    to: isDateString(to) ? to : undefined,
    staffId: first(sp.staffId),
  };
}

export function buildSaleWhere(f: SaleFilters): Prisma.SaleWhereInput {
  const and: Prisma.SaleWhereInput[] = [];
  if (f.from) and.push({ soldAt: { gte: new Date(`${f.from}T00:00:00Z`) } });
  if (f.to) and.push({ soldAt: { lte: new Date(`${f.to}T00:00:00Z`) } });
  if (f.staffId) and.push({ staffId: f.staffId });
  if (f.q) {
    const ref = Number(f.q.replace(/^S-?0*/i, ""));
    and.push({
      OR: [
        ...(Number.isInteger(ref) && ref > 0 ? [{ id: ref }] : []),
        { buyerName: textContains(f.q) },
        { buyerEmail: textContains(f.q) },
        { vehicleLabel: textContains(f.q) },
        { registration: textContains(f.q.toUpperCase()) },
      ],
    });
  }
  return and.length ? { AND: and } : {};
}

export function saleQuery(f: SaleFilters): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}
