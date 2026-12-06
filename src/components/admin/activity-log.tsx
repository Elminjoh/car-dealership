import type { ActivityKind } from "@prisma/client";
import { ArrowRightLeft, Mail, MessageSquareText, Phone, StickyNote, UserPlus } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { ACTIVITY_LABELS } from "@/lib/labels";

const ICONS: Record<ActivityKind, typeof Phone> = {
  CALL: Phone,
  EMAIL: Mail,
  SMS: MessageSquareText,
  NOTE: StickyNote,
  STATUS: ArrowRightLeft,
  ASSIGNMENT: UserPlus,
};

export type LogItem = { id: string; kind: ActivityKind; content: string; createdAt: Date; by?: string | null };

/** Timeline of calls, messages, notes and automatic status/assignment changes. */
export function ActivityLog({ items, empty }: { items: LogItem[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ol className="space-y-4">
      {items.map((a) => {
        const Icon = ICONS[a.kind];
        const system = a.kind === "STATUS" || a.kind === "ASSIGNMENT";
        return (
          <li key={a.id} className="flex gap-3">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${system ? "bg-slate-100 text-slate-500" : "bg-brand-50 text-brand-700"}`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{ACTIVITY_LABELS[a.kind]}</span>
                {a.by && ` · ${a.by}`} · {formatDateTime(a.createdAt)}
              </p>
              <p className={`mt-0.5 text-sm whitespace-pre-line ${system ? "text-slate-600" : "text-slate-900"}`}>{a.content}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
