/**
 * Demo data for local development: staff accounts, ~20 cars (some sold),
 * customers, leads, sell-my-car requests, sales history and a promotion.
 *
 *   npm run db:seed     (wipes existing data first)
 *
 * Car photos are generated SVG placeholders; replace them with real photos
 * from the admin panel. They're written to public/demo/ (committed to git),
 * not to the upload store, so the demo works on any host: seed a hosted
 * Postgres database from your computer and the photos are already deployed.
 */
import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { addDays, dayKeyFor, DEFAULT_HOURS } from "../src/lib/hours";

const db = new PrismaClient();
const PUBLIC_ROOT = path.resolve(process.cwd(), "public");

// ─── Placeholder car photos ──────────────────────────────────────────────────

const COLOURS: Record<string, string> = {
  Blue: "#1d4ed8",
  White: "#e5e7eb",
  Black: "#1f2937",
  Red: "#dc2626",
  Grey: "#6b7280",
  Silver: "#9ca3af",
  Green: "#166534",
  Yellow: "#eab308",
  Orange: "#ea580c",
};

function carSvg(opts: { colour: string; label: string; variant: number }): string {
  const body = COLOURS[opts.colour] ?? "#475569";
  const backgrounds = [
    ["#e2e8f0", "#f8fafc"],
    ["#cbd5e1", "#f1f5f9"],
    ["#1e293b", "#475569"],
    ["#dbeafe", "#f8fafc"],
  ];
  const [bgA, bgB] = backgrounds[opts.variant % backgrounds.length]!;
  const textColour = opts.variant % 4 === 2 ? "#e2e8f0" : "#475569";
  const flip = opts.variant % 2 === 1 ? 'transform="translate(800 0) scale(-1 1)"' : "";
  const zoom = opts.variant === 3 ? 'viewBox="120 150 560 420"' : 'viewBox="0 0 800 600"';
  return `<svg xmlns="http://www.w3.org/2000/svg" ${zoom} width="1200" height="900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="${bgB}"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect x="-200" y="-200" width="1200" height="1000" fill="url(#bg)"/>
  <rect x="-200" y="440" width="1200" height="400" fill="#000" opacity=".06"/>
  <g ${flip}>
    <ellipse cx="428" cy="440" rx="330" ry="18" fill="#000" opacity=".18"/>
    <path d="M110,390 Q100,332 160,320 L250,310 Q300,242 380,228 L520,228 Q582,232 642,300 L700,312 Q746,322 746,366 L746,392 Q746,406 730,406 L124,406 Q110,406 110,390 Z" fill="${body}"/>
    <path d="M110,390 Q100,332 160,320 L250,310 Q300,242 380,228 L520,228 Q582,232 642,300 L700,312 Q746,322 746,366 L746,392 Q746,406 730,406 L124,406 Q110,406 110,390 Z" fill="url(#shine)"/>
    <path d="M300,305 Q336,252 392,245 L456,245 L456,305 Z" fill="#0f172a" opacity=".82"/>
    <path d="M470,245 L516,245 Q560,250 602,305 L470,305 Z" fill="#0f172a" opacity=".82"/>
    <rect x="712" y="330" width="26" height="12" rx="4" fill="#fde68a"/>
    <rect x="114" y="336" width="18" height="12" rx="4" fill="#b91c1c"/>
    <g fill="#111827"><circle cx="232" cy="404" r="52"/><circle cx="628" cy="404" r="52"/></g>
    <g fill="#9ca3af"><circle cx="232" cy="404" r="26"/><circle cx="628" cy="404" r="26"/></g>
  </g>
  <text x="400" y="520" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="600" fill="${textColour}">${opts.label}</text>
  <text x="400" y="552" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="${textColour}" opacity=".7">Demo photo ${opts.variant + 1}</text>
</svg>`;
}

