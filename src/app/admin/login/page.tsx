import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { staffLogin } from "@/actions/auth";
import { getStaff } from "@/lib/auth/staff";
import { getSettings } from "@/lib/settings";
import { ActionForm, SubmitButton, TextField } from "@/components/form";
import { DemoLogins } from "@/components/preview";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

/**
 * Staff-only sign in. Deliberately separate from the customer /login page:
 * different cookie, no sign-up link (accounts are created by an admin).
 */
export default async function StaffLoginPage() {
  if (await getStaff()) redirect("/admin");
  const settings = await getSettings();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-900 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600">
            <LockKeyhole className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="text-xl font-bold">{settings.dealershipName} admin</h1>
          <p className="mt-1 text-sm text-slate-400">Staff sign in</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-2xl">
          <ActionForm action={staffLogin}>
            <TextField name="email" type="email" label="Work email" autoComplete="username" required />
            <TextField name="password" type="password" label="Password" autoComplete="current-password" required />
            <SubmitButton className="btn btn-primary btn-lg w-full">Sign in</SubmitButton>
          </ActionForm>
          <p className="mt-5 text-center text-xs text-slate-500">
            Staff accounts are created by an administrator. Forgotten your password? Ask an admin to reset it.
          </p>
        </div>
        <DemoLogins kind="staff" dark />
        <p className="mt-6 text-center text-sm text-slate-400">
          Not staff?{" "}
          <Link href="/login" className="font-medium text-white hover:underline">
            Customer sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
