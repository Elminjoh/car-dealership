"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { endSession, startSession } from "@/lib/auth/session";
import { getCustomer } from "@/lib/auth/customer";
import { parseForm, type FormState } from "@/lib/form";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/urls";
import { changePasswordSchema, loginSchema, profileSchema, signupSchema } from "@/lib/validation";

const TOO_MANY = { error: "Too many attempts. Please wait a few minutes and try again." };
const BAD_LOGIN = { error: "Incorrect email or password." };

// ─── Customers (public sign-up on /signup, sign-in on /login) ────────────────

export async function customerSignup(_: FormState, fd: FormData): Promise<FormState> {
  if (!rateLimit(`signup:${await clientIp()}`, 10, 60 * 60_000)) return TOO_MANY;
  const parsed = parseForm(signupSchema, fd);
  if (parsed.state) return parsed.state;
  const { name, email, phone, password } = parsed.data;

  if (await db.customer.findUnique({ where: { email }, select: { id: true } })) {
    return {
      error: "An account with this email already exists.",
      fieldErrors: { email: "Already registered. Try signing in instead." },
    };
  }
  const customer = await db.customer.create({
    data: { name, email, phone, passwordHash: await hashPassword(password) },
  });
  await startSession("customer", customer.id, customer.sessionVersion);
  redirect(safeNext(fd.get("next")));
}

export async function customerLogin(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = parseForm(loginSchema, fd);
  if (parsed.state) return parsed.state;
  const { email, password } = parsed.data;
  if (!rateLimit(`login:c:${await clientIp()}:${email}`, 8, 15 * 60_000)) return TOO_MANY;

  const customer = await db.customer.findUnique({ where: { email } });
  if (!customer) {
    await burnPasswordCheck(password);
    return BAD_LOGIN;
  }
  if (!(await verifyPassword(password, customer.passwordHash))) return BAD_LOGIN;
  await startSession("customer", customer.id, customer.sessionVersion);
  redirect(safeNext(fd.get("next")));
}

export async function customerLogout(): Promise<void> {
  await endSession("customer");
  redirect("/");
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Please sign in again." };
  const parsed = parseForm(profileSchema, fd);
  if (parsed.state) return parsed.state;
  await db.customer.update({ where: { id: customer.id }, data: parsed.data });
  return { ok: true, message: "Your details have been updated." };
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const current = await getCustomer();
  if (!current) return { error: "Please sign in again." };
  const parsed = parseForm(changePasswordSchema, fd);
  if (parsed.state) return parsed.state;
  const customer = await db.customer.findUniqueOrThrow({ where: { id: current.id } });
  if (!(await verifyPassword(parsed.data.currentPassword, customer.passwordHash))) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { currentPassword: "That isn't your current password" } };
  }
  // Bumping sessionVersion signs out every other device.
  const updated = await db.customer.update({
    where: { id: customer.id },
    data: { passwordHash: await hashPassword(parsed.data.password), sessionVersion: { increment: 1 } },
  });
  await startSession("customer", updated.id, updated.sessionVersion);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}

// ─── Staff (accounts created by an admin; sign-in on /admin/login) ───────────

export async function staffLogin(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = parseForm(loginSchema, fd);
  if (parsed.state) return parsed.state;
  const { email, password } = parsed.data;
  if (!rateLimit(`login:s:${await clientIp()}:${email}`, 5, 15 * 60_000)) return TOO_MANY;

  const staff = await db.staff.findUnique({ where: { email } });
  if (!staff) {
    await burnPasswordCheck(password);
    return BAD_LOGIN;
  }
  if (!(await verifyPassword(password, staff.passwordHash))) return BAD_LOGIN;
  if (!staff.active) return { error: "This account has been deactivated. Please contact an administrator." };

  await db.staff.update({ where: { id: staff.id }, data: { lastLoginAt: new Date() } });
  await startSession("staff", staff.id, staff.sessionVersion);
  redirect(safeNext(fd.get("next"), "/admin"));
}

export async function staffLogout(): Promise<void> {
  await endSession("staff");
  redirect("/admin/login");
}
