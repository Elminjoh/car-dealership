"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { VehicleStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { checkbox, parseForm, uploadedFiles, type FormState } from "@/lib/form";
import { VEHICLE_STATUS_LABELS } from "@/lib/labels";
import { deleteUpload, saveImages, saveUpload, UploadError } from "@/lib/storage";
import { pricingSchema, vehicleSchema } from "@/lib/validation";

function revalidateVehicle(id?: string) {
  revalidatePath("/admin", "layout");
  revalidatePath("/cars");
  revalidatePath("/");
  if (id) revalidatePath(`/cars/${id}`);
}

/** Ticked common features + free-text extras ("Heated steering wheel, Tow bar"). */
function readFeatures(fd: FormData): string[] {
  const ticked = fd.getAll("feature").map(String);
  const extra = String(fd.get("extraFeatures") ?? "").split(/[,\n]/);
  const all = [...ticked, ...extra].map((f) => f.trim().slice(0, 60)).filter(Boolean);
  return [...new Set(all)].slice(0, 80);
}

function soldAtFor(status: VehicleStatus, previous?: { status: VehicleStatus; soldAt: Date | null }) {
  if (status !== "SOLD") return null;
  return previous?.status === "SOLD" ? previous.soldAt : new Date();
}

function parseVehicle(fd: FormData) {
  return parseForm(vehicleSchema, fd, {
    accidentFree: checkbox(fd, "accidentFree"),
    featured: checkbox(fd, "featured"),
  });
}

async function saveVideo(fd: FormData): Promise<string | undefined> {
  const video = fd.get("video");
  if (video && typeof video === "object" && video.size > 0) return saveUpload(video, "videos", "video");
  return undefined;
}

