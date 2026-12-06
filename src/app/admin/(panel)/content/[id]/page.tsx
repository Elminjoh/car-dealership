import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { deletePromotion, savePromotion } from "@/actions/admin/content";
import { ConfirmSubmit } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { PromotionForm } from "../promotion-form";

export const metadata = { title: "Edit promotion" };

export default async function EditPromotionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("content.manage");
  const promo = await db.promotion.findUnique({ where: { id: (await params).id } });
  if (!promo) notFound();
  return (
    <>
      <Link href="/admin/content" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Website content
      </Link>
      <PageHeader
        title={promo.title}
        actions={
          <form action={deletePromotion}>
            <input type="hidden" name="id" value={promo.id} />
            <ConfirmSubmit message="Delete this promotion?" className="btn btn-danger-outline">
              <Trash2 className="h-4 w-4" aria-hidden /> Delete
            </ConfirmSubmit>
          </form>
        }
      />
      <PromotionForm action={savePromotion.bind(null, promo.id)} promo={promo} />
    </>
  );
}
