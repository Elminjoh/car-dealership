import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Eye } from "lucide-react";
import { enterPreview } from "@/actions/preview";
import { PREVIEW_COOKIE, hasPreviewAccess, previewEnabled } from "@/lib/preview";
import { getSettings } from "@/lib/settings";
import { safeNext } from "@/lib/urls";
import { ActionForm, SubmitButton, TextField } from "@/components/form";

export const metadata: Metadata = { title: "Private preview", robots: { index: false, follow: false } };

export default async function PreviewAccessPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const raw = (await searchParams).next;
  const next = safeNext(raw, "/preview");
  if (!previewEnabled()) redirect(safeNext(raw, "/"));
  if (hasPreviewAccess((await cookies()).get(PREVIEW_COOKIE)?.value)) redirect(next);
  const settings = await getSettings();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-900 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600">
            <Eye className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="text-xl font-bold">{settings.dealershipName}</h1>
          <p className="mt-1 text-sm text-slate-400">Private preview of the new website</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-2xl">
          <ActionForm action={enterPreview}>
            <input type="hidden" name="next" value={next} />
            <TextField
              name="code"
              label="Access code"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              autoFocus
            />
            <SubmitButton className="btn btn-primary btn-lg w-full">View the preview</SubmitButton>
          </ActionForm>
          <p className="mt-5 text-center text-xs text-slate-500">
            This site isn&apos;t public yet. The access code is in the message you were sent with this link.
          </p>
        </div>
      </div>
    </main>
  );
}
