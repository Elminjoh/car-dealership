import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CheckCircle2, MessageSquare, Tag } from "lucide-react";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth/customer";
import { changePassword, customerLogout, updateProfile } from "@/actions/auth";
import { cancelBooking } from "@/actions/site";
import { dealerNow, formatAppointment, formatDate, formatMileage, formatPrice, vehicleTitle } from "@/lib/format";
import { LEAD_STATUS_LABELS, LEAD_TYPE_LABELS, SELL_STATUS_LABELS } from "@/lib/labels";
import { ActionForm, ConfirmSubmit, SubmitButton, TextField } from "@/components/form";
import { Photo, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const customer = await requireCustomer("/account");
  const { notice } = await searchParams;
  const today = dealerNow().date;

  const [leads, sellRequests] = await Promise.all([
    db.lead.findMany({
      where: { customerId: customer.id },
      include: { vehicle: { select: { id: true, year: true, make: true, model: true, images: { take: 1, orderBy: { position: "asc" } } } } },
      orderBy: { createdAt: "desc" },
    }),
    db.sellRequest.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" } }),
  ]);

  const upcoming = leads
    .filter((l) => l.appointmentDate && l.appointmentDate >= today && l.status !== "CLOSED")
    .sort((a, b) => `${a.appointmentDate}${a.appointmentTime}`.localeCompare(`${b.appointmentDate}${b.appointmentTime}`));
  const history = leads.filter((l) => !upcoming.includes(l));

  return (
    <div className="container-page py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hi {customer.name.split(" ")[0]}</h1>
          <p className="mt-1 text-slate-600">Your viewings, enquiries and car sale requests.</p>
        </div>
        <form action={customerLogout}>
          <button className="btn btn-secondary">Sign out</button>
        </form>
      </div>

      {notice === "sell-submitted" && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>
            <strong>Thanks, we&apos;ve received your car details.</strong>{" "}
            We&apos;ll review them and get back to you, usually within one working day. You can track the status below.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <CalendarDays className="h-5 w-5 text-brand-600" aria-hidden /> Upcoming appointments
            </h2>
            {upcoming.length === 0 ? (
              <div className="card p-6 text-sm text-slate-600">
                No upcoming viewings or test drives.{" "}
                <Link href="/cars" className="font-semibold text-brand-700 hover:underline">
                  Browse cars
                </Link>{" "}
                to book one.
              </div>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((l) => (
                  <li key={l.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <Photo imageKey={l.vehicle?.images[0]?.key} alt="" className="h-20 w-28 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">{LEAD_TYPE_LABELS[l.type]}</p>
                      <p className="font-semibold">
                        {l.vehicle ? (
                          <Link href={`/cars/${l.vehicle.id}`} className="hover:underline">
                            {vehicleTitle(l.vehicle)}
                          </Link>
                        ) : (
                          "Car no longer listed"
                        )}
                      </p>
                      <p className="text-sm text-slate-600">{formatAppointment(l.appointmentDate, l.appointmentTime)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={l.status} label={l.status === "NEW" ? "Requested" : "Confirmed"} />
                      <form action={cancelBooking}>
                        <input type="hidden" name="leadId" value={l.id} />
                        <ConfirmSubmit message="Cancel this appointment?">Cancel</ConfirmSubmit>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="sell" className="scroll-mt-24">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Tag className="h-5 w-5 text-brand-600" aria-hidden /> Cars you&apos;ve offered us
              </h2>
              <Link href="/sell" className="btn btn-secondary btn-sm">
                Sell another car
              </Link>
            </div>
            {sellRequests.length === 0 ? (
              <div className="card p-6 text-sm text-slate-600">
                Thinking of selling?{" "}
                <Link href="/sell" className="font-semibold text-brand-700 hover:underline">
                  Tell us about your car
                </Link>{" "}
                and we&apos;ll make you an offer.
              </div>
            ) : (
              <ul className="space-y-3">
                {sellRequests.map((r) => (
                  <li key={r.id} className="card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">
                          {r.year} {r.make} {r.model} <span className="font-normal text-slate-500">· {r.registration}</span>
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatMileage(r.mileage)} · Asking {formatPrice(r.askingPrice)} · Sent {formatDate(r.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={r.status} label={SELL_STATUS_LABELS[r.status]} />
                    </div>
                    {r.status === "OFFER_MADE" && r.offerAmount != null && (
                      <p className="mt-3 rounded-lg bg-violet-50 p-3 text-sm text-violet-900">
                        We&apos;ve offered <strong>{formatPrice(r.offerAmount)}</strong>{" "}
                        for your car. We&apos;ll be in touch to discuss, or call us any time.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <MessageSquare className="h-5 w-5 text-brand-600" aria-hidden /> Enquiry history
            </h2>
            {history.length === 0 ? (
              <div className="card p-6 text-sm text-slate-600">Nothing here yet.</div>
            ) : (
              <ul className="card divide-y divide-slate-100">
                {history.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                    <div>
                      <p className="font-medium">
                        {LEAD_TYPE_LABELS[l.type]}
                        {l.vehicle && <> · {vehicleTitle(l.vehicle)}</>}
                      </p>
                      <p className="text-slate-500">
                        {l.appointmentDate ? formatAppointment(l.appointmentDate, l.appointmentTime) : formatDate(l.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={l.status} label={LEAD_STATUS_LABELS[l.status]} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Your details</h2>
            <ActionForm action={updateProfile} className="space-y-4">
              <TextField name="name" label="Name" defaultValue={customer.name} required />
              <TextField name="phone" type="tel" label="Phone" defaultValue={customer.phone} required />
              <div>
                <span className="label">Email</span>
                <p className="text-sm text-slate-700">{customer.email}</p>
              </div>
              <SubmitButton className="btn btn-secondary w-full">Save details</SubmitButton>
            </ActionForm>
          </section>
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Change password</h2>
            <ActionForm action={changePassword} className="space-y-4" resetOnSuccess>
              <TextField name="currentPassword" type="password" label="Current password" autoComplete="current-password" required />
              <TextField name="password" type="password" label="New password" autoComplete="new-password" minLength={8} required />
              <TextField name="confirmPassword" type="password" label="Confirm new password" autoComplete="new-password" required />
              <SubmitButton className="btn btn-secondary w-full">Change password</SubmitButton>
            </ActionForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
