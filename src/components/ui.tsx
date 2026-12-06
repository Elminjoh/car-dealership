import Link from "next/link";
import { Car } from "lucide-react";
import { mediaUrl } from "@/lib/media";

// Presentational building blocks (server-safe: no hooks).

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

type Tone = "slate" | "green" | "amber" | "red" | "blue" | "purple";
const TONES: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  blue: "bg-brand-50 text-brand-700 ring-brand-200",
  purple: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({ tone = "slate", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, Tone> = {
  AVAILABLE: "green",
  PENDING: "amber",
  SOLD: "slate",
  NEW: "blue",
  IN_CONTACT: "amber",
  CLOSED: "slate",
  REVIEWING: "amber",
  OFFER_MADE: "purple",
  ACCEPTED: "green",
  DECLINED: "red",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "slate"}>{label}</Badge>;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <Car className="h-10 w-10 text-slate-300" aria-hidden />
      <h3 className="mt-3 text-base font-semibold text-slate-900">{title}</h3>
      {children && <div className="mt-1 max-w-md text-sm text-slate-600">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-between gap-3" aria-label="Pagination">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className="btn btn-secondary">
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-slate-600">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} className="btn btn-secondary">
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** Vehicle/sell-request photo, or a neutral placeholder if there isn't one. */
export function Photo({ imageKey, alt, className }: { imageKey?: string | null; alt: string; className?: string }) {
  if (!imageKey) {
    return (
      <div className={cx("flex items-center justify-center bg-slate-100 text-slate-300", className)}>
        <Car className="h-1/3 w-1/3" aria-hidden />
      </div>
    );
  }
  return <img src={mediaUrl(imageKey)} alt={alt} loading="lazy" className={cx("object-cover", className)} />;
}

export function DescriptionList({ items }: { items: [React.ReactNode, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
      {items.map(([term, value], i) => (
        <div key={i} className="flex justify-between gap-4 border-b border-slate-100 py-2.5 text-sm">
          <dt className="text-slate-500">{term}</dt>
          <dd className="text-right font-medium text-slate-900">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
