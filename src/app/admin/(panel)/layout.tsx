import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/staff";
import { can, ROLE_INFO } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { staffLogout } from "@/actions/auth";
import { AdminNav, type NavItem } from "@/components/admin/nav";
import { PreviewBadge } from "@/components/preview";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const has = (p: Parameters<typeof can>[1]) => can(staff.role, p);

  const [settings, newLeads, newSellRequests] = await Promise.all([
    getSettings(),
    has("leads.manage") ? db.lead.count({ where: { status: "NEW" } }) : 0,
    has("sellRequests.manage") ? db.sellRequest.count({ where: { status: "NEW" } }) : 0,
  ]);

  const items: (NavItem & { show: boolean })[] = [
    { href: "/admin", label: "Dashboard", icon: "dashboard", show: true, mobileTab: true },
    { href: "/admin/inventory", label: "Inventory", icon: "inventory", show: has("inventory.view"), mobileTab: true },
    { href: "/admin/leads", label: "Leads", icon: "leads", badge: newLeads, show: has("leads.manage"), mobileTab: true },
    {
      href: "/admin/sell-requests",
      label: "Cars offered to us",
      icon: "sell",
      badge: newSellRequests,
      show: has("sellRequests.manage"),
    },
    { href: "/admin/sales", label: "Sales", icon: "sales", show: has("sales.manage"), mobileTab: true },
    { href: "/admin/customers", label: "Customers", icon: "customers", show: has("customers.view") },
    { href: "/admin/content", label: "Website content", icon: "content", show: has("content.manage"), mobileTab: true },
    { href: "/admin/users", label: "Staff & roles", icon: "users", show: has("users.manage") },
    { href: "/admin/settings", label: "Settings", icon: "settings", show: has("settings.manage") },
  ];

  return (
    <div className="min-h-dvh bg-slate-50">
      <AdminNav
        items={items.filter((i) => i.show)}
        dealershipName={settings.dealershipName}
        staff={{ name: staff.name, roleLabel: ROLE_INFO[staff.role].label }}
        logout={staffLogout}
      />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>
      {/* Sits above the phone tab bar */}
      <PreviewBadge className="bottom-20 lg:bottom-4" />
    </div>
  );
}
