import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { customerLogin } from "@/actions/auth";
import { getCustomer } from "@/lib/auth/customer";
import { safeNext } from "@/lib/urls";
import { ActionForm, SubmitButton, TextField } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";
import { DemoLogins } from "@/components/preview";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to manage your viewings, test drives and car sale requests.">
      <ActionForm action={customerLogin}>
        <input type="hidden" name="next" value={next} />
        <TextField name="email" type="email" label="Email" autoComplete="email" required />
        <TextField name="password" type="password" label="Password" autoComplete="current-password" required />
        <SubmitButton className="btn btn-primary btn-lg w-full">Sign in</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
      <DemoLogins kind="customer" />
    </AuthCard>
  );
}

