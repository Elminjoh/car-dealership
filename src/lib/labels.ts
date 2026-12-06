import type {
  ActivityKind,
  BodyType,
  Condition,
  FuelType,
  LeadStatus,
  LeadType,
  SellRequestStatus,
  ServiceHistory,
  Transmission,
  VehicleStatus,
} from "@prisma/client";

// Display labels for every enum. Safe to import from client components
// (type-only Prisma imports).

export const FUEL_LABELS: Record<FuelType, string> = {
  PETROL: "Petrol",
  DIESEL: "Diesel",
  HYBRID: "Hybrid",
  PLUG_IN_HYBRID: "Plug-in hybrid",
  ELECTRIC: "Electric",
};

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  MANUAL: "Manual",
  AUTOMATIC: "Automatic",
};

export const BODY_LABELS: Record<BodyType, string> = {
  HATCHBACK: "Hatchback",
  SALOON: "Saloon",
  ESTATE: "Estate",
  SUV: "SUV",
  COUPE: "Coupe",
  CONVERTIBLE: "Convertible",
  MPV: "MPV",
  PICKUP: "Pickup",
  VAN: "Van",
};

export const CONDITION_LABELS: Record<Condition, string> = {
  NEW: "New",
  NEARLY_NEW: "Nearly new",
  EXCELLENT: "Excellent",
  GOOD: "Good",
  FAIR: "Fair",
};

export const SERVICE_HISTORY_LABELS: Record<ServiceHistory, string> = {
  FULL_DEALER: "Full dealer history",
  FULL_INDEPENDENT: "Full service history",
  PARTIAL: "Part service history",
  NONE: "No service history",
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  AVAILABLE: "Available",
  PENDING: "Pending",
  SOLD: "Sold",
};

export const LEAD_TYPE_LABELS: Record<LeadType, string> = {
  VIEWING: "Viewing",
  TEST_DRIVE: "Test drive",
  ENQUIRY: "Enquiry",
  CONTACT: "Contact message",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  IN_CONTACT: "In contact",
  CLOSED: "Closed",
};

export const ACTIVITY_LABELS: Record<ActivityKind, string> = {
  CALL: "Call",
  EMAIL: "Email",
  SMS: "SMS",
  NOTE: "Note",
  STATUS: "Status change",
  ASSIGNMENT: "Assignment",
};

export const SELL_STATUS_LABELS: Record<SellRequestStatus, string> = {
  NEW: "New",
  REVIEWING: "Reviewing",
  OFFER_MADE: "Offer made",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
};

/** Common features offered as checkboxes in the admin form and public search. */
export const COMMON_FEATURES = [
  "Air conditioning",
  "Climate control",
  "Sat nav",
  "Bluetooth",
  "Apple CarPlay / Android Auto",
  "Parking sensors",
  "Reversing camera",
  "Cruise control",
  "Adaptive cruise control",
  "Heated seats",
  "Leather seats",
  "Panoramic roof",
  "Sunroof",
  "Keyless entry",
  "Alloy wheels",
  "LED headlights",
  "Tow bar",
  "Isofix",
  "Lane assist",
  "Blind spot monitoring",
] as const;

export function keysOf<K extends string>(labels: Record<K, string>): [K, ...K[]] {
  return Object.keys(labels) as [K, ...K[]];
}

export function optionsOf<K extends string>(labels: Record<K, string>) {
  return keysOf(labels).map((value) => ({ value, label: labels[value] }));
}
