import Link from "next/link";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { can } from "@/lib/permissions";
import { formatCalendarDate, formatPrice, saleRef } from "@/lib/format";
import { buildSaleWhere, parseSaleFilters, saleQuery } from "@/lib/sale-filters";
import type { SearchParams } from "@/lib/vehicle-filters";
import { deleteSale } from "@/actions/admin/sales";
import { ConfirmSubmit } from "@/components/form";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Sales" };

export default async function SalesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff("sales.manage");
  const sp = await searchParams;
  const filters = parseSaleFilters(sp);
  const where = buildSaleWhere(filters);
  const canDelete = can(staff.role, "sales.delete");

  const [sales, totals, staffList] = await Promise.all([
    db.sale.findMany({
      where,
      include: { staff: { select: { name: true } }, vehicle: { select: { id: true } } },
      orderBy: [{ soldAt: "desc" }, { id: "desc" }],
      take: 500,
    }),
    db.sale.aggregate({ where, _count: true, _sum: { price: true }, _avg: { price: true } }),
    db.staff.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const created = typeof sp.created === "string" ? Number(sp.created) : null;

  return (
    <>
      <PageHeader
        title="Sales"
        description="Every completed sale. Recording a sale marks the car as Sold."
        actions={
          <>
            <a href={`/admin/sales/export${saleQuery(filters)}`} className="btn btn-secondary">
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </a>
            <Link href="/admin/sales/new" className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden /> Record sale
            </Link>
          </>
        }
      />

      {created ? (
        <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Sale {saleRef(created)} recorded and the vehicle is now marked as Sold.
        </p>
      ) : null}

      <form method="get" className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_10rem_10rem_11rem_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input name="q" defaultValue={filters.q} placeholder="Sale ID, buyer, car, reg…" className="input pl-9" aria-label="Search sales" />
        </div>
        <input type="date" name="from" defaultValue={filters.from} className="input" aria-label="From date" />
        <input type="date" name="to" defaultValue={filters.to} className="input" aria-label="To date" />
        <select name="staffId" defaultValue={filters.staffId ?? ""} className="input" aria-label="Salesperson">
          <option value="">All salespeople</option>
          {staffList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="btn btn-secondary">Filter</button>
      </form>

      <div className="mb-4 grid grid-cols-3 gap-3">
        {[
          ["Sales", String(totals._count)],
          ["Revenue", formatPrice(totals._sum.price ?? 0)],
          ["Average price", formatPrice(Math.round(totals._avg.price ?? 0))],
        ].map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>

      {sales.length === 0 ? (
        <EmptyState title="No sales found">Recorded sales will appear here.</EmptyState>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Sale ID</th>
                  <th>Date</th>
                  <th>Vehicle</th>
                  <th className="hidden md:table-cell">Buyer</th>
                  <th className="text-right">Price</th>
                  <th className="hidden lg:table-cell">Salesperson</th>
                  {canDelete && <th className="w-0" />}
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="font-mono text-xs whitespace-nowrap">{saleRef(s.id)}</td>
                    <td className="whitespace-nowrap">{formatCalendarDate(s.soldAt)}</td>
                    <td>
                      {s.vehicle ? (
                        <Link href={`/admin/inventory/${s.vehicle.id}`} className="font-medium hover:text-brand-700">
                          {s.vehicleLabel}
                        </Link>
                      ) : (
                        <span className="font-medium">{s.vehicleLabel}</span>
                      )}
                      {s.registration && <span className="block font-mono text-xs text-slate-500">{s.registration}</span>}
                    </td>
                    <td className="hidden md:table-cell">
                      {s.buyerName}
                      {s.buyerPhone && <span className="block text-xs text-slate-500">{s.buyerPhone}</span>}
                    </td>
                    <td className="text-right font-medium whitespace-nowrap">{formatPrice(s.price)}</td>
                    <td className="hidden lg:table-cell">{s.staff?.name ?? "—"}</td>
                    {canDelete && (
                      <td>
                        <form action={deleteSale}>
                          <input type="hidden" name="id" value={s.id} />
                          <ConfirmSubmit
                            message={`Delete sale ${saleRef(s.id)}? The vehicle's status won't change.`}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" aria-label="Delete sale" />
                          </ConfirmSubmit>
                        </form>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
