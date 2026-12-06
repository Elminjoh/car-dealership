"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Car,
  ExternalLink,
  HandCoins,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PoundSterling,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";

const ICONS = {
  dashboard: LayoutDashboard,
  inventory: Car,
  leads: Inbox,
  sell: HandCoins,
  sales: PoundSterling,
  customers: Users,
  content: Megaphone,
  users: ShieldCheck,
  settings: Settings,
};

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; mobileTab?: boolean };

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-semibold text-white">{item.badge}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SidebarBody({
  items,
  dealershipName,
  staff,
  logout,
  onNavigate,
}: {
  items: NavItem[];
  dealershipName: string;
  staff: { name: string; roleLabel: string };
  logout: () => Promise<void>;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-4 py-5">
        <p className="font-bold text-white">{dealershipName}</p>
        <p className="text-xs text-slate-400">Admin panel</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3" aria-label="Admin">
        <NavLinks items={items} onNavigate={onNavigate} />
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          <ExternalLink className="h-4 w-4" aria-hidden /> View website
        </Link>
        <Link
          href="/admin/profile"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <UserRound className="h-4 w-4" aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            {staff.name} <span className="text-slate-500">· {staff.roleLabel}</span>
          </span>
        </Link>
        <form action={logout}>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

/** Desktop sidebar, mobile top bar + drawer, and a bottom tab bar for phones. */
export function AdminNav(props: {
  items: NavItem[];
  dealershipName: string;
  staff: { name: string; roleLabel: string };
  logout: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const tabs = props.items.filter((i) => i.mobileTab).slice(0, 4);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-slate-900 lg:block">
        <SidebarBody {...props} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-slate-900 px-4 text-white lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="-ml-2 rounded-lg p-2 hover:bg-white/10" aria-label="Open menu">
          <Menu className="h-6 w-6" />
        </button>
        <p className="font-semibold">{props.dealershipName}</p>
        <span className="w-10" />
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-slate-900 shadow-xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody {...props} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      {tabs.length > 1 && (
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
          aria-label="Quick navigation"
        >
          {tabs.map((t) => {
            const Icon = ICONS[t.icon];
            const active = isActive(pathname, t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-brand-700" : "text-slate-500"}`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {t.label.split(" ")[0]}
                {t.badge ? (
                  <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                    {t.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
