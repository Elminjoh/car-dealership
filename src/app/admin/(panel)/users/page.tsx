import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/format";
import { ROLE_INFO, ROLES } from "@/lib/permissions";
import { createStaff } from "@/actions/admin/users";
import { ActionForm, SelectField, SubmitButton, TextField } from "@/components/form";
import { Badge, PageHeader } from "@/components/ui";

export const metadata = { title: "Staff & roles" };

export default async function UsersPage() {
  const me = await requireStaff("users.manage");
  const staff = await db.staff.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });

  return (
    <>
      <PageHeader title="Staff & roles" description="Staff accounts sign in at /admin/login. Customers can't sign in here." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th className="hidden md:table-cell">Last sign in</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => (
                    <tr key={s.id} className={s.active ? "" : "opacity-60"}>
                      <td>
                        <p className="font-medium">
                          {s.name} {s.id === me.id && <span className="text-xs text-slate-500">(you)</span>}
                        </p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                      </td>
                      <td>
                        <Badge tone={s.role === "ADMIN" ? "purple" : s.role === "SALES" ? "blue" : "green"}>{ROLE_INFO[s.role].label}</Badge>
                        {!s.active && <Badge className="ml-1">Deactivated</Badge>}
                      </td>
                      <td className="hidden text-slate-500 md:table-cell">{s.lastLoginAt ? formatDateTime(s.lastLoginAt) : "Never"}</td>
                      <td className="text-right">
                        <Link href={`/admin/users/${s.id}`} className="btn btn-secondary btn-sm">
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">What each role can do</h2>
            <ul className="space-y-3">
              {ROLES.map((r) => (
                <li key={r} className="flex gap-3 text-sm">
                  <Badge tone={r === "ADMIN" ? "purple" : r === "SALES" ? "blue" : "green"} className="h-fit">
                    {ROLE_INFO[r].label}
                  </Badge>
                  <span className="text-slate-600">{ROLE_INFO[r].description}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="card h-fit p-5">
          <h2 className="mb-4 font-semibold">Add staff member</h2>
          <ActionForm action={createStaff} className="space-y-4" resetOnSuccess>
            <TextField name="name" label="Name" required />
            <TextField name="email" type="email" label="Work email" required autoComplete="off" />
            <SelectField name="role" label="Role" options={ROLES.map((r) => ({ value: r, label: ROLE_INFO[r].label }))} defaultValue="SALES" />
            <TextField
              name="password"
              type="text"
              label="Temporary password"
              required
              minLength={8}
              autoComplete="off"
              hint="At least 8 characters. They can change it from their profile."
            />
            <SubmitButton className="btn btn-primary w-full">Create account</SubmitButton>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
