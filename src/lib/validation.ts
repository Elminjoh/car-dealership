import { z } from "zod";
import {
  ACTIVITY_LABELS,
  BODY_LABELS,
  CONDITION_LABELS,
  FUEL_LABELS,
  keysOf,
  LEAD_STATUS_LABELS,
  SELL_STATUS_LABELS,
  SERVICE_HISTORY_LABELS,
  TRANSMISSION_LABELS,
  VEHICLE_STATUS_LABELS,
} from "./labels";
import { ROLES } from "./permissions";
import { isDateString, isTime } from "./hours";

// Form validation schemas, shared by server actions and tests.

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
/** Accept "£12,995" / "45,000" style numbers. */
const cleanNumber = (v: unknown) => {
  const b = blankToUndefined(v);
  return typeof b === "string" ? b.replace(/[£,\s]/g, "") : b;
};

const required = (label: string, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long (max ${max} characters)`);

const optional = (max = 200) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max, `Too long (max ${max} characters)`).optional());

const longText = (max = 5000) => z.string().trim().max(max, `Too long (max ${max} characters)`).default("");

const int = (label: string, min: number, max: number) =>
  z.preprocess(
    cleanNumber,
    z.coerce
      .number({ error: `${label} is required` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min.toLocaleString("en-GB")}`)
      .max(max, `${label} must be at most ${max.toLocaleString("en-GB")}`),
  );

