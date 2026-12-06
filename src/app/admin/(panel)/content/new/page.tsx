import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth/staff";
import { savePromotion } from "@/actions/admin/content";
import { PageHeader } from "@/components/ui";
import { PromotionForm } from "../promotion-form";

export const metadata = { title: "New promotion" };

export default async function NewPromotionPage() {
  await requireStaff("content.manage");
  return (
    <>
      <Link href="/admin/content" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Website content
      </Link>
      <PageHeader title="New promotion" />
      <PromotionForm action={savePromotion.bind(null, null)} />
    </>
  );
}
