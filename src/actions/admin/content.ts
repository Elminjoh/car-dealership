"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { checkbox, parseForm, type FormState } from "@/lib/form";
import { slugify } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { deleteUpload, saveUpload, UploadError } from "@/lib/storage";
import { homepageSchema, promotionSchema } from "@/lib/validation";

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "offer";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? root : `${root}-${n}`;
    const clash = await db.promotion.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) } });
    if (!clash) return slug;
  }
}

function revalidateContent(slug?: string) {
  revalidatePath("/");
  revalidatePath("/admin/content");
  if (slug) revalidatePath(`/promotions/${slug}`);
}

export async function savePromotion(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("content.manage");
  const parsed = parseForm(promotionSchema, fd, {
    active: checkbox(fd, "active"),
    showOnHomepage: checkbox(fd, "showOnHomepage"),
  });
  if (parsed.state) return parsed.state;
  const d = parsed.data;
  if (d.startsAt && d.endsAt && d.endsAt < d.startsAt)
    return { error: "The end date is before the start date.", fieldErrors: { endsAt: "Must be after the start date" } };

  const existing = id ? await db.promotion.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "This promotion no longer exists." };

  let imageKey: string | null | undefined = undefined;
  const image = fd.get("image");
  try {
    if (image && typeof image === "object" && image.size > 0) imageKey = await saveUpload(image, "promotions");
    else if (checkbox(fd, "removeImage")) imageKey = null;
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const data = {
    title: d.title,
    slug: await uniqueSlug(d.slug || d.title, id ?? undefined),
    summary: d.summary,
    body: d.body,
    ctaLabel: d.ctaLabel ?? null,
    ctaUrl: d.ctaUrl ?? null,
    active: d.active,
    showOnHomepage: d.showOnHomepage,
    startsAt: d.startsAt ?? null,
    endsAt: d.endsAt ?? null,
    ...(imageKey !== undefined ? { imageKey } : {}),
  };

  if (existing) {
    await db.promotion.update({ where: { id: existing.id }, data });
    if (imageKey !== undefined && existing.imageKey) await deleteUpload(existing.imageKey);
    revalidateContent(data.slug);
    if (existing.slug !== data.slug) revalidatePath(`/promotions/${existing.slug}`);
    return { ok: true, message: "Promotion saved." };
  }
  await db.promotion.create({ data });
  revalidateContent(data.slug);
  redirect("/admin/content?saved=1");
}

export async function deletePromotion(fd: FormData): Promise<void> {
  await requireStaff("content.manage");
  const id = String(fd.get("id") ?? "");
  const promo = await db.promotion.findUnique({ where: { id } });
  if (promo) {
    await db.promotion.delete({ where: { id } });
    await deleteUpload(promo.imageKey);
    revalidateContent(promo.slug);
  }
  redirect("/admin/content");
}

export async function updateHomepage(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("content.manage");
  const parsed = parseForm(homepageSchema, fd);
  if (parsed.state) return parsed.state;
  await getSettings();
  await db.siteSettings.update({ where: { id: 1 }, data: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Homepage updated." };
}
