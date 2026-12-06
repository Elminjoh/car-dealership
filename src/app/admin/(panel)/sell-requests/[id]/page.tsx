import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Mail, MessageCircle, Phone, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { formatDateTime, formatMileage, formatPrice } from "@/lib/format";
import {
  CONDITION_LABELS,
  FUEL_LABELS,
  optionsOf,
  SELL_STATUS_LABELS,
  SERVICE_HISTORY_LABELS,
  TRANSMISSION_LABELS,
  ACTIVITY_LABELS,
} from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { addSellRequestNote, deleteSellRequest, updateSellRequestStatus } from "@/actions/admin/sell-requests";
import { ActionForm, ConfirmSubmit, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { ActivityLog } from "@/components/admin/activity-log";
import { DescriptionList, PageHeader, StatusBadge } from "@/components/ui";

export const metadata = { title: "Car offered to us" };

export default async function SellRequestPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("sellRequests.manage");
  const { id } = await params;
  const r = await db.sellRequest.findUnique({
    where: { id },
    include: {
      customer: true,
      images: { orderBy: { position: "asc" } },
      notes: { include: { staff: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!r) notFound();
  const tel = r.customer.phone.replace(/[^\d+]/g, "");
  const wa = r.customer.phone.replace(/\D/g, "").replace(/^0/, "44");
  const car = `${r.year} ${r.make} ${r.model}`;

  return (
    <>
      <Link href="/admin/sell-requests" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Cars offered to us
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {car} <StatusBadge status={r.status} label={SELL_STATUS_LABELS[r.status]} />
          </span>
        }
        description={`${r.registration} · submitted ${formatDateTime(r.createdAt)}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Photos ({r.images.length})</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {r.images.map((img, i) => (
                <a key={img.id} href={mediaUrl(img.key)} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg">
                  <img src={mediaUrl(img.key)} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover transition hover:scale-105" />
                </a>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <DescriptionList
              items={[
                ["Registration", r.registration],
                ["Make / model", `${r.make} ${r.model}`],
                ["Variant", r.variant],
                ["Year", r.year],
                ["Mileage", formatMileage(r.mileage)],
                ["Fuel", FUEL_LABELS[r.fuelType]],
                ["Gearbox", TRANSMISSION_LABELS[r.transmission]],
                ["Colour", r.colour],
                ["Condition", CONDITION_LABELS[r.condition]],
                ["Service history", r.serviceHistory ? SERVICE_HISTORY_LABELS[r.serviceHistory] : "Not sure"],
                ["Previous owners", r.previousOwners],
                ["Keys", r.keys],
              ]}
            />
            {r.outstandingFinance && (
              <p className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-900">
                <AlertTriangle className="h-4 w-4" aria-hidden /> Customer says there is outstanding finance on this car.
              </p>
            )}
            {r.accidentHistory && (
              <div className="mt-4">
                <p className="text-sm text-slate-500">Accident / damage history</p>
                <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-line">{r.accidentHistory}</p>
              </div>
            )}
            {r.description && (
              <div className="mt-4">
                <p className="text-sm text-slate-500">Customer&apos;s notes</p>
                <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-line">{r.description}</p>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Follow-up log</h2>
            <ActionForm action={addSellRequestNote.bind(null, r.id)} className="mb-6 space-y-3" resetOnSuccess>
              <SelectField
                name="kind"
                options={(["CALL", "SMS", "EMAIL", "NOTE"] as const).map((k) => ({ value: k, label: ACTIVITY_LABELS[k] }))}
                defaultValue="CALL"
                className="sm:max-w-48"
              />
              <TextAreaField name="content" rows={2} placeholder="e.g. Called, arranged inspection for Thursday 2pm." required />
              <SubmitButton className="btn btn-secondary">Add to log</SubmitButton>
            </ActionForm>
            <ActivityLog
              items={r.notes.map((n) => ({ id: n.id, kind: n.kind, content: n.content, createdAt: n.createdAt, by: n.staff?.name }))}
              empty="No follow-up logged yet."
            />
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <p className="text-sm text-slate-500">Customer is asking</p>
            <p className="text-3xl font-bold tracking-tight">{formatPrice(r.askingPrice)}</p>
            {r.offerAmount != null && (
              <p className="mt-1 text-sm text-violet-700">
                Our offer: <strong>{formatPrice(r.offerAmount)}</strong>
              </p>
            )}
            <ActionForm action={updateSellRequestStatus.bind(null, r.id)} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
              <SelectField name="status" label="Decision / status" options={optionsOf(SELL_STATUS_LABELS)} defaultValue={r.status} />
              <TextField
                name="offerAmount"
                label="Our offer (£)"
                inputMode="numeric"
                defaultValue={r.offerAmount ?? ""}
                hint="Shown to the customer in their account when status is Offer made."
              />
              <SubmitButton className="btn btn-primary w-full">Save</SubmitButton>
            </ActionForm>
          </section>

          <section className="card space-y-3 p-5">
            <h2 className="font-semibold">Seller</h2>
            <div className="text-sm">
              <p className="font-medium">{r.customer.name}</p>
              <p className="text-slate-600">{r.customer.phone}</p>
              <p className="break-all text-slate-600">{r.customer.email}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <a href={`tel:${tel}`} className="btn btn-primary btn-sm">
                <Phone className="h-4 w-4" aria-hidden /> Call
              </a>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
              </a>
              <a href={`mailto:${r.customer.email}?subject=${encodeURIComponent(`Your ${car} (${r.registration})`)}`} className="btn btn-secondary btn-sm">
                <Mail className="h-4 w-4" aria-hidden /> Email
              </a>
            </div>
          </section>

          <section className="card p-5">
            <form action={deleteSellRequest}>
              <input type="hidden" name="id" value={r.id} />
              <ConfirmSubmit message="Delete this submission and its photos?" className="btn btn-danger-outline btn-sm w-full">
                <Trash2 className="h-4 w-4" aria-hidden /> Delete submission
              </ConfirmSubmit>
            </form>
          </section>
        </aside>
      </div>
    </>
  );
}
