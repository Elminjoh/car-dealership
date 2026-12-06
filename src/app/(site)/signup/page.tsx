import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { customerSignup } from "@/actions/auth";
import { getCustomer } from "@/lib/auth/customer";
import { safeNext } from "@/lib/urls";
import { ActionForm, SubmitButton, TextField } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);

  return (
    <AuthCard
      title="Create your account"
      subtitle="It's free. Book viewings and test drives, ask about cars, and sell your car to us, all in one place."
    >
      <ActionForm action={customerSignup}>
        <input type="hidden" name="next" value={next} />
        <TextField name="name" label="Full name" autoComplete="name" required />
        <TextField name="email" type="email" label="Email" autoComplete="email" required />
        <TextField
          name="phone"
          type="tel"
          label="Mobile number"
          autoComplete="tel"
          required
          hint="So we can confirm your appointments."
        />
        <TextField
          name="password"
          type="password"
          label="Password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
        />
        <TextField name="confirmPassword" type="password" label="Confirm password" autoComplete="new-password" required />
        <SubmitButton className="btn btn-primary btn-lg w-full">Create account</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
