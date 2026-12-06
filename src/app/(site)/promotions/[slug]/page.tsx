import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { formatCalendarDate, paragraphs } from "@/lib/format";
import { mediaUrl } from "@/lib/media";

const getPromotion = cache(async (slug: string) => {
  const now = new Date();
  return db.promotion.findFirst({
    where: {
      slug,
      active: true,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
    },
  });
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getPromotion((await params).slug);
  return p ? { title: p.title, description: p.summary } : { title: "Offer not found" };
}

export default async function PromotionPage({ params }: { params: Promise<{ slug: string }> }) {
  const promo = await getPromotion((await params).slug);
  if (!promo) notFound();

  return (
    <article>
      <header className="relative overflow-hidden bg-slate-900 text-white">
        {promo.imageKey && (
          <img src={mediaUrl(promo.imageKey)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        )}
        <div className="container-page relative py-16 sm:py-24">
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{promo.title}</h1>
          {promo.summary && <p className="mt-4 max-w-2xl text-lg text-slate-200">{promo.summary}</p>}
          {promo.endsAt && <p className="mt-4 text-sm text-slate-300">Offer ends {formatCalendarDate(promo.endsAt)}</p>}
        </div>
      </header>
      <div className="container-page max-w-3xl py-10">
        <div className="space-y-4 text-lg leading-relaxed text-slate-700">
          {paragraphs(promo.body).map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          {promo.ctaUrl && (
            <Link href={promo.ctaUrl} className="btn btn-primary btn-lg">
              {promo.ctaLabel || "Find out more"}
            </Link>
          )}
          <Link href="/cars" className="btn btn-secondary btn-lg">
            Browse all cars
          </Link>
        </div>
      </div>
    </article>
  );
}
