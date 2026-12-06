import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/format";
import { ROLE_INFO, ROLES } from "@/lib/permissions";
import { resetStaffPassword, setStaffActive, updateStaff } from "@/actions/admin/users";
import { ActionForm, ConfirmSubmit, SelectField, SubmitButton, TextField } from "@/components/form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Manage staff member" };

export default async function StaffMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("users.manage");
  const { id } = await params;
  const s = await db.staff.findUnique({
    where: { id },
    include: { _count: { select: { assignedLeads: true, sales: true } } },
  });
  if (!s) notFound();
  const isMe = s.id === me.id;

  return (
    <>
      <Link href="/admin/users" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Staff & roles
      </Link>
      <PageHeader
        title={s.name}
        description={`${s.email} · ${s._count.assignedLeads} leads · ${s._count.sales} sales · last sign in ${s.lastLoginAt ? formatDateTime(s.lastLoginAt) : "never"}`}
      />
      <div className="grid max-w-4xl gap-6 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Details & role</h2>
          <ActionForm action={updateStaff.bind(null, s.id)} className="space-y-4">
            <TextField name="name" label="Name" defaultValue={s.name} required />
            <SelectField
              name="role"
              label="Role"
              options={ROLES.map((r) => ({ value: r, label: `${ROLE_INFO[r].label}: ${ROLE_INFO[r].description}` }))}
              defaultValue={s.role}
            />
            <SubmitButton>Save</SubmitButton>
          </ActionForm>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Reset password</h2>
          <ActionForm action={resetStaffPassword.bind(null, s.id)} className="space-y-4" resetOnSuccess>
            <TextField name="password" type="text" label="New temporary password" minLength={8} required autoComplete="off" />
            <SubmitButton className="btn btn-secondary">Reset password</SubmitButton>
          </ActionForm>
        </section>

        <section className="card p-5 md:col-span-2">
          <h2 className="mb-1 font-semibold">{s.active ? "Deactivate account" : "Reactivate account"}</h2>
          <p className="mb-3 text-sm text-slate-600">
            {s.active
              ? "They'll be signed out immediately and can't sign in again. Their leads and sales history are kept."
              : "This account is deactivated. Reactivating lets them sign in again."}
          </p>
          {isMe ? (
            <p className="text-sm text-slate-500">You can&apos;t deactivate your own account.</p>
          ) : (
            <form action={setStaffActive.bind(null, s.id)}>
              <input type="hidden" name="active" value={s.active ? "false" : "true"} />
              {s.active ? (
                <ConfirmSubmit message={`Deactivate ${s.name}?`} className="btn btn-danger btn-sm">
                  Deactivate
                </ConfirmSubmit>
              ) : (
                <SubmitButton className="btn btn-secondary btn-sm">Reactivate</SubmitButton>
              )}
            </form>
          )}
        </section>
      </div>
    </>
  );
}
