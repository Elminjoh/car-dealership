import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Preview mode: set PREVIEW_PASSWORD to put the whole site behind an access-code
 * page (src/proxy.ts), hide it from search engines and show the client guide at
 * /preview. Leave it unset on the live site and none of this does anything.
 */

export const PREVIEW_COOKIE = "dealer_preview";
export const PREVIEW_MAX_AGE = 60 * 60 * 24 * 30;

export function previewPassword(): string | null {
  const p = process.env.PREVIEW_PASSWORD?.trim().toLowerCase();
  return p ? p : null;
}

export function previewEnabled(): boolean {
  return previewPassword() !== null;
}

/** Cookie value: an HMAC of the code, so it can't be forged and stops working when the code changes. */
export function previewToken(code: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters");
  return createHmac("sha256", secret).update(`preview:${code}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

/** Codes are case-insensitive and trimmed so they're easy to type on a phone. */
export function checkPreviewCode(input: string): boolean {
  const expected = previewPassword();
  if (!expected) return false;
  return safeEqual(previewToken(input.trim().toLowerCase()), previewToken(expected));
}

export function hasPreviewAccess(cookieValue: string | undefined): boolean {
  const code = previewPassword();
  if (!code) return true;
  return Boolean(cookieValue) && safeEqual(cookieValue!, previewToken(code));
}

/** The demo accounts prisma/seed.ts creates. Shown on the guide and login pages in preview mode only. */
export const DEMO_ACCOUNTS = {
  staff: [
    { role: "Owner / admin", email: "admin@example.com", password: "admin12345", note: "Everything, including staff accounts and settings" },
    { role: "Sales rep", email: "sales@example.com", password: "sales12345", note: "Leads, appointments, sales and prices" },
    { role: "Editor", email: "editor@example.com", password: "editor12345", note: "Car listings, photos and website content" },
  ],
  customer: [{ role: "Customer", email: "emma@example.com", password: "customer123", note: "Has bookings and a car-sale request" }],
} as const;