export async function createVehicle(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("inventory.manage");
  const parsed = parseVehicle(fd);
  if (parsed.state) return { ...parsed.state, error: `${parsed.state.error} Photos need to be re-selected.` };

  let imageKeys: string[] = [];
  let videoKey: string | undefined;
  try {
    imageKeys = await saveImages(uploadedFiles(fd, "photos"), "vehicles");
    videoKey = await saveVideo(fd);
  } catch (e) {
    await Promise.all(imageKeys.map(deleteUpload));
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const { status } = parsed.data;
  const vehicle = await db.vehicle.create({
    data: {
      ...parsed.data,
      soldAt: soldAtFor(status),
      videoKey,
      images: { create: imageKeys.map((key, position) => ({ key, position })) },
      features: { create: readFeatures(fd).map((name) => ({ name })) },
    },
  });
  revalidateVehicle();
  redirect(`/admin/inventory/${vehicle.id}?created=1`);
}

export async function updateVehicle(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("inventory.manage");
  const existing = await db.vehicle.findUnique({ where: { id } });
  if (!existing) return { error: "This vehicle no longer exists." };
  const parsed = parseVehicle(fd);
  if (parsed.state) return parsed.state;

  let videoKey: string | undefined;
  try {
    videoKey = await saveVideo(fd);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }

  const features = readFeatures(fd);
  await db.$transaction([
    db.vehicle.update({
      where: { id },
      data: {
        ...parsed.data,
        // Optional fields cleared in the form must be saved as empty.
        variant: parsed.data.variant ?? null,
        registration: parsed.data.registration ?? null,
        seats: parsed.data.seats ?? null,
        engineSize: parsed.data.engineSize ?? null,
        colour: parsed.data.colour ?? null,
        previousOwners: parsed.data.previousOwners ?? null,
        keys: parsed.data.keys ?? null,
        motExpiry: parsed.data.motExpiry ?? null,
        serviceHistory: parsed.data.serviceHistory ?? null,
        videoUrl: parsed.data.videoUrl ?? null,
        soldAt: soldAtFor(parsed.data.status, existing),
        ...(videoKey ? { videoKey } : {}),
      },
    }),
    db.vehicleFeature.deleteMany({ where: { vehicleId: id } }),
    db.vehicleFeature.createMany({ data: features.map((name) => ({ vehicleId: id, name })) }),
  ]);
  if (videoKey && existing.videoKey) await deleteUpload(existing.videoKey);

  revalidateVehicle(id);
  return { ok: true, message: "Vehicle saved." };
}

/** Sales reps: change price and status only. */
export async function updatePricing(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("inventory.pricing");
  const existing = await db.vehicle.findUnique({ where: { id } });
  if (!existing) return { error: "This vehicle no longer exists." };
  const parsed = parseForm(pricingSchema, fd);
  if (parsed.state) return parsed.state;
  await db.vehicle.update({
    where: { id },
    data: { ...parsed.data, soldAt: soldAtFor(parsed.data.status, existing) },
  });
  revalidateVehicle(id);
  return { ok: true, message: "Price and status saved." };
}

/** One-tap status toggle from the inventory list. */
export async function setVehicleStatus(fd: FormData): Promise<void> {
  await requireStaff("inventory.pricing");
  const id = String(fd.get("id") ?? "");
  const status = String(fd.get("status") ?? "") as VehicleStatus;
  if (!(status in VEHICLE_STATUS_LABELS)) return;
  const existing = await db.vehicle.findUnique({ where: { id } });
  if (!existing) return;
  await db.vehicle.update({ where: { id }, data: { status, soldAt: soldAtFor(status, existing) } });
  revalidateVehicle(id);
}

export async function deleteVehicle(fd: FormData): Promise<void> {
  await requireStaff("inventory.delete");
  const id = String(fd.get("id") ?? "");
  const vehicle = await db.vehicle.findUnique({ where: { id }, include: { images: true } });
  if (!vehicle) redirect("/admin/inventory");
  await db.vehicle.delete({ where: { id } });
  await Promise.all([...vehicle.images.map((i) => deleteUpload(i.key)), deleteUpload(vehicle.videoKey)]);
  revalidateVehicle(id);
  redirect("/admin/inventory?deleted=1");
}

// ─── Photos & video ──────────────────────────────────────────────────────────

export async function addVehiclePhotos(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("inventory.manage");
  const files = uploadedFiles(fd, "photos");
  if (!files.length) return { error: "Choose at least one photo." };
  const last = await db.vehicleImage.findFirst({ where: { vehicleId: id }, orderBy: { position: "desc" } });
  let keys: string[];
  try {
    keys = await saveImages(files, "vehicles");
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  const start = (last?.position ?? -1) + 1;
  await db.vehicleImage.createMany({ data: keys.map((key, i) => ({ vehicleId: id, key, position: start + i })) });
  revalidateVehicle(id);
  return { ok: true, message: `${keys.length} photo${keys.length === 1 ? "" : "s"} added.` };
}

async function reorder(vehicleId: string, ids: string[]) {
  await db.$transaction(ids.map((imgId, position) => db.vehicleImage.update({ where: { id: imgId }, data: { position } })));
}

/** Photo actions: cover / left / right / delete. */
export async function photoAction(fd: FormData): Promise<void> {
  await requireStaff("inventory.manage");
  const imageId = String(fd.get("imageId") ?? "");
  const op = String(fd.get("op") ?? "");
  const image = await db.vehicleImage.findUnique({ where: { id: imageId } });
  if (!image) return;
  const images = await db.vehicleImage.findMany({ where: { vehicleId: image.vehicleId }, orderBy: { position: "asc" } });
  const ids = images.map((i) => i.id);
  const idx = ids.indexOf(imageId);

  if (op === "delete") {
    await db.vehicleImage.delete({ where: { id: imageId } });
    await deleteUpload(image.key);
    await reorder(image.vehicleId, ids.filter((x) => x !== imageId));
  } else if (op === "cover" && idx > 0) {
    await reorder(image.vehicleId, [imageId, ...ids.filter((x) => x !== imageId)]);
  } else if ((op === "left" && idx > 0) || (op === "right" && idx < ids.length - 1)) {
    const swap = op === "left" ? idx - 1 : idx + 1;
    [ids[idx], ids[swap]] = [ids[swap]!, ids[idx]!];
    await reorder(image.vehicleId, ids);
  }
  revalidateVehicle(image.vehicleId);
}

export async function removeVehicleVideo(fd: FormData): Promise<void> {
  await requireStaff("inventory.manage");
  const id = String(fd.get("id") ?? "");
  const vehicle = await db.vehicle.findUnique({ where: { id } });
  if (!vehicle?.videoKey) return;
  await db.vehicle.update({ where: { id }, data: { videoKey: null } });
  await deleteUpload(vehicle.videoKey);
  revalidateVehicle(id);
}
