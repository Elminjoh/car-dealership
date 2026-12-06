"use server";

import { revalidatePath } from "next/cache";
import type { StaffRole } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { parseForm, type FormState } from "@/lib/form";
import { changePasswordSchema, passwordResetSchema, staffCreateSchema, staffUpdateSchema } from "@/lib/validation";

/** Never let the last active admin be demoted or deactivated (that would lock everyone out). */
async function wouldRemoveLastAdmin(staffId: string): Promise<boolean> {
  const target = await db.staff.findUnique({ where: { id: staffId } });
  if (!target || target.role !== "ADMIN" || !target.active) return false;
  const admins = await db.staff.count({ where: { role: "ADMIN", active: true } });
  return admins <= 1;
}

export async function createStaff(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("users.manage");
  const parsed = parseForm(staffCreateSchema, fd);
  if (parsed.state) return parsed.state;
  const { name, email, role, password } = parsed.data;
  if (await db.staff.findUnique({ where: { email }, select: { id: true } }))
    return { error: "A staff account with this email already exists.", fieldErrors: { email: "Already in use" } };
  await db.staff.create({
    data: { name, email, role: role as StaffRole, passwordHash: await hashPassword(password) },
  });
  revalidatePath("/admin/users");
  return {
    ok: true,
    message: `Account created for ${name}. Share the temporary password securely and ask them to change it after signing in at /admin/login.`,
  };
}

export async function updateStaff(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireStaff("users.manage");
  const parsed = parseForm(staffUpdateSchema, fd);
  if (parsed.state) return parsed.state;
  const role = parsed.data.role as StaffRole;
  const target = await db.staff.findUnique({ where: { id } });
  if (!target) return { error: "Account not found." };
  if (target.role === "ADMIN" && role !== "ADMIN") {
    if (id === me.id) return { error: "You can't remove your own admin access. Ask another admin to do it." };
    if (await wouldRemoveLastAdmin(id)) return { error: "There must be at least one active admin." };
  }
  await db.staff.update({ where: { id }, data: { name: parsed.data.name, role } });
  revalidatePath("/admin/users");
  return { ok: true, message: "Saved." };
}

export async function setStaffActive(id: string, fd: FormData): Promise<void> {
  const me = await requireStaff("users.manage");
  const active = fd.get("active") === "true";
  if (!active && (id === me.id || (await wouldRemoveLastAdmin(id)))) return;
  // Deactivating bumps sessionVersion so they're signed out immediately.
  await db.staff.update({ where: { id }, data: { active, ...(active ? {} : { sessionVersion: { increment: 1 } }) } });
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
}

export async function resetStaffPassword(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireStaff("users.manage");
  const parsed = parseForm(passwordResetSchema, fd);
  if (parsed.state) return parsed.state;
  const updated = await db.staff.update({
    where: { id },
    data: { passwordHash: await hashPassword(parsed.data.password), sessionVersion: { increment: 1 } },
  });
  if (id === me.id) await startSession("staff", updated.id, updated.sessionVersion);
  return { ok: true, message: "Password reset. They've been signed out of any open sessions." };
}

/** Any staff member can change their own password. */
export async function changeOwnPassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireStaff();
  const parsed = parseForm(changePasswordSchema, fd);
  if (parsed.state) return parsed.state;
  const staff = await db.staff.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(parsed.data.currentPassword, staff.passwordHash)))
    return { error: "Please fix the highlighted fields.", fieldErrors: { currentPassword: "That isn't your current password" } };
  const updated = await db.staff.update({
    where: { id: me.id },
    data: { passwordHash: await hashPassword(parsed.data.password), sessionVersion: { increment: 1 } },
  });
  await startSession("staff", updated.id, updated.sessionVersion);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}
