import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Eye, LockKeyhole, Smartphone, Store, UserRound } from "lucide-react";
import { DEMO_ACCOUNTS, previewEnabled } from "@/lib/preview";
import { emailConfigured, smsConfigured } from "@/lib/notify";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Preview guide", robots: { index: false, follow: false } };

type Step = { title: string; body: string; href: string; cta: string };

const CUSTOMER_STEPS: Step[] = [
  {
    title: "Browse and search the stock",
    body: "Filter by make, budget, fuel, gearbox, body type and features like heated seats or Apple CarPlay.",
    href: "/cars",
    cta: "Browse cars",
  },
  {
    title: "Open a car",
    body: "Swipe through every photo and see the full spec, accident and service history, previous owners and number of keys.",
    href: "/cars",
    cta: "Pick a car",
  },
  {
    title: "Book a viewing or test drive",
    body: "On any car page, choose a day and a free time slot. Slots follow your opening hours, and times already booked for that car can't be chosen.",
    href: "/login",
    cta: "Sign in as a customer",
  },
  {
    title: "Sell a car to you",
    body: "Customers send their car's details, photos and asking price. Only you and your admins see these.",
    href: "/sell",
    cta: "Open the sell page",
  },
  {
    title: "Their account",
    body: "Customers see their upcoming appointments, can cancel them, and can see any offer you've made on a car they're selling.",
    href: "/account",
    cta: "Open My account",
  },
];

const OWNER_STEPS: Step[] = [
  {
    title: "Dashboard",
    body: "Cars in stock, new leads, today's appointments and sales over the last 12 months, all on one screen.",
    href: "/admin",
    cta: "Open the dashboard",
  },
  {
    title: "Inventory",
    body: "Add a car with photos and a video, switch it between Available, Pending and Sold in one tap, and export the stock list to a spreadsheet.",
    href: "/admin/inventory",
    cta: "Open inventory",
  },
  {
    title: "Leads",
    body: "Every booking, test drive and message in one list. Assign each one to a salesperson, log calls and texts, and mark it In contact or Closed.",
    href: "/admin/leads",
    cta: "Open leads",
  },
  {
    title: "Cars people want to sell you",
    body: "See the photos and asking price, make an offer, and call or email the seller from the page.",
    href: "/admin/sell-requests",
    cta: "Open sell requests",
  },
  {
    title: "Sales",
    body: "Record a sale (the car is marked Sold automatically), search past sales and export them for your accountant.",
    href: "/admin/sales",
    cta: "Open sales",
  },
  {
    title: "Staff and what they can do",
    body: "Add staff and choose their role. Sign in as the sales rep or editor to see what each role can and can't do.",
    href: "/admin/users",
    cta: "Open staff",
  },
  {
    title: "Your details and promotions",
    body: "Change your phone number, address and opening hours, and choose who gets email and text alerts. Promotions and the home page text are under Content.",
    href: "/admin/settings",
    cta: "Open settings",
  },
];

export default async function PreviewGuidePage() {
  if (!previewEnabled()) notFound();
  const settings = await getSettings();
  const alertsOn = emailConfigured() || smsConfigured();
  const placeholderName = settings.dealershipName === DEFAULT_SETTINGS.dealershipName;

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300">
          <Eye className="h-3.5 w-3.5" aria-hidden /> Private preview
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome to your new website</h1>
        <p className="mt-4 text-lg text-slate-600">
          {`This is a working preview of the new ${settings.dealershipName} website and the admin system behind it. `}
          It isn&apos;t public: only people with the access code can open it, and search engines are told to stay away.
        </p>
        <p className="mt-3 text-slate-600">
          The cars, customers and sales are made-up examples, so click anything and try everything. Nothing you do here affects the real
          business.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary btn-lg">
            Open the website <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/admin/login" className="btn btn-secondary btn-lg">
            <LockKeyhole className="h-4 w-4" aria-hidden /> Open the admin panel
          </Link>
        </div>
      </header>

      <section className="mt-12" aria-labelledby="logins">
        <h2 id="logins" className="text-xl font-bold tracking-tight">
          Demo logins
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Customers and staff sign in on separate pages. Customers can create their own account; staff accounts are only created by you.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <Store className="h-4 w-4 text-slate-500" aria-hidden /> Staff
              </h3>
              <Link href="/admin/login" className="text-sm font-medium text-brand-700 hover:underline">
                Staff sign-in page →
              </Link>
            </div>
            <LoginList accounts={DEMO_ACCOUNTS.staff} />
          </div>
          <div className="card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <UserRound className="h-4 w-4 text-slate-500" aria-hidden /> Customer
              </h3>
              <Link href="/login" className="text-sm font-medium text-brand-700 hover:underline">
                Customer sign-in page →
              </Link>
            </div>
            <LoginList accounts={DEMO_ACCOUNTS.customer} />
            <p className="mt-3 text-sm text-slate-600">
              Or{" "}
              <Link href="/signup" className="font-medium text-brand-700 hover:underline">
                create your own customer account
              </Link>{" "}
              and book a viewing, then sign in as staff to see it arrive.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2" aria-label="Things to try">
        <StepList title="What your customers can do" steps={CUSTOMER_STEPS} />
        <StepList title="What you and your staff can do" steps={OWNER_STEPS} />
      </section>

      <section className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
        <div className="card flex gap-4 p-5">
          <Smartphone className="h-6 w-6 shrink-0 text-brand-600" aria-hidden />
          <div>
            <h2 className="font-semibold">Try it on your phone</h2>
            <p className="mt-1 text-sm text-slate-600">
              Open the same link on your phone. The admin panel is built for checking stock, leads and appointments while you&apos;re on
              the forecourt.
            </p>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold">Good to know</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            <li>Anything you change is saved, so you can come back to it. The example data can be reset at any time.</li>
            {!alertsOn && (
              <li>Email and text alerts are switched off in the preview. On the live site, you and your customers get them.</li>
            )}
            <li>
              Still placeholders: {placeholderName ? `the name “${settings.dealershipName}”, ` : ""}the logo, the car photos, and the
              address, phone number and opening hours. You can change the contact details yourself under Settings.
            </li>
            <li>Spotted something you&apos;d like changed? Note the page and what you&apos;d like, and send it over.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function LoginList({ accounts }: { accounts: ReadonlyArray<{ role: string; email: string; password: string; note: string }> }) {
  return (
    <dl className="divide-y divide-slate-100">
      {accounts.map((a) => (
        <div key={a.email} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt>
            <span className="block text-sm font-medium text-slate-900">{a.role}</span>
            <span className="block text-xs text-slate-500">{a.note}</span>
          </dt>
          <dd className="font-mono text-[13px] text-slate-800">
            <span className="block break-all select-all">{a.email}</span>
            <span className="block select-all">{a.password}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function StepList({ title, steps }: { title: string; steps: Step[] }) {
  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className="card flex gap-4 p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
              {i + 1}
            </span>
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-0.5 text-sm text-slate-600">{s.body}</p>
              <Link href={s.href} className="mt-1.5 inline-block text-sm font-medium text-brand-700 hover:underline">
                {s.cta} →
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
