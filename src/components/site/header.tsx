import Link from "next/link";
import { CarFront, Menu, UserRound } from "lucide-react";
import { getCustomer } from "@/lib/auth/customer";
import { customerLogout } from "@/actions/auth";

const NAV = [
  { href: "/cars", label: "Cars for sale" },
  { href: "/sell", label: "Sell your car" },
  { href: "/contact", label: "Contact" },
];

export async function SiteHeader({ name, phone }: { name: string; phone: string }) {
  const customer = await getCustomer();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600">
            <CarFront className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg">{name}</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="mr-2 text-sm font-semibold text-slate-200 hover:text-white">
            {phone}
          </a>
          {customer ? (
            <>
              <Link href="/account" className="btn btn-sm bg-white/10 text-white hover:bg-white/20">
                <UserRound className="h-4 w-4" aria-hidden /> My account
              </Link>
              <form action={customerLogout}>
                <button className="btn btn-sm text-slate-300 hover:text-white">Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-sm text-slate-200 hover:text-white">
                Sign in
              </Link>
              <Link href="/signup" className="btn btn-sm btn-primary">
                Create account
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu: <details> works without JavaScript */}
        <details className="group relative md:hidden">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-white/10 [&::-webkit-details-marker]:hidden">
            <Menu className="h-6 w-6" aria-hidden />
            <span className="sr-only">Menu</span>
          </summary>
          <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-slate-100">
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-slate-100" />
            {customer ? (
              <>
                <Link href="/account" className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-slate-100">
                  My account
                </Link>
                <form action={customerLogout}>
                  <button className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-600 hover:bg-slate-100">
                    Sign out
                  </button>
                </form>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 p-1">
                <Link href="/login" className="btn btn-secondary btn-sm">
                  Sign in
                </Link>
                <Link href="/signup" className="btn btn-primary btn-sm">
                  Sign up
                </Link>
              </div>
            )}
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="mt-1 block rounded-lg px-3 py-2.5 text-sm font-semibold text-brand-700">
              Call {phone}
            </a>
          </div>
        </details>
      </div>
    </header>
  );
}
