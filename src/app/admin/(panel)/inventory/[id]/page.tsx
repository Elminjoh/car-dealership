import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, Star, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { can } from "@/lib/permissions";
import { formatAppointment, formatDateTime, formatPrice, vehicleTitle } from "@/lib/format";
import { LEAD_STATUS_LABELS, LEAD_TYPE_LABELS, optionsOf, VEHICLE_STATUS_LABELS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import {
  addVehiclePhotos,
  deleteVehicle,
  photoAction,
  removeVehicleVideo,
  updatePricing,
  updateVehicle,
} from "@/actions/admin/inventory";
import { ActionForm, ConfirmSubmit, SelectField, SubmitButton, TextField } from "@/components/form";
import { ImageInput } from "@/components/image-input";
import { PageHeader, StatusBadge } from "@/components/ui";
import { VehicleForm } from "../vehicle-form";

export const metadata = { title: "Edit vehicle" };

export default async function EditVehiclePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const staff = await requireStaff("inventory.view");
  const { id } = await params;
  const { created } = await searchParams;
  const vehicle = await db.vehicle.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      features: true,
      leads: { orderBy: { createdAt: "desc" }, take: 10 },
      sales: { orderBy: { soldAt: "desc" }, take: 1 },
    },
  });
  if (!vehicle) notFound();

  const canManage = can(staff.role, "inventory.manage");
  const canPrice = can(staff.role, "inventory.pricing");
  const canLeads = can(staff.role, "leads.manage");

  return (
    <>
      <Link href="/admin/inventory" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Inventory
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {vehicleTitle(vehicle)} <StatusBadge status={vehicle.status} label={VEHICLE_STATUS_LABELS[vehicle.status]} />
          </span>
        }
        description={`${vehicle.variant ?? ""}${vehicle.registration ? ` · ${vehicle.registration}` : ""} · ${formatPrice(vehicle.price)}`}
        actions={
          <>
            <Link href={`/cars/${vehicle.id}`} target="_blank" className="btn btn-secondary">
              <ExternalLink className="h-4 w-4" aria-hidden /> View on site
            </Link>
            {can(staff.role, "sales.manage") && vehicle.status !== "SOLD" && (
              <Link href={`/admin/sales/new?vehicleId=${vehicle.id}`} className="btn btn-secondary">
                Record sale
              </Link>
            )}
          </>
        }
      />

      {created && (
        <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Vehicle added and live on the website{vehicle.status === "SOLD" ? " (hidden because it's marked Sold)" : ""}.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          {canManage && (
            <section className="card space-y-4 p-5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold">Photos ({vehicle.images.length})</h2>
                <p className="text-xs text-slate-500">The first photo is the cover.</p>
              </div>
              {vehicle.images.length > 0 && (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {vehicle.images.map((img, i) => (
                    <li key={img.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="relative">
                        <img src={mediaUrl(img.key)} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
                        {i === 0 && (
                          <span className="absolute top-2 left-2 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                            Cover
                          </span>
                        )}
                      </div>
                      <form action={photoAction} className="flex items-center justify-between gap-1 p-1.5">
                        <input type="hidden" name="imageId" value={img.id} />
                        <div className="flex">
                          <button name="op" value="left" disabled={i === 0} className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30" aria-label="Move earlier">
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            name="op"
                            value="right"
                            disabled={i === vehicle.images.length - 1}
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                            aria-label="Move later"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                          {i > 0 && (
                            <button name="op" value="cover" className="rounded p-1.5 text-slate-600 hover:bg-slate-100" aria-label="Make cover photo" title="Make cover">
                              <Star className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <ConfirmSubmit name="op" value="delete" message="Delete this photo?" className="rounded p-1.5 text-red-600 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" aria-label="Delete photo" />
                        </ConfirmSubmit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
              <ActionForm action={addVehiclePhotos.bind(null, vehicle.id)} className="space-y-3" resetOnSuccess>
                <ImageInput name="photos" label="Add photos" />
                <SubmitButton className="btn btn-secondary">Upload photos</SubmitButton>
              </ActionForm>
              {vehicle.videoKey && (
                <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
                  <span>An uploaded video is attached.</span>
                  <form action={removeVehicleVideo}>
                    <input type="hidden" name="id" value={vehicle.id} />
                    <ConfirmSubmit message="Remove the uploaded video?">Remove video</ConfirmSubmit>
                  </form>
                </div>
              )}
            </section>
          )}

          {canManage ? (
            <VehicleForm
              action={updateVehicle.bind(null, vehicle.id)}
              vehicle={vehicle}
              features={vehicle.features.map((f) => f.name)}
              submitLabel="Save changes"
            />
          ) : canPrice ? (
            <section className="card p-5">
              <h2 className="mb-1 font-semibold">Price & status</h2>
              <p className="mb-4 text-sm text-slate-500">Your role can update pricing and availability. Ask an editor to change the listing details.</p>
              <ActionForm action={updatePricing.bind(null, vehicle.id)} className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <TextField name="price" label="Price (£)" defaultValue={vehicle.price} inputMode="numeric" required />
                <SelectField name="status" label="Status" options={optionsOf(VEHICLE_STATUS_LABELS)} defaultValue={vehicle.status} />
                <SubmitButton>Save</SubmitButton>
              </ActionForm>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          {canLeads && (
            <section className="card p-5">
              <h2 className="mb-3 font-semibold">Leads for this car</h2>
              {vehicle.leads.length === 0 ? (
                <p className="text-sm text-slate-500">No enquiries yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {vehicle.leads.map((l) => (
                    <li key={l.id}>
                      <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-2 py-2 text-sm hover:bg-slate-50">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{l.name}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {LEAD_TYPE_LABELS[l.type]} ·{" "}
                            {l.appointmentDate ? formatAppointment(l.appointmentDate, l.appointmentTime) : formatDateTime(l.createdAt)}
                          </span>
                        </span>
                        <StatusBadge status={l.status} label={LEAD_STATUS_LABELS[l.status]} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {vehicle.sales[0] && (
            <section className="card p-5 text-sm">
              <h2 className="mb-2 font-semibold">Sold</h2>
              <p>
                {formatPrice(vehicle.sales[0].price)} to {vehicle.sales[0].buyerName}
              </p>
              <Link href={`/admin/sales?q=${vehicle.sales[0].id}`} className="mt-1 inline-block text-brand-700 hover:underline">
                View sale
              </Link>
            </section>
          )}

          {can(staff.role, "inventory.delete") && (
            <section className="card border-red-200 p-5">
              <h2 className="mb-1 font-semibold text-red-700">Delete vehicle</h2>
              <p className="mb-3 text-sm text-slate-600">
                Removes the listing and its photos. Leads and sales history are kept. Usually it&apos;s better to mark it Sold.
              </p>
              <form action={deleteVehicle}>
                <input type="hidden" name="id" value={vehicle.id} />
                <ConfirmSubmit message={`Permanently delete ${vehicleTitle(vehicle)}?`} className="btn btn-danger btn-sm">
                  <Trash2 className="h-4 w-4" aria-hidden /> Delete vehicle
                </ConfirmSubmit>
              </form>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
