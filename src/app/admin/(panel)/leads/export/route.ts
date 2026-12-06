import { db } from "@/lib/db";
import { staffWith } from "@/lib/auth/staff";
import { csvResponse, datedFilename, toCsv } from "@/lib/csv";
import { dealerNow, vehicleTitle } from "@/lib/format";
import { LEAD_STATUS_LABELS, LEAD_TYPE_LABELS } from "@/lib/labels";
import { buildLeadWhere, leadOrderBy, parseLeadFilters } from "@/lib/lead-filters";

export async function GET(request: Request) {
  const staff = await staffWith("leads.manage");
  if (!staff) return new Response("Forbidden", { status: 403 });
  const filters = parseLeadFilters(Object.fromEntries(new URL(request.url).searchParams));
  const leads = await db.lead.findMany({
    where: buildLeadWhere(filters, { staffId: staff.id, today: dealerNow().date }),
    include: { vehicle: true, assignedTo: { select: { name: true } }, _count: { select: { activities: true } } },
    orderBy: leadOrderBy(filters),
  });
  const csv = toCsv(
    ["ID", "Received", "Type", "Status", "Name", "Email", "Phone", "Vehicle", "Registration", "Appointment date", "Appointment time", "Assigned to", "Message", "Log entries"],
    leads.map((l) => [
      l.id,
      l.createdAt,
      LEAD_TYPE_LABELS[l.type],
      LEAD_STATUS_LABELS[l.status],
      l.name,
      l.email,
      l.phone,
      l.vehicle ? vehicleTitle(l.vehicle) : "",
      l.vehicle?.registration,
      l.appointmentDate,
      l.appointmentTime,
      l.assignedTo?.name,
      l.message,
      l._count.activities,
    ]),
  );
  return csvResponse(datedFilename("leads"), csv);
}
