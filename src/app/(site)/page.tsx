import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarCheck, FileSearch, HandCoins, Search } from "lucide-react";
import type { BodyType } from "@prisma/client";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { BODY_LABELS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { paragraphs } from "@/lib/format";
import { cardSelect, VehicleCard } from "@/components/site/vehicle-card";

const BUDGETS = [5000, 10000, 15000, 20000, 30000, 50000];

export default async function HomePage() {
  const now = new Date();
  const [settings, featured, latest, stockCount, makes, bodyCounts, promotions] = await Promise.all([
    getSettings(),
    db.vehicle.findMany({
      where: { featured: true, status: { in: ["AVAILABLE", "PENDING"] } },
      select: cardSelect,
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    db.vehicle.findMany({
      where: { status: { in: ["AVAILABLE", "PENDING"] } },
      select: cardSelect,
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.vehicle.count({ where: { status: { in: ["AVAILABLE", "PENDING"] } } }),
    db.vehicle.findMany({
      where: { status: { in: ["AVAILABLE", "PENDING"] } },
      select: { make: true },
      distinct: ["make"],
      orderBy: { make: "asc" },
    }),
    db.vehicle.groupBy({
      by: ["bodyType"],
      where: { status: { in: ["AVAILABLE", "PENDING"] } },
      _count: { _all: true },
    }),
    db.promotion.findMany({
      where: {
        active: true,
        showOnHomepage: true,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
        AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);
  // Fill whole rows of the 4-column grid: 4 or 8 featured cars, else the latest arrivals.
  const showcase = featured.length >= 4 ? featured.slice(0, featured.length >= 8 ? 8 : 4) : latest;

  return (
    <>
      {/* Hero + quick search */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(60rem 30rem at 85% -10%, var(--color-brand-600), transparent 60%), radial-gradient(40rem 20rem at -10% 110%, var(--color-brand-800), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="container-page relative py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-brand-300 uppercase">{stockCount} cars in stock now</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{settings.heroTitle}</h1>
            <p className="mt-4 text-lg text-slate-300">{settings.heroSubtitle}</p>
          </div>

          <form action="/cars" method="get" className="mt-10 grid gap-3 rounded-2xl bg-white p-4 shadow-2xl sm:grid-cols-4 sm:p-5">
            <select name="make" aria-label="Make" className="input text-slate-900" defaultValue="">
              <option value="">Any make</option>
              {makes.map(({ make }) => (
                <option key={make}>{make}</option>
              ))}
            </select>
            <select name="body" aria-label="Body type" className="input text-slate-900" defaultValue="">
              <option value="">Any body type</option>
              {Object.entries(BODY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select name="maxPrice" aria-label="Maximum price" className="input text-slate-900" defaultValue="">
              <option value="">Any budget</option>
              {BUDGETS.map((b) => (
                <option key={b} value={b}>
                  Up to £{b.toLocaleString("en-GB")}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary btn-lg">
              <Search className="h-5 w-5" aria-hidden /> Search cars
            </button>
          </form>
        </div>
      </section>

      {/* Promotions */}
      {promotions.length > 0 && (
        <section className="container-page mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {promotions.map((p) => (
            <Link
              key={p.id}
              href={`/promotions/${p.slug}`}
              className="group card relative flex min-h-36 flex-col justify-end overflow-hidden p-5 text-white"
            >
              {p.imageKey ? (
                <img src={mediaUrl(p.imageKey)} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-brand-600 to-brand-900" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="relative">
                <p className="text-lg font-bold">{p.title}</p>
                {p.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-200">{p.summary}</p>}
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-200 group-hover:gap-2">
                  Find out more <ArrowRight className="h-4 w-4" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </section>
      )}

      {/* Featured / latest cars */}
      <section className="container-page mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{featured.length >= 4 ? "Featured cars" : "Latest arrivals"}</h2>
            <p className="mt-1 text-slate-600">Every car is inspected, history checked and ready to drive away.</p>
          </div>
          <Link href="/cars" className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:gap-2 sm:flex">
            View all {stockCount} cars <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {showcase.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {showcase.map((v) => (
              <VehicleCard key={v.id} v={v} />
            ))}
          </div>
        ) : (
          <p className="card p-8 text-center text-slate-600">New stock is on its way. Check back soon!</p>
        )}
        <Link href="/cars" className="btn btn-secondary mt-6 w-full sm:hidden">
          View all {stockCount} cars
        </Link>
      </section>

      {/* Browse by body type */}
      {bodyCounts.length > 0 && (
        <section className="container-page mt-16">
          <h2 className="mb-6 text-2xl font-bold tracking-tight">Browse by body type</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {bodyCounts
              .sort((a, b) => b._count._all - a._count._all)
              .map((b) => (
                <Link
                  key={b.bodyType}
                  href={`/cars?body=${b.bodyType}`}
                  className="card px-4 py-5 text-center transition hover:border-brand-300 hover:shadow-md"
                >
                  <p className="font-semibold text-slate-900">{BODY_LABELS[b.bodyType as BodyType]}</p>
                  <p className="text-sm text-slate-500">{b._count._all} available</p>
                </Link>
              ))}
          </div>
        </section>
      )}

      {/* Why us */}
      <section className="container-page mt-16 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Why buy from {settings.dealershipName}?</h2>
          {paragraphs(settings.aboutText).map((p, i) => (
            <p key={i} className="mt-3 text-slate-600">
              {p}
            </p>
          ))}
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { icon: FileSearch, title: "Full history", text: "Service records, owners and accident history on every listing." },
            { icon: BadgeCheck, title: "Inspected", text: "Every car is checked by our technicians before sale." },
            { icon: CalendarCheck, title: "Book online", text: "Pick a time for a viewing or test drive that suits you." },
            { icon: HandCoins, title: "Part exchange", text: "Selling your car? Send us the details for an offer." },
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="card p-5">
              <Icon className="h-6 w-6 text-brand-600" aria-hidden />
              <p className="mt-3 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Sell CTA */}
      <section className="container-page mt-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand-700 p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold">Want to sell your car?</h2>
            <p className="mt-2 max-w-xl text-brand-100">
              Tell us about it, add a few photos and your asking price. We&apos;ll review it and get back to you with an offer.
            </p>
          </div>
          <Link href="/sell" className="btn btn-lg bg-white text-brand-800 hover:bg-brand-50">
            Get an offer <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
