import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  DoorOpen,
  Fuel,
  Gauge,
  KeyRound,
  Phone,
  Settings2,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth/customer";
import { getSettings } from "@/lib/settings";
import { addDays, BOOKING_WINDOW_DAYS } from "@/lib/hours";
import {
  dealerNow,
  formatCalendarDate,
  formatMileage,
  formatPrice,
  lines,
  paragraphs,
  vehicleTitle,
} from "@/lib/format";
import {
  BODY_LABELS,
  CONDITION_LABELS,
  FUEL_LABELS,
  SERVICE_HISTORY_LABELS,
  TRANSMISSION_LABELS,
} from "@/lib/labels";
import { mediaUrl, videoEmbedUrl } from "@/lib/media";
import { DescriptionList } from "@/components/ui";
import { cardSelect, VehicleCard } from "@/components/site/vehicle-card";
import { Gallery } from "./gallery";
import { BookingForm, SignInToBook } from "./booking-form";

const getVehicle = cache((id: string) =>
  db.vehicle.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      features: { orderBy: { name: "asc" } },
    },
  }),
);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const v = await getVehicle((await params).id);
  if (!v) return { title: "Car not found" };
  return {
    title: `${vehicleTitle(v)}${v.variant ? ` ${v.variant}` : ""}`,
    description: `${formatPrice(v.price)} · ${formatMileage(v.mileage)} · ${FUEL_LABELS[v.fuelType]} · ${TRANSMISSION_LABELS[v.transmission]}`,
  };
}

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [vehicle, customer, settings] = await Promise.all([getVehicle(id), getCustomer(), getSettings()]);
  if (!vehicle) notFound();

  const title = vehicleTitle(vehicle);
  const sold = vehicle.status === "SOLD";
  const today = dealerNow().date;

  const similar = await db.vehicle.findMany({
    where: {
      id: { not: vehicle.id },
      status: { in: ["AVAILABLE", "PENDING"] },
      OR: [{ bodyType: vehicle.bodyType }, { make: vehicle.make }],
      price: { gte: Math.round(vehicle.price * 0.6), lte: Math.round(vehicle.price * 1.4) },
    },
    select: cardSelect,
    take: 4,
    orderBy: { createdAt: "desc" },
  });

  const embed = videoEmbedUrl(vehicle.videoUrl);
  const serviceLog = lines(vehicle.serviceNotes);

  return (
    <div className="container-page py-6">
      <Link href="/cars" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to all cars
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_24rem]">
        {/* Left: photos & details */}
        <div className="min-w-0 space-y-8">
          <Gallery images={vehicle.images.map((i) => mediaUrl(i.key))} title={title} />

          {/* Title block on mobile sits under the photos */}
          <div className="lg:hidden">
            <TitleBlock v={vehicle} />
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: Gauge, label: "Mileage", value: formatMileage(vehicle.mileage) },
              { icon: Fuel, label: "Fuel", value: FUEL_LABELS[vehicle.fuelType] },
              { icon: Settings2, label: "Gearbox", value: TRANSMISSION_LABELS[vehicle.transmission] },
              { icon: DoorOpen, label: "Doors", value: `${vehicle.doors} doors` },
            ].map(({ icon: Icon, label, value }) => (
              <li key={label} className="card flex items-center gap-3 p-4">
                <Icon className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                <div>
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-sm font-semibold">{value}</p>
                </div>
              </li>
            ))}
          </ul>

          {vehicle.description && (
            <Section title="About this car">
              <div className="space-y-3 text-slate-700">
                {paragraphs(vehicle.description).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Section>
          )}

          <Section title="Specification">
            <DescriptionList
              items={[
                ["Make", vehicle.make],
                ["Model", vehicle.model],
                ["Variant", vehicle.variant],
                ["Year", vehicle.year],
                ["Mileage", formatMileage(vehicle.mileage)],
                ["Fuel type", FUEL_LABELS[vehicle.fuelType]],
                ["Transmission", TRANSMISSION_LABELS[vehicle.transmission]],
                ["Body type", BODY_LABELS[vehicle.bodyType]],
                ["Engine", vehicle.engineSize ? `${vehicle.engineSize.toFixed(1)} L` : vehicle.fuelType === "ELECTRIC" ? "Electric" : null],
                ["Doors", vehicle.doors],
                ["Seats", vehicle.seats],
                ["Colour", vehicle.colour],
                ["Condition", CONDITION_LABELS[vehicle.condition]],
              ]}
            />
          </Section>

          <Section title="History & ownership">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <HistoryItem icon={Users} label="Previous owners" value={vehicle.previousOwners ?? "Ask us"} />
              <HistoryItem icon={KeyRound} label="Keys" value={vehicle.keys ?? "Ask us"} />
              <HistoryItem
                icon={CalendarClock}
                label="MOT expiry"
                value={vehicle.motExpiry ? formatCalendarDate(vehicle.motExpiry) : "Ask us"}
              />
              <HistoryItem
                icon={Wrench}
                label="Service history"
                value={vehicle.serviceHistory ? SERVICE_HISTORY_LABELS[vehicle.serviceHistory] : "Ask us"}
              />
            </div>

            <div
              className={`mt-4 flex gap-3 rounded-xl p-4 ${vehicle.accidentFree ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}
            >
              {vehicle.accidentFree ? (
                <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
              )}
              <div>
                <p className="font-semibold">{vehicle.accidentFree ? "No accidents recorded" : "Accident history"}</p>
                {vehicle.accidentHistory && <p className="mt-1 text-sm whitespace-pre-line">{vehicle.accidentHistory}</p>}
              </div>
            </div>

            {serviceLog.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">Service record</h3>
                <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5">
                  {serviceLog.map((entry, i) => (
                    <li key={i} className="relative text-sm text-slate-700">
                      <span className="absolute top-1.5 -left-[1.6rem] h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" />
                      {entry}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Section>

          {vehicle.features.length > 0 && (
            <Section title="Features">
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {vehicle.features.map((f) => (
                  <li key={f.id} className="flex items-center gap-2 text-sm text-slate-700">
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden /> {f.name}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {(embed || vehicle.videoKey) && (
            <Section title="Video">
              {embed ? (
                <iframe
                  src={embed}
                  title={`${title} video`}
                  className="aspect-video w-full rounded-xl"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  loading="lazy"
                />
              ) : (
                <video src={mediaUrl(vehicle.videoKey!)} controls preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
              )}
            </Section>
          )}
        </div>

        {/* Right: price & booking (sticky on desktop) */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-5 p-5">
            <div className="hidden lg:block">
              <TitleBlock v={vehicle} />
            </div>
            <div className="border-t border-slate-100 pt-5 lg:border-t">
              {sold ? (
                <div className="text-center">
                  <p className="font-semibold text-slate-900">This car has been sold</p>
                  <p className="mt-1 text-sm text-slate-600">Take a look at similar cars below.</p>
                  <Link href="/cars" className="btn btn-primary mt-4 w-full">
                    Browse cars
                  </Link>
                </div>
              ) : customer ? (
                <>
                  <h2 className="mb-3 font-semibold text-slate-900">
                    {vehicle.status === "PENDING" ? "Reserved: ask about this car" : "Book a viewing or test drive"}
                  </h2>
                  <BookingForm
                    vehicleId={vehicle.id}
                    minDate={today}
                    maxDate={addDays(today, BOOKING_WINDOW_DAYS)}
                    canBook={vehicle.status === "AVAILABLE"}
                  />
                </>
              ) : (
                <SignInToBook returnTo={`/cars/${vehicle.id}`} />
              )}
            </div>
            <a
              href={`tel:${settings.phone.replace(/\s/g, "")}`}
              className="flex items-center justify-center gap-2 rounded-lg bg-slate-50 p-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Phone className="h-4 w-4" aria-hidden /> Prefer to call? {settings.phone}
            </a>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-2xl font-bold tracking-tight">Similar cars</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((v) => (
              <VehicleCard key={v.id} v={v} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TitleBlock({
  v,
}: {
  v: { year: number; make: string; model: string; variant: string | null; price: number; status: string };
}) {
  return (
    <div>
      {v.status === "PENDING" && (
        <span className="mb-2 inline-block rounded-md bg-amber-500 px-2 py-1 text-xs font-bold tracking-wide text-white uppercase">
          Reserved
        </span>
      )}
      {v.status === "SOLD" && (
        <span className="mb-2 inline-block rounded-md bg-slate-700 px-2 py-1 text-xs font-bold tracking-wide text-white uppercase">
          Sold
        </span>
      )}
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{vehicleTitle(v)}</h1>
      {v.variant && <p className="text-slate-600">{v.variant}</p>}
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{formatPrice(v.price)}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

function HistoryItem({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
