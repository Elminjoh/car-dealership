import { requireStaff } from "@/lib/auth/staff";
import { ROLE_INFO } from "@/lib/permissions";
import { changeOwnPassword } from "@/actions/admin/users";
import { ActionForm, SubmitButton, TextField } from "@/components/form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const me = await requireStaff();
  return (
    <>
      <PageHeader title="My profile" description={`${me.email} · ${ROLE_INFO[me.role].label}: ${ROLE_INFO[me.role].description}`} />
      <section className="card max-w-md p-5">
        <h2 className="mb-4 font-semibold">Change password</h2>
        <ActionForm action={changeOwnPassword} className="space-y-4" resetOnSuccess>
          <TextField name="currentPassword" type="password" label="Current password" autoComplete="current-password" required />
          <TextField name="password" type="password" label="New password" autoComplete="new-password" minLength={8} required />
          <TextField name="confirmPassword" type="password" label="Confirm new password" autoComplete="new-password" required />
          <SubmitButton>Change password</SubmitButton>
        </ActionForm>
      </section>
    </>
  );
}
