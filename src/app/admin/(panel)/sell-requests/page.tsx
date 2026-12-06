import Link from "next/link";
import type { SellRequestStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { formatDateTime, formatMileage, formatPrice } from "@/lib/format";
import { optionsOf, SELL_STATUS_LABELS } from "@/lib/labels";
import { first, type SearchParams } from "@/lib/vehicle-filters";
import { EmptyState, PageHeader, Photo, StatusBadge, cx } from "@/components/ui";

export const metadata = { title: "Cars offered to us" };

export default async function SellRequestsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireStaff("sellRequests.manage");
  const raw = first((await searchParams).status);
  const status = raw && raw in SELL_STATUS_LABELS ? (raw as SellRequestStatus) : undefined;

  const [requests, counts] = await Promise.all([
    db.sellRequest.findMany({
      where: status ? { status } : {},
      include: {
        customer: { select: { name: true, phone: true } },
        images: { take: 1, orderBy: { position: "asc" } },
        _count: { select: { images: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    db.sellRequest.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countFor = (s?: string) =>
    s ? (counts.find((c) => c.status === s)?._count._all ?? 0) : counts.reduce((n, c) => n + c._count._all, 0);

  return (
    <>
      <PageHeader
        title="Cars offered to us"
        description="Sell-my-car submissions from customers. Only admins can see this page."
      />
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
        {[undefined, ...optionsOf(SELL_STATUS_LABELS).map((o) => o.value)].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/sell-requests?status=${s}` : "/admin/sell-requests"}
            className={cx(
              "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
              status === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {s ? SELL_STATUS_LABELS[s] : "All"} <span className="text-slate-400">{countFor(s)}</span>
          </Link>
        ))}
      </div>

      {requests.length === 0 ? (
        <EmptyState title="Nothing here yet">When customers submit their car on the Sell your car page, it appears here.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {requests.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/sell-requests/${r.id}`} className="card block overflow-hidden transition hover:shadow-md">
                <div className="relative">
                  <Photo imageKey={r.images[0]?.key} alt="" className="aspect-[16/9] w-full" />
                  <span className="absolute top-2 right-2">
                    <StatusBadge status={r.status} label={SELL_STATUS_LABELS[r.status]} />
                  </span>
                  <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
                    {r._count.images} photo{r._count.images === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="p-4">
                  <p className="font-semibold">
                    {r.year} {r.make} {r.model}
                  </p>
                  <p className="text-sm text-slate-500">
                    {r.registration} · {formatMileage(r.mileage)}
                  </p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">Asking</p>
                      <p className="text-lg font-bold">{formatPrice(r.askingPrice)}</p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <p className="font-medium text-slate-700">{r.customer.name}</p>
                      <p>{formatDateTime(r.createdAt)}</p>
                    </div>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
