import Link from "next/link";
import { ArrowRight, CalendarDays, Car, HandCoins, Inbox, Plus, PoundSterling, ShieldAlert } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { can } from "@/lib/permissions";
import { addDays } from "@/lib/hours";
import { dealerNow, formatAppointment, formatDateTime, formatPrice, vehicleTitle } from "@/lib/format";
import { LEAD_STATUS_LABELS, LEAD_TYPE_LABELS, SELL_STATUS_LABELS, VEHICLE_STATUS_LABELS } from "@/lib/labels";
import { PageHeader, Photo, StatusBadge } from "@/components/ui";
import { SalesChart, type MonthPoint } from "@/components/admin/sales-chart";

export const metadata = { title: "Dashboard" };

function lastTwelveMonths(now: Date): MonthPoint[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
    return {
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
      revenue: 0,
      units: 0,
    };
  });
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  const { denied } = await searchParams;
  const has = (p: Parameters<typeof can>[1]) => can(staff.role, p);
  const now = new Date();
  const today = dealerNow().date;
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const months = lastTwelveMonths(now);

  const [stock, pending, newLeads, appointments, recentLeads, monthSales, yearSales, newSell, recentSell, recentStock] =
    await Promise.all([
      db.vehicle.aggregate({ where: { status: "AVAILABLE" }, _count: true, _sum: { price: true } }),
      db.vehicle.count({ where: { status: "PENDING" } }),
      has("leads.manage") ? db.lead.count({ where: { status: "NEW" } }) : 0,
      has("leads.manage")
        ? db.lead.findMany({
            where: {
              appointmentDate: { gte: today, lte: addDays(today, 7) },
              status: { not: "CLOSED" },
            },
            include: { vehicle: { select: { year: true, make: true, model: true } }, assignedTo: { select: { name: true } } },
            orderBy: [{ appointmentDate: "asc" }, { appointmentTime: "asc" }],
            take: 8,
          })
        : [],
      has("leads.manage")
        ? db.lead.findMany({
            include: { vehicle: { select: { year: true, make: true, model: true } } },
            orderBy: { createdAt: "desc" },
            take: 6,
          })
        : [],
      has("sales.manage")
        ? db.sale.aggregate({ where: { soldAt: { gte: monthStart } }, _count: true, _sum: { price: true } })
        : null,
      has("sales.manage")
        ? db.sale.findMany({ where: { soldAt: { gte: new Date(`${months[0]!.key}-01T00:00:00Z`) } }, select: { soldAt: true, price: true } })
        : [],
      has("sellRequests.manage") ? db.sellRequest.count({ where: { status: "NEW" } }) : 0,
      has("sellRequests.manage")
        ? db.sellRequest.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { images: { take: 1, orderBy: { position: "asc" } } } })
        : [],
      db.vehicle.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, year: true, make: true, model: true, price: true, status: true, images: { take: 1, orderBy: { position: "asc" } } },
      }),
    ]);

  for (const s of yearSales) {
    const m = months.find((x) => x.key === s.soldAt.toISOString().slice(0, 7));
    if (m) {
      m.revenue += s.price;
      m.units += 1;
    }
  }
  const todaysAppointments = appointments.filter((a) => a.appointmentDate === today).length;

  const stats = [
    { show: true, label: "Available stock", value: String(stock._count), sub: `${formatPrice(stock._sum.price ?? 0)} total value`, icon: Car, href: "/admin/inventory?status=AVAILABLE" },
    { show: true, label: "Reserved", value: String(pending), sub: "Pending sale", icon: Car, href: "/admin/inventory?status=PENDING" },
    { show: has("leads.manage"), label: "New leads", value: String(newLeads), sub: "Waiting for contact", icon: Inbox, href: "/admin/leads?status=NEW" },
    { show: has("leads.manage"), label: "Appointments today", value: String(todaysAppointments), sub: `${appointments.length} in the next 7 days`, icon: CalendarDays, href: "/admin/leads?upcoming=1" },
    { show: has("sales.manage"), label: "Sold this month", value: String(monthSales?._count ?? 0), sub: formatPrice(monthSales?._sum.price ?? 0), icon: PoundSterling, href: "/admin/sales" },
    { show: has("sellRequests.manage"), label: "Cars offered to us", value: String(newSell), sub: "New, not yet reviewed", icon: HandCoins, href: "/admin/sell-requests?status=NEW" },
  ].filter((s) => s.show);

  return (
    <>
      <PageHeader
        title={`Hello, ${staff.name.split(" ")[0]}`}
        description={now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" })}
        actions={
          <>
            {has("inventory.manage") && (
              <Link href="/admin/inventory/new" className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add vehicle
              </Link>
            )}
            {has("sales.manage") && (
              <Link href="/admin/sales/new" className="btn btn-secondary">
                Record sale
              </Link>
            )}
          </>
        }
      />

      {denied && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <ShieldAlert className="h-4 w-4" aria-hidden /> Your role doesn&apos;t have access to that page. Ask an admin if you need it.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map(({ label, value, sub, icon: Icon, href }) => (
          <Link key={label} href={href} className="card p-4 transition hover:border-brand-300 hover:shadow-md">
            <div className="flex items-center justify-between text-slate-500">
              <p className="text-xs font-medium">{label}</p>
              <Icon className="h-4 w-4" aria-hidden />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
            <p className="truncate text-xs text-slate-500">{sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {has("sales.manage") && (
          <section className="card p-5 xl:col-span-2">
            <div className="mb-3 flex items-baseline justify-between">
              <div>
                <h2 className="font-semibold">Sales revenue</h2>
                <p className="text-xs text-slate-500">Last 12 months, by month of sale</p>
              </div>
              <Link href="/admin/sales" className="text-sm font-medium text-brand-700 hover:underline">
                All sales
              </Link>
            </div>
            <SalesChart data={months} />
          </section>
        )}

        {has("leads.manage") && (
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Upcoming appointments</h2>
              <Link href="/admin/leads?upcoming=1" className="text-sm font-medium text-brand-700 hover:underline">
                View all
              </Link>
            </div>
            {appointments.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Nothing booked in the next 7 days.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {appointments.map((a) => (
                  <li key={a.id}>
                    <Link href={`/admin/leads/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {a.name} · {LEAD_TYPE_LABELS[a.type]}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {a.vehicle ? vehicleTitle(a.vehicle) : "—"}
                          {a.assignedTo ? ` · ${a.assignedTo.name}` : " · Unassigned"}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold ${a.appointmentDate === today ? "text-brand-700" : "text-slate-600"}`}
                      >
                        {a.appointmentDate === today ? `Today ${a.appointmentTime}` : formatAppointment(a.appointmentDate, a.appointmentTime).replace(/ \d{4} at/, ",")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {has("leads.manage") && (
          <section className="card p-5 xl:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Recent leads</h2>
              <Link href="/admin/leads" className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
                All leads <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            {recentLeads.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No leads yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentLeads.map((l) => (
                  <li key={l.id}>
                    <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {l.name} <span className="font-normal text-slate-500">· {LEAD_TYPE_LABELS[l.type]}</span>
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {l.vehicle ? vehicleTitle(l.vehicle) : l.message.slice(0, 60)} · {formatDateTime(l.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={l.status} label={LEAD_STATUS_LABELS[l.status]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {has("sellRequests.manage") && recentSell.length > 0 && (
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Cars offered to us</h2>
              <Link href="/admin/sell-requests" className="text-sm font-medium text-brand-700 hover:underline">
                View all
              </Link>
            </div>
            <ul className="space-y-3">
              {recentSell.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/sell-requests/${r.id}`} className="flex items-center gap-3 hover:opacity-80">
                    <Photo imageKey={r.images[0]?.key} alt="" className="h-12 w-16 shrink-0 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {r.year} {r.make} {r.model}
                      </p>
                      <p className="text-xs text-slate-500">Asking {formatPrice(r.askingPrice)}</p>
                    </div>
                    <StatusBadge status={r.status} label={SELL_STATUS_LABELS[r.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!has("leads.manage") && (
          <section className="card p-5 xl:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Recently added stock</h2>
              <Link href="/admin/inventory" className="text-sm font-medium text-brand-700 hover:underline">
                Inventory
              </Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {recentStock.map((v) => (
                <li key={v.id}>
                  <Link href={`/admin/inventory/${v.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <Photo imageKey={v.images[0]?.key} alt="" className="h-12 w-16 shrink-0 rounded-md" />
                    <p className="flex-1 truncate text-sm font-medium">{vehicleTitle(v)}</p>
                    <span className="text-sm">{formatPrice(v.price)}</span>
                    <StatusBadge status={v.status} label={VEHICLE_STATUS_LABELS[v.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
