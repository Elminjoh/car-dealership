import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { StaffRole } from "@prisma/client";
import { db } from "@/lib/db";
import { can, type Permission } from "@/lib/permissions";
import { readSession } from "./session";

export type CurrentStaff = { id: string; name: string; email: string; role: StaffRole };

/**
 * The signed-in staff member, or null. Re-checked against the database on
 * every request so deactivating someone or changing their role takes effect
 * immediately.
 */
export const getStaff = cache(async (): Promise<CurrentStaff | null> => {
  const session = await readSession("staff");
  if (!session) return null;
  const staff = await db.staff.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true, role: true, active: true, sessionVersion: true },
  });
  if (!staff || !staff.active || staff.sessionVersion !== session.sv) return null;
  return { id: staff.id, name: staff.name, email: staff.email, role: staff.role };
});

/**
 * Gate for every admin page, server action and export. Not signed in →
 * /admin/login. Signed in without the permission → dashboard with a notice.
 */
export async function requireStaff(permission: Permission = "dashboard.view"): Promise<CurrentStaff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (!can(staff.role, permission)) redirect("/admin?denied=1");
  return staff;
}

/** For route handlers (CSV exports, media): returns null instead of redirecting. */
export async function staffWith(permission: Permission): Promise<CurrentStaff | null> {
  const staff = await getStaff();
  return staff && can(staff.role, permission) ? staff : null;
}
