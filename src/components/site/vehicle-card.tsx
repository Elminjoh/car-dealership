import Link from "next/link";
import { Camera, DoorOpen, Fuel, Gauge, Settings2 } from "lucide-react";
import type { FuelType, Transmission, VehicleStatus } from "@prisma/client";
import { formatMileage, formatPrice } from "@/lib/format";
import { FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/labels";
import { Photo } from "@/components/ui";

export type CardVehicle = {
  id: string;
  make: string;
  model: string;
  variant: string | null;
  year: number;
  mileage: number;
  price: number;
  fuelType: FuelType;
  transmission: Transmission;
  doors: number;
  status: VehicleStatus;
  images: { key: string }[];
  _count?: { images: number };
};

export const cardSelect = {
  id: true,
  make: true,
  model: true,
  variant: true,
  year: true,
  mileage: true,
  price: true,
  fuelType: true,
  transmission: true,
  doors: true,
  status: true,
  images: { select: { key: true }, orderBy: { position: "asc" }, take: 1 },
  _count: { select: { images: true } },
} as const;

export function VehicleCard({ v }: { v: CardVehicle }) {
  const title = `${v.year} ${v.make} ${v.model}`;
  return (
    <Link
      href={`/cars/${v.id}`}
      className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:-translate-y-0.5"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Photo imageKey={v.images[0]?.key} alt={title} className="h-full w-full transition duration-300 group-hover:scale-[1.03]" />
        {v.status === "PENDING" && (
          <span className="absolute top-3 left-3 rounded-md bg-amber-500 px-2 py-1 text-xs font-bold tracking-wide text-white uppercase shadow">
            Reserved
          </span>
        )}
        {(v._count?.images ?? 0) > 1 && (
          <span className="absolute right-3 bottom-3 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
            <Camera className="h-3.5 w-3.5" aria-hidden /> {v._count!.images}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{title}</h3>
        <p className="truncate text-sm text-slate-500">{v.variant || " "}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatPrice(v.price)}</p>
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <li className="flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-slate-400" aria-hidden /> {formatMileage(v.mileage)}
          </li>
          <li className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-slate-400" aria-hidden /> {FUEL_LABELS[v.fuelType]}
          </li>
          <li className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-slate-400" aria-hidden /> {TRANSMISSION_LABELS[v.transmission]}
          </li>
          <li className="flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-slate-400" aria-hidden /> {v.doors} doors
          </li>
        </ul>
      </div>
    </Link>
  );
}
