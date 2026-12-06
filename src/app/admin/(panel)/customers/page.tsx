import Link from "next/link";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { formatDate } from "@/lib/format";
import { first, textContains, type SearchParams } from "@/lib/vehicle-filters";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireStaff("customers.view");
  const q = first((await searchParams).q);
  const customers = await db.customer.findMany({
    where: q ? { OR: [{ name: textContains(q) }, { email: textContains(q) }, { phone: textContains(q) }] } : {},
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      _count: { select: { leads: true, sellRequests: true, purchases: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <>
      <PageHeader title="Customers" description="People who have created an account on the website." />
      <form method="get" className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Name, email or phone" className="input pl-9" aria-label="Search customers" />
        </div>
        <button className="btn btn-secondary">Search</button>
      </form>
      {customers.length === 0 ? (
        <EmptyState title="No customers found" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th className="text-right">Enquiries</th>
                  <th className="hidden text-right md:table-cell">Cars offered</th>
                  <th className="hidden text-right md:table-cell">Purchases</th>
                  <th className="hidden lg:table-cell">Joined</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}</td>
                    <td>
                      <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="block hover:text-brand-700">
                        {c.phone}
                      </a>
                      <a href={`mailto:${c.email}`} className="block text-xs text-slate-500 hover:text-brand-700">
                        {c.email}
                      </a>
                    </td>
                    <td className="text-right">
                      {c._count.leads > 0 ? (
                        <Link href={`/admin/leads?q=${encodeURIComponent(c.email)}`} className="text-brand-700 hover:underline">
                          {c._count.leads}
                        </Link>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="hidden text-right md:table-cell">{c._count.sellRequests}</td>
                    <td className="hidden text-right md:table-cell">{c._count.purchases}</td>
                    <td className="hidden whitespace-nowrap text-slate-500 lg:table-cell">{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
