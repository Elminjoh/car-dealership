import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { db } from "@/lib/db";
import { BODY_LABELS, FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/labels";
import {
  buildVehicleWhere,
  countActiveFilters,
  filtersToQuery,
  parseVehicleFilters,
  SORTS,
  type SearchParams,
} from "@/lib/vehicle-filters";
import { cardSelect, VehicleCard } from "@/components/site/vehicle-card";
import { SearchFilters } from "@/components/site/search-filters";
import { SortSelect } from "@/components/site/sort-select";
import { EmptyState, Pagination } from "@/components/ui";

export const metadata: Metadata = { title: "Cars for sale" };

const PAGE_SIZE = 12;

export default async function CarsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseVehicleFilters(await searchParams);
  const where = buildVehicleWhere(filters, { publicOnly: true });

  const [total, vehicles, makeModels] = await Promise.all([
    db.vehicle.count({ where }),
    db.vehicle.findMany({
      where,
      select: cardSelect,
      orderBy: SORTS[filters.sort].orderBy,
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.vehicle.findMany({
      where: { status: { in: ["AVAILABLE", "PENDING"] } },
      select: { make: true, model: true },
      distinct: ["make", "model"],
      orderBy: [{ make: "asc" }, { model: "asc" }],
    }),
  ]);

  const makes: Record<string, string[]> = {};
  for (const { make, model } of makeModels) (makes[make] ??= []).push(model);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const active = countActiveFilters(filters);

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Cars for sale</h1>
        <p className="text-slate-600">
          {total} {total === 1 ? "car" : "cars"} {active > 0 ? "match your search" : "in stock"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[18rem_1fr]">
        {/* Filters: sidebar on desktop, collapsible on mobile */}
        <aside>
          <details className="card group lg:hidden" open={false}>
            <summary className="flex cursor-pointer list-none items-center justify-between p-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filter & search
                {active > 0 && <span className="rounded-full bg-brand-600 px-2 text-xs text-white">{active}</span>}
              </span>
              <span className="text-sm text-brand-700 group-open:hidden">Show</span>
              <span className="hidden text-sm text-brand-700 group-open:inline">Hide</span>
            </summary>
            <div className="border-t border-slate-100 p-4">
              <SearchFilters makes={makes} filters={filters} />
            </div>
          </details>
          <div className="card hidden p-5 lg:sticky lg:top-24 lg:block">
            <SearchFilters makes={makes} filters={filters} />
          </div>
        </aside>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <ActiveChips filters={filters} />
            <SortSelect value={filters.sort} />
          </div>

          {vehicles.length === 0 ? (
            <EmptyState
              title="No cars match your search"
              action={
                <Link href="/cars" className="btn btn-primary">
                  Clear filters
                </Link>
              }
            >
              Try widening your budget or removing a filter. New stock arrives every week.
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {vehicles.map((v) => (
                <VehicleCard key={v.id} v={v} />
              ))}
            </div>
          )}

          <Pagination
            page={filters.page}
            pageCount={pageCount}
            hrefFor={(page) => `/cars${filtersToQuery(filters, { page })}`}
          />
        </section>
      </div>
    </div>
  );
}

function ActiveChips({ filters }: { filters: ReturnType<typeof parseVehicleFilters> }) {
  const chips: { label: string; href: string }[] = [];
  const without = (o: Partial<typeof filters>) => `/cars${filtersToQuery(filters, { ...o, page: 1 })}`;
  if (filters.q) chips.push({ label: `"${filters.q}"`, href: without({ q: undefined }) });
  if (filters.make) chips.push({ label: filters.make, href: without({ make: undefined, model: undefined }) });
  if (filters.model) chips.push({ label: filters.model, href: without({ model: undefined }) });
  if (filters.maxPrice) chips.push({ label: `Under £${filters.maxPrice.toLocaleString("en-GB")}`, href: without({ maxPrice: undefined }) });
  if (filters.minPrice) chips.push({ label: `Over £${filters.minPrice.toLocaleString("en-GB")}`, href: without({ minPrice: undefined }) });
  if (filters.minYear) chips.push({ label: `${filters.minYear} or newer`, href: without({ minYear: undefined }) });
  if (filters.maxYear) chips.push({ label: `${filters.maxYear} or older`, href: without({ maxYear: undefined }) });
  if (filters.maxMileage)
    chips.push({ label: `Under ${filters.maxMileage.toLocaleString("en-GB")} miles`, href: without({ maxMileage: undefined }) });
  if (filters.fuel) chips.push({ label: FUEL_LABELS[filters.fuel], href: without({ fuel: undefined }) });
  if (filters.transmission) chips.push({ label: TRANSMISSION_LABELS[filters.transmission], href: without({ transmission: undefined }) });
  if (filters.body) chips.push({ label: BODY_LABELS[filters.body], href: without({ body: undefined }) });
  if (filters.doors) chips.push({ label: `${filters.doors} doors`, href: without({ doors: undefined }) });
  for (const f of filters.features)
    chips.push({ label: f, href: without({ features: filters.features.filter((x) => x !== f) }) });
  if (!chips.length) return <span />;
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((c) => (
        <Link
          key={c.label}
          href={c.href}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-slate-300"
        >
          {c.label} <X className="h-3 w-3" aria-label="Remove" />
        </Link>
      ))}
    </div>
  );
}
