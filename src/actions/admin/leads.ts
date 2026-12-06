"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { parseForm, type FormState } from "@/lib/form";
import { LEAD_STATUS_LABELS } from "@/lib/labels";
import { activitySchema, leadStatusSchema } from "@/lib/validation";

function revalidateLead(id: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/account");
}

export async function updateLeadStatus(id: string, fd: FormData): Promise<void> {
  const staff = await requireStaff("leads.manage");
  const parsed = parseForm(leadStatusSchema, fd);
  if (parsed.state) return;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead || lead.status === parsed.data.status) return;
  await db.$transaction([
    db.lead.update({ where: { id }, data: { status: parsed.data.status } }),
    db.leadActivity.create({
      data: {
        leadId: id,
        staffId: staff.id,
        kind: "STATUS",
        content: `${LEAD_STATUS_LABELS[lead.status]} → ${LEAD_STATUS_LABELS[parsed.data.status]}`,
      },
    }),
  ]);
  revalidateLead(id);
}

export async function assignLead(id: string, fd: FormData): Promise<void> {
  const staff = await requireStaff("leads.manage");
  const assigneeId = String(fd.get("assignedToId") ?? "") || null;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead || lead.assignedToId === assigneeId) return;
  const assignee = assigneeId
    ? await db.staff.findFirst({ where: { id: assigneeId, active: true }, select: { id: true, name: true } })
    : null;
  if (assigneeId && !assignee) return;
  // Picking up a new lead moves it to "In contact" automatically (and logs it).
  const autoContact = Boolean(assignee) && lead.status === "NEW";
  await db.$transaction([
    db.lead.update({
      where: { id },
      data: { assignedToId: assigneeId, ...(autoContact ? { status: "IN_CONTACT" as const } : {}) },
    }),
    db.leadActivity.create({
      data: {
        leadId: id,
        staffId: staff.id,
        kind: "ASSIGNMENT",
        content: assignee ? `Assigned to ${assignee.name}` : "Unassigned",
      },
    }),
    ...(autoContact
      ? [db.leadActivity.create({ data: { leadId: id, staffId: staff.id, kind: "STATUS" as const, content: "New → In contact" } })]
      : []),
  ]);
  revalidateLead(id);
}

export async function addLeadActivity(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const staff = await requireStaff("leads.manage");
  const parsed = parseForm(activitySchema, fd);
  if (parsed.state) return parsed.state;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead) return { error: "This lead no longer exists." };
  await db.$transaction([
    db.leadActivity.create({ data: { leadId: id, staffId: staff.id, ...parsed.data } }),
    // Logging a call/message on a new lead means we're now in contact.
    ...(lead.status === "NEW" && parsed.data.kind !== "NOTE"
      ? [
          db.lead.update({ where: { id }, data: { status: "IN_CONTACT" } }),
          db.leadActivity.create({
            data: { leadId: id, staffId: staff.id, kind: "STATUS" as const, content: "New → In contact" },
          }),
        ]
      : []),
  ]);
  revalidateLead(id);
  return { ok: true, message: "Logged." };
}
