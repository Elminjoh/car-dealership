import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth/staff";
import { createVehicle } from "@/actions/admin/inventory";
import { PageHeader } from "@/components/ui";
import { VehicleForm } from "../vehicle-form";

export const metadata = { title: "Add vehicle" };

export default async function NewVehiclePage() {
  await requireStaff("inventory.manage");
  return (
    <>
      <Link href="/admin/inventory" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Inventory
      </Link>
      <PageHeader title="Add vehicle" />
      <VehicleForm action={createVehicle} submitLabel="Add vehicle" />
    </>
  );
}