const optionalInt = (label: string, min: number, max: number) =>
  z.preprocess(
    cleanNumber,
    z.coerce
      .number({ error: `${label} must be a number` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`)
      .optional(),
  );

const optionalDate = z.preprocess(
  blankToUndefined,
  z
    .string()
    .refine(isDateString, "Enter a valid date")
    .transform((s) => new Date(`${s}T00:00:00Z`))
    .optional(),
);

const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(200));

const phone = z
  .string({ error: "Phone number is required" })
  .trim()
  .min(1, "Phone number is required")
  .refine((s) => /^\+?[\d\s()-]{7,20}$/.test(s), "Enter a valid phone number");

const password = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(200, "Password is too long");

const thisYear = new Date().getFullYear();

const enumOf = <K extends string>(labels: Record<K, string>, label: string) =>
  z.enum(keysOf(labels), { error: `Choose a ${label}` });

const optionalEnum = <K extends string>(labels: Record<K, string>) =>
  z.preprocess(blankToUndefined, z.enum(keysOf(labels)).optional());

// ─── Accounts ────────────────────────────────────────────────────────────────

export const signupSchema = z
  .object({
    name: required("Name", 100),
    email,
    phone,
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const profileSchema = z.object({ name: required("Name", 100), phone });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

export const staffCreateSchema = z.object({
  name: required("Name", 100),
  email,
  role: z.enum(ROLES as [string, ...string[]], { error: "Choose a role" }),
  password,
});

export const staffUpdateSchema = z.object({
  name: required("Name", 100),
  role: z.enum(ROLES as [string, ...string[]], { error: "Choose a role" }),
});

export const passwordResetSchema = z.object({ password });

// ─── Customer submissions ────────────────────────────────────────────────────

export const bookingSchema = z
  .object({
    vehicleId: required("Vehicle"),
    type: z.enum(["VIEWING", "TEST_DRIVE", "ENQUIRY"], { error: "Choose what you'd like to do" }),
    appointmentDate: optional(10),
    appointmentTime: optional(5),
    message: longText(2000),
  })
  .superRefine((d, ctx) => {
    if (d.type === "ENQUIRY") {
      if (!d.message) ctx.addIssue({ code: "custom", path: ["message"], message: "Please type your question" });
      return;
    }
    if (!isDateString(d.appointmentDate))
      ctx.addIssue({ code: "custom", path: ["appointmentDate"], message: "Choose a date" });
    if (!isTime(d.appointmentTime))
      ctx.addIssue({ code: "custom", path: ["appointmentTime"], message: "Choose a time" });
  });

export const contactSchema = z.object({
  name: required("Name", 100),
  email,
  phone,
  message: required("Message", 3000),
});

export const sellRequestSchema = z.object({
  registration: required("Registration", 12).transform((s) => s.toUpperCase().replace(/\s+/g, " ")),
  make: required("Make", 50),
  model: required("Model", 50),
  variant: optional(80),
  year: int("Year", 1950, thisYear + 1),
  mileage: int("Mileage", 0, 1_000_000),
  fuelType: enumOf(FUEL_LABELS, "fuel type"),
  transmission: enumOf(TRANSMISSION_LABELS, "transmission"),
  colour: optional(40),
  condition: enumOf(CONDITION_LABELS, "condition"),
  serviceHistory: optionalEnum(SERVICE_HISTORY_LABELS),
  previousOwners: optionalInt("Previous owners", 0, 50),
  keys: optionalInt("Number of keys", 0, 10),
  outstandingFinance: z.boolean().default(false),
  accidentHistory: longText(2000),
  askingPrice: int("Asking price", 1, 10_000_000),
  description: longText(3000),
});

// ─── Admin ───────────────────────────────────────────────────────────────────

export const vehicleSchema = z.object({
  make: required("Make", 50),
  model: required("Model", 50),
  variant: optional(80),
  year: int("Year", 1950, thisYear + 1),
  registration: optional(12).transform((s) => s?.toUpperCase()),
  mileage: int("Mileage", 0, 1_000_000),
  price: int("Price", 0, 10_000_000),
  status: enumOf(VEHICLE_STATUS_LABELS, "status"),
  fuelType: enumOf(FUEL_LABELS, "fuel type"),
  transmission: enumOf(TRANSMISSION_LABELS, "transmission"),
  bodyType: enumOf(BODY_LABELS, "body type"),
  doors: int("Doors", 1, 9),
  seats: optionalInt("Seats", 1, 60),
  engineSize: z.preprocess(
    cleanNumber,
    z.coerce.number({ error: "Engine size must be a number" }).min(0).max(10, "Engine size is in litres").optional(),
  ),
  colour: optional(40),
  condition: enumOf(CONDITION_LABELS, "condition"),
  description: longText(8000),
  previousOwners: optionalInt("Previous owners", 0, 50),
  keys: optionalInt("Number of keys", 0, 10),
  motExpiry: optionalDate,
  serviceHistory: optionalEnum(SERVICE_HISTORY_LABELS),
  serviceNotes: longText(5000),
  accidentFree: z.boolean(),
  accidentHistory: longText(3000),
  featured: z.boolean(),
  videoUrl: z.preprocess(
    blankToUndefined,
    z.url({ protocol: /^https?$/, error: "Enter a full link starting with https://" }).max(500).optional(),
  ),
});

export const pricingSchema = z.object({
  price: int("Price", 0, 10_000_000),
  status: enumOf(VEHICLE_STATUS_LABELS, "status"),
});

export const leadStatusSchema = z.object({ status: enumOf(LEAD_STATUS_LABELS, "status") });

export const activitySchema = z.object({
  kind: z.enum(["CALL", "EMAIL", "SMS", "NOTE"] satisfies (keyof typeof ACTIVITY_LABELS)[], {
    error: "Choose a type",
  }),
  content: required("Details", 3000),
});

export const sellStatusSchema = z.object({
  status: enumOf(SELL_STATUS_LABELS, "status"),
  offerAmount: optionalInt("Offer", 0, 10_000_000),
});

export const saleSchema = z.object({
  vehicleId: required("Vehicle"),
  buyerName: required("Buyer name", 100),
  buyerEmail: z.preprocess(blankToUndefined, z.email("Enter a valid email").optional()),
  buyerPhone: optional(30),
  price: int("Sale price", 0, 10_000_000),
  soldAt: z
    .string({ error: "Date is required" })
    .refine(isDateString, "Enter a valid date")
    .transform((s) => new Date(`${s}T00:00:00Z`)),
  staffId: optional(40),
  leadId: optional(40),
  customerId: optional(40),
  notes: longText(2000),
});

export const promotionSchema = z.object({
  title: required("Title", 120),
  slug: optional(80),
  summary: longText(300),
  body: longText(10000),
  ctaLabel: optional(40),
  ctaUrl: z.preprocess(
    blankToUndefined,
    z
      .string()
      .trim()
      .max(500)
      .refine((s) => s.startsWith("/") || /^https?:\/\//.test(s), "Use a page path like /cars or a full https:// link")
      .optional(),
  ),
  active: z.boolean(),
  showOnHomepage: z.boolean(),
  startsAt: optionalDate,
  endsAt: optionalDate,
});

export const dealershipSchema = z.object({
  dealershipName: required("Dealership name", 100),
  tagline: optional(150).transform((s) => s ?? ""),
  phone: required("Phone", 30),
  email,
  address: required("Address", 500),
  mapUrl: z.preprocess(blankToUndefined, z.url({ protocol: /^https?$/, error: "Enter a full link" }).optional()),
});

export const notificationSchema = z.object({
  notifyEmails: z
    .string()
    .trim()
    .max(1000)
    .refine(
      (s) =>
        s === "" ||
        s
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean)
          .every((e) => z.email().safeParse(e).success),
      "Separate email addresses with commas",
    ),
  smsNumbers: z
    .string()
    .trim()
    .max(500)
    .refine(
      (s) =>
        s === "" ||
        s
          .split(",")
          .map((n) => n.trim())
          .filter(Boolean)
          .every((n) => /^\+\d{8,15}$/.test(n)),
      "Use international format, e.g. +447700900123, separated by commas",
    ),
  notifyOnLead: z.boolean(),
  notifyOnSellRequest: z.boolean(),
  smsEnabled: z.boolean(),
  customerConfirmations: z.boolean(),
});

export const homepageSchema = z.object({
  heroTitle: required("Headline", 120),
  heroSubtitle: longText(300),
  aboutText: longText(3000),
});
