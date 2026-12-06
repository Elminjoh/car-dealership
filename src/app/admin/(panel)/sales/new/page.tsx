import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { dealerNow, formatPrice, vehicleTitle } from "@/lib/format";
import { createSale } from "@/actions/admin/sales";
import { ActionForm, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Record sale" };

export default async function NewSalePage({
  searchParams,
}: {
  searchParams: Promise<{ vehicleId?: string; leadId?: string }>;
}) {
  const staff = await requireStaff("sales.manage");
  const sp = await searchParams;
  const lead = sp.leadId ? await db.lead.findUnique({ where: { id: sp.leadId } }) : null;
  const vehicleId = sp.vehicleId ?? lead?.vehicleId ?? "";

  const [vehicles, staffList] = await Promise.all([
    db.vehicle.findMany({
      // Unsold cars, plus the pre-selected one even if already marked Sold.
      where: { OR: [{ status: { in: ["AVAILABLE", "PENDING"] } }, ...(vehicleId ? [{ id: vehicleId }] : [])] },
      select: { id: true, year: true, make: true, model: true, registration: true, price: true, status: true },
      orderBy: [{ status: "desc" }, { make: "asc" }],
    }),
    db.staff.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const selected = vehicles.find((v) => v.id === vehicleId);

  return (
    <>
      <Link href="/admin/sales" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Sales
      </Link>
      <PageHeader title="Record a sale" description="The vehicle is marked Sold, and the linked lead (if any) is closed." />

      <ActionForm action={createSale} className="card max-w-2xl space-y-5 p-5">
        {lead && <input type="hidden" name="leadId" value={lead.id} />}
        {lead?.customerId && <input type="hidden" name="customerId" value={lead.customerId} />}
        <SelectField
          name="vehicleId"
          label="Vehicle"
          required
          defaultValue={vehicleId}
          placeholder="Choose a vehicle…"
          options={vehicles.map((v) => ({
            value: v.id,
            label: `${vehicleTitle(v)}${v.registration ? ` · ${v.registration}` : ""} · ${formatPrice(v.price)}${v.status === "PENDING" ? " (reserved)" : ""}`,
          }))}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="price" label="Sale price (£)" inputMode="numeric" defaultValue={selected?.price ?? ""} required />
          <TextField name="soldAt" label="Date of sale" type="date" defaultValue={dealerNow().date} required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="buyerName" label="Buyer name" defaultValue={lead?.name} required className="sm:col-span-2" />
          <TextField name="buyerPhone" label="Buyer phone" type="tel" defaultValue={lead?.phone} />
          <TextField name="buyerEmail" label="Buyer email" type="email" defaultValue={lead?.email} />
        </div>
        <SelectField
          name="staffId"
          label="Salesperson"
          defaultValue={lead?.assignedToId ?? staff.id}
          options={staffList.map((s) => ({ value: s.id, label: s.name }))}
        />
        <TextAreaField name="notes" label="Notes" rows={3} placeholder="Part exchange, finance, warranty, deposit taken…" />
        <SubmitButton className="btn btn-primary btn-lg">Record sale</SubmitButton>
      </ActionForm>
    </>
  );
}