/** Writes demo photos to public/demo/<folder>/ and returns their keys (served by mediaUrl as static files). */
async function writePhotos(folder: "vehicles" | "sell-requests", prefix: string, colour: string, label: string, count: number) {
  await mkdir(path.join(PUBLIC_ROOT, "demo", folder), { recursive: true });
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    const key = `demo/${folder}/${prefix}-${i + 1}.svg`;
    await writeFile(path.join(PUBLIC_ROOT, key), carSvg({ colour, label, variant: i }));
    keys.push(key);
  }
  return keys;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function londonToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Next open day on or after `date` (skips Sundays with default hours). */
function openDay(date: string): string {
  let d = date;
  while (DEFAULT_HOURS[dayKeyFor(d)].closed) d = addDays(d, 1);
  return d;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const monthsAgoDate = (months: number, day: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months, day));
};

type Car = Omit<Prisma.VehicleCreateInput, "images" | "features"> & { features: string[]; photos?: number };

const STOCK: Car[] = [
  { make: "Ford", model: "Focus", variant: "1.0 EcoBoost Titanium", year: 2019, mileage: 38500, price: 11495, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 5, seats: 5, engineSize: 1.0, colour: "Blue", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", featured: true, motExpiry: new Date("2027-04-12"), features: ["Sat nav", "Apple CarPlay / Android Auto", "Cruise control", "Parking sensors", "Climate control", "Alloy wheels"], serviceNotes: "Apr 2026 · 36,900 miles · Full service (Ford main dealer)\nMar 2025 · 29,400 miles · Full service (Ford main dealer)\nApr 2024 · 21,000 miles · Interim service\nMar 2023 · 12,800 miles · Full service" },
  { make: "Volkswagen", model: "Golf", variant: "1.5 TSI Life", year: 2020, mileage: 29000, price: 15995, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 5, seats: 5, engineSize: 1.5, colour: "White", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", featured: true, motExpiry: new Date("2027-06-01"), features: ["Sat nav", "Bluetooth", "Adaptive cruise control", "LED headlights", "Lane assist", "Keyless entry"], serviceNotes: "Jun 2026 · 27,800 miles · Full service (VW)\nJun 2025 · 19,900 miles · Full service (VW)" },
  { make: "BMW", model: "3 Series", variant: "320d M Sport", year: 2018, mileage: 61200, price: 16750, fuelType: "DIESEL", transmission: "AUTOMATIC", bodyType: "SALOON", doors: 4, seats: 5, engineSize: 2.0, colour: "Black", condition: "GOOD", previousOwners: 2, keys: 2, serviceHistory: "FULL_INDEPENDENT", featured: true, motExpiry: new Date("2027-02-20"), features: ["Sat nav", "Leather seats", "Heated seats", "Parking sensors", "Cruise control", "Alloy wheels"], serviceNotes: "Feb 2026 · 59,000 miles · Full service, brake fluid\nJan 2025 · 50,100 miles · Full service\nDec 2023 · 41,500 miles · Full service, new tyres" },
  { make: "Toyota", model: "Yaris", variant: "1.5 Hybrid Design", year: 2021, mileage: 18400, price: 15250, fuelType: "HYBRID", transmission: "AUTOMATIC", bodyType: "HATCHBACK", doors: 5, seats: 5, engineSize: 1.5, colour: "Red", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", featured: true, motExpiry: new Date("2027-05-15"), features: ["Reversing camera", "Apple CarPlay / Android Auto", "Lane assist", "Adaptive cruise control", "Climate control"], serviceNotes: "May 2026 · 17,200 miles · Annual service (Toyota)" },
  { make: "Nissan", model: "Qashqai", variant: "1.5 dCi N-Connecta", year: 2017, mileage: 72000, price: 9995, fuelType: "DIESEL", transmission: "MANUAL", bodyType: "SUV", doors: 5, seats: 5, engineSize: 1.5, colour: "Grey", condition: "GOOD", previousOwners: 3, keys: 1, serviceHistory: "PARTIAL", accidentFree: false, accidentHistory: "Minor rear bumper repair in 2022 (cosmetic, professionally repaired). Category not recorded.", motExpiry: new Date("2027-01-09"), features: ["Panoramic roof", "Sat nav", "Reversing camera", "Bluetooth", "Tow bar"], serviceNotes: "Jan 2026 · 70,200 miles · Full service, cambelt\nOct 2023 · 55,000 miles · Interim service" },
  { make: "Kia", model: "Sportage", variant: "1.6 T-GDi HEV GT-Line", year: 2022, mileage: 12800, price: 26495, fuelType: "HYBRID", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, seats: 5, engineSize: 1.6, colour: "Green", condition: "NEARLY_NEW", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", featured: true, motExpiry: new Date("2027-08-30"), features: ["Sat nav", "Heated seats", "Reversing camera", "Blind spot monitoring", "Adaptive cruise control", "Keyless entry", "LED headlights"], serviceNotes: "Aug 2026 · 12,100 miles · First service (Kia)" },
  { make: "Mercedes-Benz", model: "A-Class", variant: "A180d AMG Line", year: 2019, mileage: 44000, price: 17995, fuelType: "DIESEL", transmission: "AUTOMATIC", bodyType: "HATCHBACK", doors: 5, seats: 5, engineSize: 1.5, colour: "Silver", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", motExpiry: new Date("2027-03-18"), features: ["Sat nav", "Reversing camera", "Heated seats", "Apple CarPlay / Android Auto", "LED headlights"], serviceNotes: "Mar 2026 · 42,500 miles · Service B\nMar 2025 · 33,000 miles · Service A" },
  { make: "Tesla", model: "Model 3", variant: "Long Range AWD", year: 2020, mileage: 41000, price: 22995, fuelType: "ELECTRIC", transmission: "AUTOMATIC", bodyType: "SALOON", doors: 4, seats: 5, colour: "White", condition: "GOOD", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", featured: true, motExpiry: new Date("2027-07-07"), features: ["Sat nav", "Panoramic roof", "Heated seats", "Adaptive cruise control", "Lane assist", "Keyless entry"], videoUrl: "https://www.youtube.com/watch?v=ysz5S6PUM-U", serviceNotes: "Jul 2026 · 40,100 miles · Tyre rotation, cabin filter" },
  { make: "Vauxhall", model: "Corsa", variant: "1.4 SRi", year: 2016, mileage: 58000, price: 5995, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 3, seats: 5, engineSize: 1.4, colour: "Yellow", condition: "GOOD", previousOwners: 3, keys: 1, serviceHistory: "PARTIAL", motExpiry: new Date("2027-01-28"), features: ["Bluetooth", "Air conditioning", "Alloy wheels"], serviceNotes: "Jan 2026 · 57,000 miles · Oil & filter\nFeb 2024 · 49,000 miles · Full service" },
  { make: "Audi", model: "A4 Avant", variant: "2.0 TDI S line", year: 2019, mileage: 52000, price: 18495, fuelType: "DIESEL", transmission: "AUTOMATIC", bodyType: "ESTATE", doors: 5, seats: 5, engineSize: 2.0, colour: "Grey", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", motExpiry: new Date("2027-05-02"), features: ["Sat nav", "Leather seats", "Heated seats", "Parking sensors", "Tow bar", "LED headlights"], serviceNotes: "May 2026 · 50,800 miles · Full service (Audi)\nMay 2024 · 33,000 miles · Full service (Audi)" },
  { make: "Land Rover", model: "Discovery Sport", variant: "D165 R-Dynamic SE", year: 2021, mileage: 27000, price: 31995, fuelType: "DIESEL", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, seats: 7, engineSize: 2.0, colour: "Black", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", motExpiry: new Date("2027-09-14"), features: ["Sat nav", "Leather seats", "Heated seats", "Reversing camera", "Panoramic roof", "Isofix", "Tow bar"], serviceNotes: "Sep 2026 · 26,500 miles · Annual service (Land Rover)" },
  { make: "Mazda", model: "MX-5", variant: "2.0 Sport Nav+", year: 2018, mileage: 22000, price: 14750, fuelType: "PETROL", transmission: "MANUAL", bodyType: "CONVERTIBLE", doors: 2, seats: 2, engineSize: 2.0, colour: "Red", condition: "EXCELLENT", previousOwners: 2, keys: 2, serviceHistory: "FULL_INDEPENDENT", motExpiry: new Date("2027-06-21"), features: ["Sat nav", "Heated seats", "Leather seats", "Cruise control", "Bluetooth"], serviceNotes: "Jun 2026 · 21,400 miles · Full service" },
  { make: "Skoda", model: "Octavia Estate", variant: "2.0 TDI SE L", year: 2020, mileage: 64000, price: 12995, status: "PENDING", fuelType: "DIESEL", transmission: "MANUAL", bodyType: "ESTATE", doors: 5, seats: 5, engineSize: 2.0, colour: "Blue", condition: "GOOD", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", motExpiry: new Date("2027-02-03"), features: ["Sat nav", "Parking sensors", "Cruise control", "Isofix", "Apple CarPlay / Android Auto"], serviceNotes: "Feb 2026 · 61,900 miles · Full service (Skoda)" },
  { make: "MG", model: "ZS EV", variant: "Trophy Long Range", year: 2022, mileage: 9500, price: 19995, fuelType: "ELECTRIC", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, seats: 5, colour: "White", condition: "NEARLY_NEW", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", motExpiry: new Date("2027-10-10"), features: ["Sat nav", "Reversing camera", "Panoramic roof", "Heated seats", "Adaptive cruise control"], serviceNotes: "Oct 2026 · 9,100 miles · Annual service (MG)" },
  { make: "Ford", model: "Fiesta", variant: "1.0 EcoBoost ST-Line", year: 2020, mileage: 24000, price: 11250, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 5, seats: 5, engineSize: 1.0, colour: "Orange", condition: "EXCELLENT", previousOwners: 1, keys: 2, serviceHistory: "FULL_DEALER", motExpiry: new Date("2027-03-03"), features: ["Sat nav", "Apple CarPlay / Android Auto", "Cruise control", "Alloy wheels", "Parking sensors"], serviceNotes: "Mar 2026 · 23,100 miles · Full service (Ford)" },
];

/** Already sold: gives the dashboard chart and sales list some history. */
const SOLD: (Car & { soldMonthsAgo: number; soldDay: number; buyer: string; salePrice: number })[] = [
  { make: "Honda", model: "Civic", variant: "1.0 VTEC SR", year: 2019, mileage: 33000, price: 13495, salePrice: 13200, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 5, colour: "Grey", features: [], soldMonthsAgo: 11, soldDay: 8, buyer: "Daniel Price" },
  { make: "Peugeot", model: "3008", variant: "1.2 PureTech Allure", year: 2019, mileage: 41000, price: 14995, salePrice: 14750, fuelType: "PETROL", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, colour: "Blue", features: [], soldMonthsAgo: 10, soldDay: 15, buyer: "Aisha Khan" },
  { make: "Volkswagen", model: "Polo", variant: "1.0 TSI SE", year: 2020, mileage: 21000, price: 12495, salePrice: 12495, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 5, colour: "White", features: [], soldMonthsAgo: 9, soldDay: 3, buyer: "Tom Hughes" },
  { make: "BMW", model: "X1", variant: "sDrive18d Sport", year: 2018, mileage: 56000, price: 16995, salePrice: 16500, fuelType: "DIESEL", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, colour: "Black", features: [], soldMonthsAgo: 7, soldDay: 21, buyer: "Grace Lee" },
  { make: "Hyundai", model: "Tucson", variant: "1.6 T-GDi Premium", year: 2021, mileage: 19000, price: 21995, salePrice: 21500, fuelType: "PETROL", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, colour: "Silver", features: [], soldMonthsAgo: 6, soldDay: 11, buyer: "Mohammed Ali" },
  { make: "Fiat", model: "500", variant: "1.2 Lounge", year: 2017, mileage: 39000, price: 6495, salePrice: 6250, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 3, colour: "Red", features: [], soldMonthsAgo: 6, soldDay: 25, buyer: "Chloe Martin" },
  { make: "Audi", model: "Q3", variant: "35 TFSI S line", year: 2020, mileage: 28000, price: 24995, salePrice: 24500, fuelType: "PETROL", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, colour: "Grey", features: [], soldMonthsAgo: 4, soldDay: 9, buyer: "Liam Walsh" },
  { make: "Toyota", model: "Corolla", variant: "1.8 Hybrid Icon", year: 2020, mileage: 35000, price: 15995, salePrice: 15800, fuelType: "HYBRID", transmission: "AUTOMATIC", bodyType: "ESTATE", doors: 5, colour: "White", features: [], soldMonthsAgo: 3, soldDay: 14, buyer: "Priya Patel" },
  { make: "Mini", model: "Hatch", variant: "1.5 Cooper Classic", year: 2019, mileage: 30000, price: 13250, salePrice: 13000, fuelType: "PETROL", transmission: "MANUAL", bodyType: "HATCHBACK", doors: 3, colour: "Green", features: [], soldMonthsAgo: 2, soldDay: 5, buyer: "Ben Carter" },
  { make: "Volvo", model: "XC40", variant: "B4 Plus", year: 2021, mileage: 22000, price: 27495, salePrice: 26900, fuelType: "HYBRID", transmission: "AUTOMATIC", bodyType: "SUV", doors: 5, colour: "Silver", features: [], soldMonthsAgo: 1, soldDay: 18, buyer: "Sophie Turner" },
  { make: "Ford", model: "Puma", variant: "1.0 EcoBoost Titanium", year: 2021, mileage: 15000, price: 17495, salePrice: 17250, fuelType: "HYBRID", transmission: "MANUAL", bodyType: "SUV", doors: 5, colour: "Blue", features: [], soldMonthsAgo: 0, soldDay: 2, buyer: "James Wilson" },
];

async function main() {
  console.log("Clearing existing data…");
  await db.$transaction([
    db.leadActivity.deleteMany(),
    db.sale.deleteMany(),
    db.lead.deleteMany(),
    db.sellRequestNote.deleteMany(),
    db.sellRequestImage.deleteMany(),
    db.sellRequest.deleteMany(),
    db.vehicleFeature.deleteMany(),
    db.vehicleImage.deleteMany(),
    db.vehicle.deleteMany(),
    db.promotion.deleteMany(),
    db.customer.deleteMany(),
    db.staff.deleteMany(),
    db.siteSettings.deleteMany(),
  ]);

  console.log("Staff accounts…");
  const [admin, sales, editor] = await Promise.all([
    db.staff.create({ data: { name: "Alex Morgan", email: "admin@example.com", role: "ADMIN", passwordHash: await bcrypt.hash("admin12345", 12) } }),
    db.staff.create({ data: { name: "Sam Patel", email: "sales@example.com", role: "SALES", passwordHash: await bcrypt.hash("sales12345", 12) } }),
    db.staff.create({ data: { name: "Jo Evans", email: "editor@example.com", role: "EDITOR", passwordHash: await bcrypt.hash("editor12345", 12) } }),
  ]);

  console.log("Settings…");
  await db.siteSettings.create({
    data: {
      id: 1,
      dealershipName: "Northgate Motors",
      tagline: "Quality used cars, honestly priced",
      phone: "01234 567890",
      email: "sales@example.com",
      address: "1 Forecourt Way\nAnytown\nAB1 2CD",
      openingHours: JSON.stringify(DEFAULT_HOURS),
      heroTitle: "Find your next car",
      heroSubtitle: "Hand-picked, fully inspected used cars with transparent history. Book a viewing or test drive online in seconds.",
      aboutText:
        "We're an independent, family-run dealership. Every car is inspected by our technicians, HPI checked, and listed with its full service and ownership history, so you know exactly what you're buying.\n\nPart exchange welcome, and we can arrange finance to suit your budget.",
      notifyEmails: "admin@example.com",
    },
  });

  console.log("Vehicles & photos…");
  const vehicles = [];
  for (const [i, car] of STOCK.entries()) {
    const { features, photos = 6, ...data } = car;
    const keys = await writePhotos("vehicles", `seed-${i + 1}`, String(data.colour), `${data.year} ${data.make} ${data.model}`, photos);
    vehicles.push(
      await db.vehicle.create({
        data: {
          ...data,
          description:
            data.description ??
            `A great example of the ${data.make} ${data.model} ${data.variant ?? ""}, finished in ${String(data.colour).toLowerCase()}. ${data.previousOwners === 1 ? "One owner from new" : `${data.previousOwners} previous owners`}, ${data.serviceHistory === "FULL_DEALER" ? "full dealer service history" : "service history on file"} and ${data.keys} key${data.keys === 1 ? "" : "s"}.\n\nSupplied with a fresh service, 12 months' MOT where due and a 3-month warranty. Part exchange welcome.`,
          createdAt: daysAgo(STOCK.length - i),
          images: { create: keys.map((key, position) => ({ key, position })) },
          features: { create: features.map((name) => ({ name })) },
        },
      }),
    );
  }

  console.log("Sales history…");
  for (const [i, car] of SOLD.entries()) {
    const { soldMonthsAgo, soldDay, buyer, salePrice, ...rest } = car;
    const { features, photos, ...data } = rest;
    void features;
    void photos;
    const keys = await writePhotos("vehicles", `seed-sold-${i + 1}`, String(data.colour), `${data.year} ${data.make} ${data.model}`, 3);
    const soldAt = monthsAgoDate(soldMonthsAgo, soldDay);
    const v = await db.vehicle.create({
      data: { ...data, status: "SOLD", soldAt, createdAt: new Date(soldAt.getTime() - 30 * 86_400_000), images: { create: keys.map((key, position) => ({ key, position })) } },
    });
    await db.sale.create({
      data: {
        vehicleId: v.id,
        vehicleLabel: `${v.year} ${v.make} ${v.model} ${v.variant ?? ""}`.trim(),
        buyerName: buyer,
        buyerEmail: `${buyer.toLowerCase().replace(/\s+/g, ".")}@example.com`,
        price: salePrice,
        soldAt,
        staffId: i % 3 === 0 ? admin.id : sales.id,
      },
    });
  }

  console.log("Customers, leads & sell requests…");
  const pw = await bcrypt.hash("customer123", 12);
  const [emma, ryan, olivia] = await Promise.all([
    db.customer.create({ data: { name: "Emma Thompson", email: "emma@example.com", phone: "07700 900111", passwordHash: pw } }),
    db.customer.create({ data: { name: "Ryan Clarke", email: "ryan@example.com", phone: "07700 900222", passwordHash: pw } }),
    db.customer.create({ data: { name: "Olivia Brown", email: "olivia@example.com", phone: "07700 900333", passwordHash: pw } }),
  ]);
  const today = londonToday();
  const day1 = openDay(addDays(today, 1));
  const day2 = openDay(addDays(day1, 1));
  const day4 = openDay(addDays(today, 4));
  const contact = (c: { id: string; name: string; email: string; phone: string }) => ({
    customerId: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
  });

  await db.lead.create({ data: { type: "VIEWING", ...contact(emma), vehicleId: vehicles[1]!.id, appointmentDate: day1, appointmentTime: "10:30", message: "Will bring my partner along." } });
  await db.lead.create({ data: { type: "TEST_DRIVE", ...contact(ryan), vehicleId: vehicles[2]!.id, appointmentDate: day2, appointmentTime: "14:00", createdAt: daysAgo(1) } });
  await db.lead.create({ data: { type: "ENQUIRY", ...contact(olivia), vehicleId: vehicles[7]!.id, message: "Hi, does this come with the home charging cable? And is the battery warranty still valid?", createdAt: daysAgo(0.2) } });
  await db.lead.create({ data: { type: "CONTACT", name: "Mark Davies", email: "mark.davies@example.com", phone: "07700 900444", message: "Do you offer finance for self-employed buyers? Looking at something around £15k.", createdAt: daysAgo(0.5) } });
  const inContact = await db.lead.create({
    data: { type: "TEST_DRIVE", status: "IN_CONTACT", ...contact(emma), vehicleId: vehicles[5]!.id, appointmentDate: day4, appointmentTime: "11:00", assignedToId: sales.id, createdAt: daysAgo(3) },
  });
  await db.leadActivity.createMany({
    data: [
      { leadId: inContact.id, staffId: sales.id, kind: "ASSIGNMENT", content: "Assigned to Sam Patel", createdAt: daysAgo(2.9) },
      { leadId: inContact.id, staffId: sales.id, kind: "STATUS", content: "New → In contact", createdAt: daysAgo(2.9) },
      { leadId: inContact.id, staffId: sales.id, kind: "CALL", content: "Called Emma, confirmed test drive. She has a 2016 Fiesta to part exchange.", createdAt: daysAgo(2.8) },
      { leadId: inContact.id, staffId: sales.id, kind: "SMS", content: "Sent reminder with directions.", createdAt: daysAgo(1) },
    ],
  });
  const closed = await db.lead.create({
    data: { type: "ENQUIRY", status: "CLOSED", ...contact(ryan), vehicleId: vehicles[4]!.id, message: "Is the price negotiable?", assignedToId: admin.id, createdAt: daysAgo(12) },
  });
  await db.leadActivity.create({ data: { leadId: closed.id, staffId: admin.id, kind: "EMAIL", content: "Replied with best price. Customer decided to look elsewhere.", createdAt: daysAgo(11) } });

  const sellKeys = await writePhotos("sell-requests", "seed-sell-1", "Silver", "2017 Volkswagen Passat", 4);
  await db.sellRequest.create({
    data: {
      customerId: olivia.id,
      registration: "AB17 CDE",
      make: "Volkswagen",
      model: "Passat",
      variant: "2.0 TDI SE Business",
      year: 2017,
      mileage: 84000,
      fuelType: "DIESEL",
      transmission: "AUTOMATIC",
      colour: "Silver",
      condition: "GOOD",
      serviceHistory: "FULL_INDEPENDENT",
      previousOwners: 2,
      keys: 2,
      accidentHistory: "Small dent on rear passenger door.",
      askingPrice: 7500,
      description: "Cambelt done at 80k. New tyres last year. Selling as I've got a company car.",
      images: { create: sellKeys.map((key, position) => ({ key, position })) },
    },
  });
  const sellKeys2 = await writePhotos("sell-requests", "seed-sell-2", "Red", "2015 Mini Countryman", 3);
  const offered = await db.sellRequest.create({
    data: {
      customerId: ryan.id,
      status: "OFFER_MADE",
      offerAmount: 6200,
      registration: "XY15 ZZZ",
      make: "Mini",
      model: "Countryman",
      variant: "1.6 Cooper",
      year: 2015,
      mileage: 61000,
      fuelType: "PETROL",
      transmission: "MANUAL",
      colour: "Red",
      condition: "GOOD",
      askingPrice: 6800,
      createdAt: daysAgo(4),
      images: { create: sellKeys2.map((key, position) => ({ key, position })) },
    },
  });
  await db.sellRequestNote.createMany({
    data: [
      { sellRequestId: offered.id, staffId: admin.id, kind: "CALL", content: "Spoke to Ryan; inspection booked for Saturday.", createdAt: daysAgo(3) },
      { sellRequestId: offered.id, staffId: admin.id, kind: "STATUS", content: "Reviewing → Offer made · Offer set to £6,200", createdAt: daysAgo(1) },
    ],
  });

  await db.promotion.create({
    data: {
      title: "£500 part-exchange bonus",
      slug: "part-exchange-bonus",
      summary: "Get an extra £500 on top of your part-exchange valuation this month.",
      body: "Thinking of changing your car? For a limited time we're adding £500 to the value of any part exchange against a car from our forecourt.\n\nJust tell us about your current car on our Sell your car page, or bring it along to your viewing and we'll value it on the spot.\n\nOffer applies to cars priced over £8,000. Cannot be combined with other offers.",
      ctaLabel: "Browse cars",
      ctaUrl: "/cars",
      active: true,
      showOnHomepage: true,
    },
  });

  console.log(`
Done! Demo logins (development only, change before going live):

  Staff (/admin/login)
    admin@example.com   / admin12345    Admin
    sales@example.com   / sales12345    Sales
    editor@example.com  / editor12345   Editor

  Customers (/login)
    emma@example.com    / customer123
`);
  void editor;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
