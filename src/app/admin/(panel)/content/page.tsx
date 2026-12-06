import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { getSettings } from "@/lib/settings";
import { formatCalendarDate } from "@/lib/format";
import { updateHomepage } from "@/actions/admin/content";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { Badge, PageHeader } from "@/components/ui";

export const metadata = { title: "Website content" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireStaff("content.manage");
  const [settings, promotions] = await Promise.all([getSettings(), db.promotion.findMany({ orderBy: { createdAt: "desc" } })]);
  const { saved } = await searchParams;
  const now = new Date();

  return (
    <>
      <PageHeader title="Website content" description="Homepage text, promotions and landing pages." />
      {saved && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Promotion created.</p>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Promotions & landing pages</h2>
            <Link href="/admin/content/new" className="btn btn-primary btn-sm">
              <Plus className="h-4 w-4" aria-hidden /> New
            </Link>
          </div>
          {promotions.length === 0 ? (
            <p className="text-sm text-slate-500">No promotions yet. Create one to show a banner on the homepage with its own page.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {promotions.map((p) => {
                const expired = p.endsAt && p.endsAt < now;
                const scheduled = p.startsAt && p.startsAt > now;
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={`/admin/content/${p.id}`} className="font-medium hover:text-brand-700">
                        {p.title}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        /promotions/{p.slug}
                        {p.endsAt && ` · ends ${formatCalendarDate(p.endsAt)}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {!p.active ? (
                        <Badge>Inactive</Badge>
                      ) : expired ? (
                        <Badge tone="red">Ended</Badge>
                      ) : scheduled ? (
                        <Badge tone="amber">Scheduled</Badge>
                      ) : (
                        <Badge tone="green">Live</Badge>
                      )}
                      {p.active && !expired && !scheduled && (
                        <Link href={`/promotions/${p.slug}`} target="_blank" className="rounded p-1 text-slate-400 hover:text-slate-700" aria-label="View page">
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Homepage</h2>
          <ActionForm action={updateHomepage} className="space-y-4">
            <TextField name="heroTitle" label="Headline" defaultValue={settings.heroTitle} required />
            <TextAreaField name="heroSubtitle" label="Intro text" rows={2} defaultValue={settings.heroSubtitle} />
            <TextAreaField
              name="aboutText"
              label="About us"
              rows={5}
              defaultValue={settings.aboutText}
              hint="Shown in the 'Why buy from us' section. Blank line between paragraphs."
            />
            <SubmitButton>Save homepage</SubmitButton>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
