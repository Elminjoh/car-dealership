"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { parseForm, type FormState } from "@/lib/form";
import { formatPrice } from "@/lib/format";
import { SELL_STATUS_LABELS } from "@/lib/labels";
import { deleteUpload } from "@/lib/storage";
import { activitySchema, sellStatusSchema } from "@/lib/validation";

function revalidateRequest(id: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/sell-requests/${id}`);
  revalidatePath("/account");
}

export async function updateSellRequestStatus(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireStaff("sellRequests.manage");
  const parsed = parseForm(sellStatusSchema, fd);
  if (parsed.state) return parsed.state;
  const { status, offerAmount } = parsed.data;
  if (status === "OFFER_MADE" && offerAmount === undefined)
    return { error: "Enter the offer amount.", fieldErrors: { offerAmount: "Required when making an offer" } };

  const request = await db.sellRequest.findUnique({ where: { id } });
  if (!request) return { error: "This request no longer exists." };

  const changes: string[] = [];
  if (request.status !== status) changes.push(`${SELL_STATUS_LABELS[request.status]} → ${SELL_STATUS_LABELS[status]}`);
  if ((offerAmount ?? null) !== request.offerAmount)
    changes.push(offerAmount !== undefined ? `Offer set to ${formatPrice(offerAmount)}` : "Offer cleared");
  if (!changes.length) return { ok: true, message: "No changes." };

  await db.$transaction([
    db.sellRequest.update({ where: { id }, data: { status, offerAmount: offerAmount ?? null } }),
    db.sellRequestNote.create({ data: { sellRequestId: id, staffId: staff.id, kind: "STATUS", content: changes.join(" · ") } }),
  ]);
  revalidateRequest(id);
  return { ok: true, message: "Saved. The customer can see the new status in their account." };
}

export async function addSellRequestNote(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireStaff("sellRequests.manage");
  const parsed = parseForm(activitySchema, fd);
  if (parsed.state) return parsed.state;
  const request = await db.sellRequest.findUnique({ where: { id }, select: { status: true } });
  if (!request) return { error: "This request no longer exists." };
  await db.$transaction([
    db.sellRequestNote.create({ data: { sellRequestId: id, staffId: staff.id, ...parsed.data } }),
    ...(request.status === "NEW" ? [db.sellRequest.update({ where: { id }, data: { status: "REVIEWING" } })] : []),
  ]);
  revalidateRequest(id);
  return { ok: true, message: "Logged." };
}

export async function deleteSellRequest(fd: FormData): Promise<void> {
  await requireStaff("sellRequests.manage");
  const id = String(fd.get("id") ?? "");
  const request = await db.sellRequest.findUnique({ where: { id }, include: { images: true } });
  if (request) {
    await db.sellRequest.delete({ where: { id } });
    await Promise.all(request.images.map((i) => deleteUpload(i.key)));
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/sell-requests");
}
