import type { StaffRole } from "@prisma/client";

/**
 * Role-based access for the admin panel. This is the ONE place to change who
 * can do what — every admin page, server action and CSV export checks it.
 *
 *   ADMIN  – the owner / managers: full access.
 *   SALES  – sales reps: leads, customers, sales, and vehicle price/status.
 *   EDITOR – listings & website: add/edit vehicles and photos, promotions and
 *            homepage text.
 */
export const PERMISSIONS = {
  "dashboard.view": ["ADMIN", "SALES", "EDITOR"],

  "inventory.view": ["ADMIN", "SALES", "EDITOR"],
  /** Add vehicles and edit every field, photos and videos. */
  "inventory.manage": ["ADMIN", "EDITOR"],
  /** Change price and Available / Pending / Sold status only. */
  "inventory.pricing": ["ADMIN", "SALES", "EDITOR"],
  "inventory.delete": ["ADMIN"],

  "leads.manage": ["ADMIN", "SALES"],
  "customers.view": ["ADMIN", "SALES"],

  "sales.manage": ["ADMIN", "SALES"],
  "sales.delete": ["ADMIN"],

  /** Sell-my-car submissions: owner/admins only. */
  "sellRequests.manage": ["ADMIN"],

  /** Promotions, landing pages and homepage text. */
  "content.manage": ["ADMIN", "EDITOR"],
  /** Dealership details, opening hours and notification settings. */
  "settings.manage": ["ADMIN"],
  "users.manage": ["ADMIN"],
} as const satisfies Record<string, readonly StaffRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: StaffRole, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly StaffRole[]).includes(role);
}

export const ROLE_INFO: Record<StaffRole, { label: string; description: string }> = {
  ADMIN: {
    label: "Admin",
    description: "Full access: staff accounts, settings, sell-my-car requests and everything else.",
  },
  SALES: {
    label: "Sales",
    description: "Leads, customers and sales, plus vehicle price and status.",
  },
  EDITOR: {
    label: "Editor",
    description: "Vehicle listings and photos, promotions and homepage content.",
  },
};

export const ROLES = Object.keys(ROLE_INFO) as StaffRole[];
