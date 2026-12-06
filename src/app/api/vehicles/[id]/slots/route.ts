import { db } from "@/lib/db";
import { bookedTimes } from "@/lib/bookings";
import { dealerNow } from "@/lib/format";
import { availableSlots, isDateString } from "@/lib/hours";
import { getSettings } from "@/lib/settings";

/** GET /api/vehicles/:id/slots?date=YYYY-MM-DD → { slots: ["09:00", …] } */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const date = new URL(request.url).searchParams.get("date");
  if (!isDateString(date)) return Response.json({ slots: [] }, { status: 400 });

  const vehicle = await db.vehicle.findUnique({ where: { id }, select: { status: true } });
  if (!vehicle || vehicle.status !== "AVAILABLE") return Response.json({ slots: [] });

  const { hours } = await getSettings();
  const slots = availableSlots({ hours, date, booked: await bookedTimes(id, date), now: dealerNow() });
  return Response.json({ slots }, { headers: { "Cache-Control": "no-store" } });
}
