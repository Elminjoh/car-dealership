import Link from "next/link";
import { Download, Plus, Search } from "lucide-react";
import type { VehicleStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { can } from "@/lib/permissions";
import { formatDate, formatMileage, formatPrice, vehicleTitle } from "@/lib/format";
import { optionsOf, VEHICLE_STATUS_LABELS } from "@/lib/labels";
import { buildVehicleWhere, filtersToQuery, parseVehicleFilters, SORTS, type SearchParams } from "@/lib/vehicle-filters";
import { setVehicleStatus } from "@/actions/admin/inventory";
import { EmptyState, PageHeader, Pagination, Photo, StatusBadge, cx } from "@/components/ui";

export const metadata = { title: "Inventory" };

const PAGE_SIZE = 25;

export default async function InventoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff("inventory.view");
  const sp = await searchParams;
  const filters = parseVehicleFilters(sp);
  const where = buildVehicleWhere(filters, { publicOnly: false });
  const canToggle = can(staff.role, "inventory.pricing");

  const [total, vehicles, counts, makes] = await Promise.all([
    db.vehicle.count({ where }),
    db.vehicle.findMany({
      where,
      include: { images: { take: 1, orderBy: { position: "asc" } }, _count: { select: { leads: true } } },
      orderBy: SORTS[filters.sort].orderBy,
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.vehicle.groupBy({ by: ["status"], _count: { _all: true } }),
    db.vehicle.findMany({ select: { make: true }, distinct: ["make"], orderBy: { make: "asc" } }),
  ]);
  const countFor = (s?: VehicleStatus) =>
    s ? (counts.find((c) => c.status === s)?._count._all ?? 0) : counts.reduce((n, c) => n + c._count._all, 0);
  const query = filtersToQuery(filters);

  return (
    <>
      <PageHeader
        title="Inventory"
        description={`${countFor()} vehicles · ${countFor("AVAILABLE")} available`}
        actions={
          <>
            <a href={`/admin/inventory/export${query}`} className="btn btn-secondary">
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </a>
            {can(staff.role, "inventory.manage") && (
              <Link href="/admin/inventory/new" className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add vehicle
              </Link>
            )}
          </>
        }
      />

      {sp.deleted && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Vehicle deleted.</p>}

      {/* Status tabs */}
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
        {[undefined, ...optionsOf(VEHICLE_STATUS_LABELS).map((o) => o.value)].map((s) => (
          <Link
            key={s ?? "all"}
            href={`/admin/inventory${filtersToQuery(filters, { status: s, page: 1 })}`}
            className={cx(
              "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
              filters.status === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {s ? VEHICLE_STATUS_LABELS[s] : "All"} <span className="text-slate-400">{countFor(s)}</span>
          </Link>
        ))}
      </div>

      <form className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_12rem_12rem_auto]" method="get">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input name="q" defaultValue={filters.q} placeholder="Search make, model, reg…" className="input pl-9" aria-label="Search" />
        </div>
        <select name="make" defaultValue={filters.make ?? ""} className="input" aria-label="Make">
          <option value="">All makes</option>
          {makes.map((m) => (
            <option key={m.make}>{m.make}</option>
          ))}
        </select>
        <select name="sort" defaultValue={filters.sort} className="input" aria-label="Sort">
          {Object.entries(SORTS).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn btn-secondary col-span-2 sm:col-span-1">Filter</button>
      </form>

      {vehicles.length === 0 ? (
        <EmptyState title="No vehicles found">Try a different search or status.</EmptyState>
      ) : (
        <>
        {/* Phones: one card per car with the status toggle in reach */}
        <ul className="space-y-3 md:hidden">
          {vehicles.map((v) => (
            <li key={v.id} className="card p-3">
              <Link href={`/admin/inventory/${v.id}`} className="flex items-center gap-3">
                <Photo imageKey={v.images[0]?.key} alt="" className="h-14 w-20 shrink-0 rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-900">
                    {vehicleTitle(v)}
                    {v.featured && <span className="ml-1.5 text-xs text-amber-600">★</span>}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {v.registration ? `${v.registration} · ` : ""}
                    {formatMileage(v.mileage)}
                  </span>
                  <span className="block font-semibold">{formatPrice(v.price)}</span>
                </span>
              </Link>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  {v._count.leads > 0 ? `${v._count.leads} lead${v._count.leads === 1 ? "" : "s"}` : "No leads"}
                </span>
                <StatusToggle id={v.id} status={v.status} canToggle={canToggle} />
              </div>
            </li>
          ))}
        </ul>
        <div className="card hidden overflow-hidden md:block">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th className="hidden md:table-cell">Reg</th>
                  <th className="text-right">Price</th>
                  <th className="hidden lg:table-cell">Mileage</th>
                  <th className="hidden xl:table-cell">Added</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <Link href={`/admin/inventory/${v.id}`} className="flex items-center gap-3">
                        <Photo imageKey={v.images[0]?.key} alt="" className="h-11 w-16 shrink-0 rounded-md" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-slate-900 hover:text-brand-700">
                            {vehicleTitle(v)}
                            {v.featured && <span className="ml-1.5 text-xs text-amber-600">★</span>}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {v.variant ?? ""}
                            {v._count.leads > 0 && ` · ${v._count.leads} lead${v._count.leads === 1 ? "" : "s"}`}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden font-mono text-xs md:table-cell">{v.registration ?? "—"}</td>
                    <td className="text-right font-medium whitespace-nowrap">{formatPrice(v.price)}</td>
                    <td className="hidden whitespace-nowrap lg:table-cell">{formatMileage(v.mileage)}</td>
                    <td className="hidden whitespace-nowrap text-slate-500 xl:table-cell">{formatDate(v.createdAt)}</td>
                    <td>
                      <StatusToggle id={v.id} status={v.status} canToggle={canToggle} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      <Pagination
        page={filters.page}
        pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
        hrefFor={(page) => `/admin/inventory${filtersToQuery(filters, { page })}`}
      />
    </>
  );
}

function StatusToggle({ id, status, canToggle }: { id: string; status: VehicleStatus; canToggle: boolean }) {
  if (!canToggle) return <StatusBadge status={status} label={VEHICLE_STATUS_LABELS[status]} />;
  return (
    <form action={setVehicleStatus} className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
      <input type="hidden" name="id" value={id} />
      {(["AVAILABLE", "PENDING", "SOLD"] as const).map((s) => (
        <button
          key={s}
          name="status"
          value={s}
          aria-pressed={status === s}
          className={cx(
            "rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition",
            status === s
              ? s === "AVAILABLE"
                ? "bg-emerald-600 text-white"
                : s === "PENDING"
                  ? "bg-amber-500 text-white"
                  : "bg-slate-700 text-white"
              : "text-slate-500 hover:bg-slate-100",
          )}
        >
          {VEHICLE_STATUS_LABELS[s]}
        </button>
      ))}
    </form>
  );
}
