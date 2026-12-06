import Link from "next/link";
import { Eye, KeyRound } from "lucide-react";
import { db } from "@/lib/db";
import { DEMO_ACCOUNTS, previewEnabled } from "@/lib/preview";
import { cx } from "@/components/ui";

/** Floating pill linking to the client guide. Renders nothing outside preview mode. */
export function PreviewBadge({ className }: { className?: string }) {
  if (!previewEnabled()) return null;
  return (
    <Link
      href="/preview"
      className={cx(
        "fixed right-4 z-40 flex items-center gap-2 rounded-full bg-amber-400 px-3.5 py-2 text-sm font-semibold text-amber-950 shadow-lg ring-1 ring-amber-500/50 hover:bg-amber-300 print:hidden",
        className ?? "bottom-4",
      )}
    >
      <Eye className="h-4 w-4" aria-hidden />
      Preview<span className="hidden sm:inline">· guide &amp; logins</span>
    </Link>
  );
}

/**
 * Demo sign-in details for the login pages, preview mode only. Only lists
 * accounts that still exist, so it never advertises a login that won't work.
 */
export async function DemoLogins({ kind, dark = false }: { kind: "staff" | "customer"; dark?: boolean }) {
  if (!previewEnabled()) return null;
  const accounts = DEMO_ACCOUNTS[kind];
  const emails = accounts.map((a) => a.email);
  const existing =
    kind === "staff"
      ? await db.staff.findMany({ where: { email: { in: emails }, active: true }, select: { email: true } })
      : await db.customer.findMany({ where: { email: { in: emails } }, select: { email: true } });
  const shown = accounts.filter((a) => existing.some((e) => e.email === a.email));
  if (shown.length === 0) return null;

  return (
    <div
      className={cx(
        "mt-5 rounded-xl border border-dashed p-4 text-sm",
        dark ? "border-amber-400/60 bg-amber-400/10 text-amber-50" : "border-amber-300 bg-amber-50 text-amber-950",
      )}
    >
      <p className="mb-2 flex items-center gap-2 font-semibold">
        <KeyRound className="h-4 w-4" aria-hidden /> Preview demo {shown.length > 1 ? "logins" : "login"}
      </p>
      <ul className="space-y-1.5">
        {shown.map((a) => (
          <li key={a.email}>
            <span className="font-medium">{a.role}:</span>{" "}
            <span className="font-mono text-[13px] break-all select-all">{a.email}</span>
            {" / "}
            <span className="font-mono text-[13px] select-all">{a.password}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
