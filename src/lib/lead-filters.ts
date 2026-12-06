import type { LeadStatus, LeadType, Prisma } from "@prisma/client";
import { LEAD_STATUS_LABELS, LEAD_TYPE_LABELS } from "./labels";
import { first, textContains, toInt, type SearchParams } from "./vehicle-filters";

export interface LeadFilters {
  q?: string;
  status?: LeadStatus;
  type?: LeadType;
  /** staff id, "me" or "none" */
  assigned?: string;
  upcoming: boolean;
  page: number;
}

export function parseLeadFilters(sp: SearchParams): LeadFilters {
  const status = first(sp.status);
  const type = first(sp.type);
  return {
    q: first(sp.q)?.slice(0, 100),
    status: status && status in LEAD_STATUS_LABELS ? (status as LeadStatus) : undefined,
    type: type && type in LEAD_TYPE_LABELS ? (type as LeadType) : undefined,
    assigned: first(sp.assigned),
    upcoming: first(sp.upcoming) === "1",
    page: toInt(first(sp.page), 1, 10_000) ?? 1,
  };
}

export function buildLeadWhere(f: LeadFilters, ctx: { staffId: string; today: string }): Prisma.LeadWhereInput {
  const and: Prisma.LeadWhereInput[] = [];
  if (f.status) and.push({ status: f.status });
  if (f.type) and.push({ type: f.type });
  if (f.assigned === "me") and.push({ assignedToId: ctx.staffId });
  else if (f.assigned === "none") and.push({ assignedToId: null });
  else if (f.assigned) and.push({ assignedToId: f.assigned });
  if (f.upcoming) and.push({ appointmentDate: { gte: ctx.today }, status: { not: "CLOSED" } });
  if (f.q) {
    const q = f.q;
    and.push({
      OR: [
        { name: textContains(q) },
        { email: textContains(q) },
        { phone: textContains(q) },
        { message: textContains(q) },
        { vehicle: { OR: [{ make: textContains(q) }, { model: textContains(q) }, { registration: textContains(q.toUpperCase()) }] } },
      ],
    });
  }
  return and.length ? { AND: and } : {};
}

export function leadOrderBy(f: LeadFilters): Prisma.LeadOrderByWithRelationInput[] {
  return f.upcoming ? [{ appointmentDate: "asc" }, { appointmentTime: "asc" }] : [{ createdAt: "desc" }];
}

export function leadQuery(f: LeadFilters, overrides: Partial<LeadFilters> = {}): string {
  const m = { ...f, ...overrides };
  const p = new URLSearchParams();
  if (m.q) p.set("q", m.q);
  if (m.status) p.set("status", m.status);
  if (m.type) p.set("type", m.type);
  if (m.assigned) p.set("assigned", m.assigned);
  if (m.upcoming) p.set("upcoming", "1");
  if (m.page > 1) p.set("page", String(m.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}
