"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { BODY_LABELS, COMMON_FEATURES, FUEL_LABELS, optionsOf, TRANSMISSION_LABELS } from "@/lib/labels";
import type { VehicleFilters } from "@/lib/vehicle-filters";

const PRICE_STEPS = [2000, 4000, 6000, 8000, 10000, 12500, 15000, 17500, 20000, 25000, 30000, 40000, 50000, 75000];
const MILEAGE_STEPS = [10000, 20000, 30000, 40000, 50000, 60000, 80000, 100000];
const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 25 }, (_, i) => thisYear - i);

const money = (n: number) => `£${n.toLocaleString("en-GB")}`;

/** GET form to /cars. Works without JS; JS adds make → model narrowing. */
export function SearchFilters({ makes, filters }: { makes: Record<string, string[]>; filters: VehicleFilters }) {
  const [make, setMake] = useState(filters.make ?? "");
  const models = make ? (makes[make] ?? []) : [];

  return (
    <form action="/cars" method="get" className="space-y-4">
      {filters.sort !== "newest" && <input type="hidden" name="sort" value={filters.sort} />}
      <div>
        <label htmlFor="q" className="label">
          Keyword
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input id="q" name="q" defaultValue={filters.q} placeholder="e.g. Golf GTI, red, estate" className="input pl-9" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Select label="Make" name="make" value={make} onChange={setMake} placeholder="Any make">
          {Object.keys(makes).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
        <Select label="Model" name="model" defaultValue={filters.model} placeholder="Any model" disabled={!make} key={make}>
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
      </div>

      <fieldset>
        <legend className="label">Budget</legend>
        <div className="grid grid-cols-2 gap-3">
          <Select name="minPrice" defaultValue={filters.minPrice?.toString()} placeholder="No min" aria-label="Minimum price">
            {PRICE_STEPS.map((p) => (
              <option key={p} value={p}>
                {money(p)}
              </option>
            ))}
          </Select>
          <Select name="maxPrice" defaultValue={filters.maxPrice?.toString()} placeholder="No max" aria-label="Maximum price">
            {PRICE_STEPS.map((p) => (
              <option key={p} value={p}>
                {money(p)}
              </option>
            ))}
          </Select>
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Year</legend>
        <div className="grid grid-cols-2 gap-3">
          <Select name="minYear" defaultValue={filters.minYear?.toString()} placeholder="Oldest" aria-label="Oldest year">
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
          <Select name="maxYear" defaultValue={filters.maxYear?.toString()} placeholder="Newest" aria-label="Newest year">
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
      </fieldset>

      <Select label="Max mileage" name="maxMileage" defaultValue={filters.maxMileage?.toString()} placeholder="Any mileage">
        {MILEAGE_STEPS.map((m) => (
          <option key={m} value={m}>
            Up to {m.toLocaleString("en-GB")} miles
          </option>
        ))}
      </Select>

      <div className="grid grid-cols-2 gap-3">
        <Select label="Fuel" name="fuel" defaultValue={filters.fuel} placeholder="Any">
          {optionsOf(FUEL_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <Select label="Gearbox" name="transmission" defaultValue={filters.transmission} placeholder="Any">
          {optionsOf(TRANSMISSION_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <Select label="Body type" name="body" defaultValue={filters.body} placeholder="Any">
          {optionsOf(BODY_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <Select label="Doors" name="doors" defaultValue={filters.doors?.toString()} placeholder="Any">
          {[2, 3, 4, 5].map((d) => (
            <option key={d} value={d}>
              {d} doors
            </option>
          ))}
        </Select>
      </div>

      <details className="group rounded-lg border border-slate-200 bg-white" open={filters.features.length > 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-sm font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Features
            {filters.features.length > 0 && (
              <span className="rounded-full bg-brand-600 px-1.5 text-xs text-white">{filters.features.length}</span>
            )}
          </span>
          <span className="text-slate-400 group-open:rotate-180">⌄</span>
        </summary>
        <div className="grid gap-2 border-t border-slate-100 px-3 py-3">
          {COMMON_FEATURES.map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="feature"
                value={f}
                defaultChecked={filters.features.includes(f)}
                className="h-4 w-4 accent-brand-600"
              />
              {f}
            </label>
          ))}
        </div>
      </details>

      <div className="flex gap-2 pt-1">
        <button type="submit" className="btn btn-primary flex-1">
          <Search className="h-4 w-4" aria-hidden /> Search
        </button>
        <Link href="/cars" className="btn btn-secondary">
          Clear
        </Link>
      </div>
    </form>
  );
}

function Select({
  label,
  name,
  placeholder,
  children,
  value,
  onChange,
  defaultValue,
  disabled,
  ...rest
}: {
  label?: string;
  name: string;
  placeholder: string;
  children: React.ReactNode;
  value?: string;
  onChange?: (v: string) => void;
  defaultValue?: string;
  disabled?: boolean;
  "aria-label"?: string;
}) {
  return (
    <div>
      {label && (
        <label htmlFor={name} className="label">
          {label}
        </label>
      )}
      <select
        id={name}
        name={name}
        className="input"
        disabled={disabled}
        {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : { defaultValue: defaultValue ?? "" })}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {children}
      </select>
    </div>
  );
}
