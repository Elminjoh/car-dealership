import Link from "next/link";
import { CalendarDays, Download, Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { dealerNow, formatAppointment, formatDateTime, vehicleTitle } from "@/lib/format";
import { LEAD_STATUS_LABELS, LEAD_TYPE_LABELS, optionsOf } from "@/lib/labels";
import { buildLeadWhere, leadOrderBy, leadQuery, parseLeadFilters } from "@/lib/lead-filters";
import type { SearchParams } from "@/lib/vehicle-filters";
import { EmptyState, PageHeader, Pagination, StatusBadge, cx } from "@/components/ui";

export const metadata = { title: "Leads" };

const PAGE_SIZE = 30;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff("leads.manage");
  const filters = parseLeadFilters(await searchParams);
  const today = dealerNow().date;
  const where = buildLeadWhere(filters, { staffId: staff.id, today });

  const [total, leads, statusCounts, staffList] = await Promise.all([
    db.lead.count({ where }),
    db.lead.findMany({
      where,
      include: {
        vehicle: { select: { year: true, make: true, model: true } },
        assignedTo: { select: { name: true } },
      },
      orderBy: leadOrderBy(filters),
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.lead.groupBy({ by: ["status"], _count: { _all: true } }),
    db.staff.findMany({ where: { active: true, role: { in: ["ADMIN", "SALES"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const countFor = (s?: string) =>
    s ? (statusCounts.find((c) => c.status === s)?._count._all ?? 0) : statusCounts.reduce((n, c) => n + c._count._all, 0);

  return (
    <>
      <PageHeader
        title="Leads & enquiries"
        description="Viewings, test drives, questions about cars and contact-form messages."
        actions={
          <a href={`/admin/leads/export${leadQuery(filters, { page: 1 })}`} className="btn btn-secondary">
            <Download className="h-4 w-4" aria-hidden /> Export CSV
          </a>
        }
      />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
        {[undefined, ...optionsOf(LEAD_STATUS_LABELS).map((o) => o.value)].map((s) => (
          <Link
            key={s ?? "all"}
            href={`/admin/leads${leadQuery(filters, { status: s, page: 1 })}`}
            className={cx(
              "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
              filters.status === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {s ? LEAD_STATUS_LABELS[s] : "All"} <span className="text-slate-400">{countFor(s)}</span>
          </Link>
        ))}
        <Link
          href={`/admin/leads${leadQuery(filters, { upcoming: !filters.upcoming, page: 1 })}`}
          className={cx(
            "ml-auto flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
            filters.upcoming ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900",
          )}
        >
          <CalendarDays className="h-4 w-4" aria-hidden /> Upcoming appointments
        </Link>
      </div>

      <form method="get" className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_11rem_11rem_auto]">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {filters.upcoming && <input type="hidden" name="upcoming" value="1" />}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input name="q" defaultValue={filters.q} placeholder="Name, email, phone, car…" className="input pl-9" aria-label="Search leads" />
        </div>
        <select name="type" defaultValue={filters.type ?? ""} className="input" aria-label="Type">
          <option value="">All types</option>
          {optionsOf(LEAD_TYPE_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="assigned" defaultValue={filters.assigned ?? ""} className="input" aria-label="Assigned to">
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="none">Unassigned</option>
          {staffList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="btn btn-secondary">Filter</button>
      </form>

      {leads.length === 0 ? (
        <EmptyState title="No leads here">New enquiries from the website appear here automatically.</EmptyState>
      ) : (
        <div className="card overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {leads.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="flex flex-col gap-2 p-4 hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-900">{l.name}</span>
                      <span className="text-xs font-medium text-slate-500">{LEAD_TYPE_LABELS[l.type]}</span>
                      {l.status === "NEW" && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="New" />}
                    </div>
                    <p className="truncate text-sm text-slate-600">
                      {l.vehicle ? vehicleTitle(l.vehicle) : l.message || "—"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 sm:justify-end">
                    {l.appointmentDate && (
                      <span className={cx("flex items-center gap-1 font-semibold", l.appointmentDate === today ? "text-brand-700" : "text-slate-700")}>
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                        {formatAppointment(l.appointmentDate, l.appointmentTime)}
                      </span>
                    )}
                    <span>{l.assignedTo?.name ?? "Unassigned"}</span>
                    <span className="hidden md:inline">{formatDateTime(l.createdAt)}</span>
                    <StatusBadge status={l.status} label={LEAD_STATUS_LABELS[l.status]} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pagination
        page={filters.page}
        pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
        hrefFor={(page) => `/admin/leads${leadQuery(filters, { page })}`}
      />
    </>
  );
}
