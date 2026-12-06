import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { readSession } from "./session";

export type CurrentCustomer = { id: string; name: string; email: string; phone: string };

/** The signed-in customer, or null. Cached per request. */
export const getCustomer = cache(async (): Promise<CurrentCustomer | null> => {
  const session = await readSession("customer");
  if (!session) return null;
  const customer = await db.customer.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true, phone: true, sessionVersion: true },
  });
  if (!customer || customer.sessionVersion !== session.sv) return null;
  return { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone };
});

/** Redirect to /login (and back afterwards) if no customer is signed in. */
export async function requireCustomer(returnTo: string): Promise<CurrentCustomer> {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return customer;
}
