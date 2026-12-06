import "server-only";
import type { LeadType } from "@prisma/client";
import { db } from "./db";

export const APPOINTMENT_TYPES: LeadType[] = ["VIEWING", "TEST_DRIVE"];

/** Times already taken for a vehicle on a date (open viewings/test drives). */
export async function bookedTimes(vehicleId: string, date: string): Promise<string[]> {
  const leads = await db.lead.findMany({
    where: { vehicleId, appointmentDate: date, type: { in: APPOINTMENT_TYPES }, status: { not: "CLOSED" } },
    select: { appointmentTime: true },
  });
  return leads.map((l) => l.appointmentTime).filter((t): t is string => Boolean(t));
}
