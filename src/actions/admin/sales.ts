"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { parseForm, type FormState } from "@/lib/form";
import { formatPrice, saleRef, vehicleTitle } from "@/lib/format";
import { saleSchema } from "@/lib/validation";

/** Record a sale: marks the vehicle Sold and closes the related lead. */
export async function createSale(_: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireStaff("sales.manage");
  const parsed = parseForm(saleSchema, fd);
  if (parsed.state) return parsed.state;
  const d = parsed.data;

  const vehicle = await db.vehicle.findUnique({ where: { id: d.vehicleId } });
  if (!vehicle) return { error: "Choose a vehicle.", fieldErrors: { vehicleId: "Vehicle not found" } };
  const lead = d.leadId ? await db.lead.findUnique({ where: { id: d.leadId } }) : null;
  const salesperson = d.staffId
    ? await db.staff.findFirst({ where: { id: d.staffId }, select: { id: true } })
    : { id: staff.id };

  const sale = await db.$transaction(async (tx) => {
    const created = await tx.sale.create({
      data: {
        vehicleId: vehicle.id,
        vehicleLabel: `${vehicleTitle(vehicle)}${vehicle.variant ? ` ${vehicle.variant}` : ""}`,
        registration: vehicle.registration,
        buyerName: d.buyerName,
        buyerEmail: d.buyerEmail,
        buyerPhone: d.buyerPhone,
        price: d.price,
        soldAt: d.soldAt,
        notes: d.notes,
        staffId: salesperson?.id ?? staff.id,
        leadId: lead?.id,
        customerId: lead?.customerId ?? d.customerId ?? null,
      },
    });
    await tx.vehicle.update({
      where: { id: vehicle.id },
      data: { status: "SOLD", soldAt: vehicle.status === "SOLD" && vehicle.soldAt ? vehicle.soldAt : d.soldAt },
    });
    if (lead) {
      await tx.lead.update({ where: { id: lead.id }, data: { status: "CLOSED" } });
      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          staffId: staff.id,
          kind: "STATUS",
          content: `Sold for ${formatPrice(d.price)} (${saleRef(created.id)})`,
        },
      });
    }
    return created;
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/cars");
  revalidatePath(`/cars/${vehicle.id}`);
  redirect(`/admin/sales?created=${sale.id}`);
}

export async function deleteSale(fd: FormData): Promise<void> {
  await requireStaff("sales.delete");
  const id = Number(fd.get("id"));
  if (Number.isInteger(id)) await db.sale.deleteMany({ where: { id } });
  revalidatePath("/admin", "layout");
  redirect("/admin/sales");
}
