import { db } from "@/lib/db";
import { staffWith } from "@/lib/auth/staff";
import { csvResponse, datedFilename, toCsv } from "@/lib/csv";
import { toDateInput } from "@/lib/format";
import {
  BODY_LABELS,
  CONDITION_LABELS,
  FUEL_LABELS,
  SERVICE_HISTORY_LABELS,
  TRANSMISSION_LABELS,
  VEHICLE_STATUS_LABELS,
} from "@/lib/labels";
import { buildVehicleWhere, parseVehicleFilters, SORTS } from "@/lib/vehicle-filters";

/** CSV of the inventory, respecting the same filters as the list page. */
export async function GET(request: Request) {
  if (!(await staffWith("inventory.view"))) return new Response("Forbidden", { status: 403 });
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const filters = parseVehicleFilters(sp);
  const vehicles = await db.vehicle.findMany({
    where: buildVehicleWhere(filters, { publicOnly: false }),
    include: { features: true, _count: { select: { images: true, leads: true } } },
    orderBy: SORTS[filters.sort].orderBy,
  });

  const csv = toCsv(
    [
      "ID", "Status", "Make", "Model", "Variant", "Year", "Registration", "Price (GBP)", "Mileage", "Fuel",
      "Transmission", "Body", "Doors", "Seats", "Engine (L)", "Colour", "Condition", "Previous owners", "Keys",
      "MOT expiry", "Service history", "Accident free", "Featured", "Photos", "Leads", "Features", "Added", "Sold",
    ],
    vehicles.map((v) => [
      v.id,
      VEHICLE_STATUS_LABELS[v.status],
      v.make,
      v.model,
      v.variant,
      v.year,
      v.registration,
      v.price,
      v.mileage,
      FUEL_LABELS[v.fuelType],
      TRANSMISSION_LABELS[v.transmission],
      BODY_LABELS[v.bodyType],
      v.doors,
      v.seats,
      v.engineSize,
      v.colour,
      CONDITION_LABELS[v.condition],
      v.previousOwners,
      v.keys,
      toDateInput(v.motExpiry),
      v.serviceHistory ? SERVICE_HISTORY_LABELS[v.serviceHistory] : "",
      v.accidentFree,
      v.featured,
      v._count.images,
      v._count.leads,
      v.features.map((f) => f.name).join("; "),
      toDateInput(v.createdAt),
      toDateInput(v.soldAt),
    ]),
  );
  return csvResponse(datedFilename("inventory"), csv);
}
