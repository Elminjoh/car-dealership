import { db } from "@/lib/db";
import { staffWith } from "@/lib/auth/staff";
import { csvResponse, datedFilename, toCsv } from "@/lib/csv";
import { saleRef, toDateInput } from "@/lib/format";
import { buildSaleWhere, parseSaleFilters } from "@/lib/sale-filters";

export async function GET(request: Request) {
  if (!(await staffWith("sales.manage"))) return new Response("Forbidden", { status: 403 });
  const filters = parseSaleFilters(Object.fromEntries(new URL(request.url).searchParams));
  const sales = await db.sale.findMany({
    where: buildSaleWhere(filters),
    include: { staff: { select: { name: true } } },
    orderBy: { soldAt: "desc" },
  });
  const csv = toCsv(
    ["Sale ID", "Date", "Vehicle", "Registration", "Buyer", "Buyer email", "Buyer phone", "Price (GBP)", "Salesperson", "Notes"],
    sales.map((s) => [
      saleRef(s.id),
      toDateInput(s.soldAt),
      s.vehicleLabel,
      s.registration,
      s.buyerName,
      s.buyerEmail,
      s.buyerPhone,
      s.price,
      s.staff?.name,
      s.notes,
    ]),
  );
  return csvResponse(datedFilename("sales"), csv);
}
