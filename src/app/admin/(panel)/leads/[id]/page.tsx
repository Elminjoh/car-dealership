import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Mail, MessageCircle, MessageSquareText, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { can } from "@/lib/permissions";
import { formatAppointment, formatDateTime, formatPrice, vehicleTitle } from "@/lib/format";
import { ACTIVITY_LABELS, LEAD_STATUS_LABELS, LEAD_TYPE_LABELS, optionsOf } from "@/lib/labels";
import { addLeadActivity, assignLead, updateLeadStatus } from "@/actions/admin/leads";
import { ActionForm, SubmitButton, TextAreaField } from "@/components/form";
import { ActivityLog } from "@/components/admin/activity-log";
import { PageHeader, Photo, StatusBadge, cx } from "@/components/ui";

export const metadata = { title: "Lead" };

/** UK mobile "07…" → "447…" for WhatsApp links. */
function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `44${digits.slice(1)}` : digits;
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff("leads.manage");
  const { id } = await params;
  const lead = await db.lead.findUnique({
    where: { id },
    include: {
      vehicle: { include: { images: { take: 1, orderBy: { position: "asc" } } } },
      assignedTo: true,
      activities: { include: { staff: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      customer: { include: { _count: { select: { leads: true, sellRequests: true } } } },
      sales: true,
    },
  });
  if (!lead) notFound();

  const [staffList, otherLeads] = await Promise.all([
    db.staff.findMany({ where: { active: true, role: { in: ["ADMIN", "SALES"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    lead.customerId
      ? db.lead.findMany({
          where: { customerId: lead.customerId, id: { not: lead.id } },
          include: { vehicle: { select: { year: true, make: true, model: true } } },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : [],
  ]);
  const tel = lead.phone.replace(/[^\d+]/g, "");

  return (
    <>
      <Link href="/admin/leads" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Leads
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {lead.name} <StatusBadge status={lead.status} label={LEAD_STATUS_LABELS[lead.status]} />
          </span>
        }
        description={`${LEAD_TYPE_LABELS[lead.type]} · received ${formatDateTime(lead.createdAt)}`}
        actions={
          can(staff.role, "sales.manage") && lead.vehicle && lead.vehicle.status !== "SOLD" ? (
            <Link href={`/admin/sales/new?leadId=${lead.id}`} className="btn btn-primary">
              Record sale
            </Link>
          ) : undefined
        }
      />

      {/* One-tap contact: big targets for use on the forecourt */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <a href={`tel:${tel}`} className="btn btn-primary btn-lg">
          <Phone className="h-5 w-5" aria-hidden /> Call
        </a>
        <a href={`sms:${tel}`} className="btn btn-secondary btn-lg">
          <MessageSquareText className="h-5 w-5" aria-hidden /> Text
        </a>
        <a href={`https://wa.me/${whatsappNumber(lead.phone)}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-lg">
          <MessageCircle className="h-5 w-5" aria-hidden /> WhatsApp
        </a>
        <a
          href={`mailto:${lead.email}?subject=${encodeURIComponent(lead.vehicle ? `Your enquiry about the ${vehicleTitle(lead.vehicle)}` : "Your enquiry")}`}
          className="btn btn-secondary btn-lg"
        >
          <Mail className="h-5 w-5" aria-hidden /> Email
        </a>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <section className="card space-y-4 p-5">
            {lead.appointmentDate && (
              <div className="flex items-center gap-3 rounded-lg bg-brand-50 p-3 text-brand-900">
                <CalendarDays className="h-5 w-5 shrink-0" aria-hidden />
                <div>
                  <p className="text-xs font-semibold uppercase">{LEAD_TYPE_LABELS[lead.type]} requested for</p>
                  <p className="font-semibold">{formatAppointment(lead.appointmentDate, lead.appointmentTime)}</p>
                </div>
              </div>
            )}
            {lead.vehicle && (
              <Link href={`/admin/inventory/${lead.vehicle.id}`} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
                <Photo imageKey={lead.vehicle.images[0]?.key} alt="" className="h-14 w-20 shrink-0 rounded-md" />
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {vehicleTitle(lead.vehicle)} {lead.vehicle.variant}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formatPrice(lead.vehicle.price)}
                    {lead.vehicle.registration && ` · ${lead.vehicle.registration}`} · {lead.vehicle.status.toLowerCase()}
                  </p>
                </div>
              </Link>
            )}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-medium">{lead.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium break-all">{lead.email}</dd>
              </div>
            </dl>
            {lead.message && (
              <div>
                <p className="text-sm text-slate-500">Message</p>
                <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-line">{lead.message}</p>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Call & message log</h2>
            <ActionForm action={addLeadActivity.bind(null, lead.id)} className="mb-6 space-y-3" resetOnSuccess>
              <div className="flex flex-wrap gap-2">
                {(["CALL", "SMS", "EMAIL", "NOTE"] as const).map((k, i) => (
                  <label key={k} className="cursor-pointer">
                    <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="peer sr-only" />
                    <span className="block rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500">
                      {ACTIVITY_LABELS[k]}
                    </span>
                  </label>
                ))}
              </div>
              <TextAreaField name="content" rows={2} placeholder="e.g. Called, left voicemail. Confirmed viewing for Saturday 10:30." required />
              <SubmitButton className="btn btn-secondary">Add to log</SubmitButton>
            </ActionForm>
            <ActivityLog
              items={lead.activities.map((a) => ({ id: a.id, kind: a.kind, content: a.content, createdAt: a.createdAt, by: a.staff?.name }))}
              empty="Nothing logged yet."
            />
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card space-y-4 p-5">
            <div>
              <h2 className="mb-2 text-sm font-semibold">Status</h2>
              <form action={updateLeadStatus.bind(null, lead.id)} className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {optionsOf(LEAD_STATUS_LABELS).map((o) => (
                  <button
                    key={o.value}
                    name="status"
                    value={o.value}
                    aria-pressed={lead.status === o.value}
                    className={cx(
                      "rounded-md px-2 py-2 text-xs font-semibold",
                      lead.status === o.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </form>
            </div>
            <form action={assignLead.bind(null, lead.id)} className="space-y-2">
              <label htmlFor="assignedToId" className="text-sm font-semibold">
                Assigned salesperson
              </label>
              <select id="assignedToId" name="assignedToId" defaultValue={lead.assignedToId ?? ""} className="input">
                <option value="">Unassigned</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.id === staff.id ? " (me)" : ""}
                  </option>
                ))}
              </select>
              <SubmitButton className="btn btn-secondary w-full">Update assignment</SubmitButton>
            </form>
            {lead.assignedToId !== staff.id && (
              <form action={assignLead.bind(null, lead.id)}>
                <input type="hidden" name="assignedToId" value={staff.id} />
                <SubmitButton className="btn btn-ghost w-full">Assign to me</SubmitButton>
              </form>
            )}
          </section>

          {lead.customer && (
            <section className="card p-5 text-sm">
              <h2 className="mb-2 font-semibold">Customer account</h2>
              <p>{lead.customer.name}</p>
              <p className="text-slate-500">
                Joined {formatDateTime(lead.customer.createdAt)} · {lead.customer._count.leads} enquiries
                {lead.customer._count.sellRequests > 0 && ` · ${lead.customer._count.sellRequests} car(s) offered`}
              </p>
              {otherLeads.length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3">
                  {otherLeads.map((o) => (
                    <li key={o.id}>
                      <Link href={`/admin/leads/${o.id}`} className="flex justify-between gap-2 hover:text-brand-700">
                        <span className="truncate">
                          {LEAD_TYPE_LABELS[o.type]}
                          {o.vehicle && ` · ${vehicleTitle(o.vehicle)}`}
                        </span>
                        <span className="text-xs text-slate-500">{LEAD_STATUS_LABELS[o.status]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

