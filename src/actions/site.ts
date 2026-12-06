"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { bookedTimes } from "@/lib/bookings";
import { getCustomer } from "@/lib/auth/customer";
import { checkbox, parseForm, uploadedFiles, type FormState } from "@/lib/form";
import { dealerNow, formatAppointment, formatPrice, vehicleTitle } from "@/lib/format";
import { availableSlots } from "@/lib/hours";
import { LEAD_TYPE_LABELS } from "@/lib/labels";
import { confirmToCustomer, notifyStaff, siteUrl } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { saveImages, UploadError } from "@/lib/storage";
import { bookingSchema, contactSchema, sellRequestSchema } from "@/lib/validation";

// ─── Viewing / test drive / enquiry on a car ─────────────────────────────────

export async function createBooking(_: FormState, fd: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Please sign in to continue." };
  if (!rateLimit(`booking:${customer.id}`, 15, 60 * 60_000)) return { error: "Too many requests. Please try again later." };

  const parsed = parseForm(bookingSchema, fd);
  if (parsed.state) return parsed.state;
  const { vehicleId, type, message } = parsed.data;

  const vehicle = await db.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle || vehicle.status === "SOLD") return { error: "Sorry, this car is no longer available." };

  const isAppointment = type !== "ENQUIRY";
  const date = isAppointment ? parsed.data.appointmentDate! : null;
  const time = isAppointment ? parsed.data.appointmentTime! : null;

  if (isAppointment) {
    if (vehicle.status !== "AVAILABLE")
      return { error: "This car is reserved, so viewings are paused. You can still send us a question." };

    const existing = await db.lead.findFirst({
      where: {
        customerId: customer.id,
        vehicleId,
        type,
        status: { not: "CLOSED" },
        appointmentDate: { gte: dealerNow().date },
      },
    });
    if (existing) {
      return {
        error: `You already have a ${LEAD_TYPE_LABELS[type].toLowerCase()} booked for this car on ${formatAppointment(existing.appointmentDate, existing.appointmentTime)}. You can cancel it from your account.`,
      };
    }

    const { hours } = await getSettings();
    const free = availableSlots({ hours, date: date!, booked: await bookedTimes(vehicleId, date!), now: dealerNow() });
    if (!free.includes(time!)) {
      return {
        error: "That time is no longer available.",
        fieldErrors: { appointmentTime: "Please pick another time" },
      };
    }
  }

  const lead = await db.lead.create({
    data: {
      type,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      message,
      appointmentDate: date,
      appointmentTime: time,
      customerId: customer.id,
      vehicleId,
    },
  });

  const title = `${vehicleTitle(vehicle)}${vehicle.variant ? ` ${vehicle.variant}` : ""}`;
  const when = formatAppointment(date, time);
  after(async () => {
    await notifyStaff("lead", {
      subject: `New ${LEAD_TYPE_LABELS[type].toLowerCase()}: ${title}`,
      text: [
        `${customer.name} (${customer.phone}, ${customer.email})`,
        `${LEAD_TYPE_LABELS[type]} for ${title} (${formatPrice(vehicle.price)})`,
        when && `When: ${when}`,
        message && `Message: ${message}`,
        `Open: ${siteUrl(`/admin/leads/${lead.id}`)}`,
      ]
        .filter(Boolean)
        .join("\n"),
      sms: `New ${LEAD_TYPE_LABELS[type].toLowerCase()}: ${title}${when ? `, ${when}` : ""}. ${customer.name} ${customer.phone}`,
    });
    await confirmToCustomer(customer.email, {
      subject: isAppointment ? `Your ${LEAD_TYPE_LABELS[type].toLowerCase()} is booked` : "We've received your question",
      text: isAppointment
        ? `Hi ${customer.name},\n\nThanks for booking a ${LEAD_TYPE_LABELS[type].toLowerCase()} of the ${title} on ${when}. We'll contact you shortly to confirm.\n\nManage your bookings: ${siteUrl("/account")}`
        : `Hi ${customer.name},\n\nThanks for your question about the ${title}. A member of our team will reply soon.`,
    });
  });

  revalidatePath("/account");
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message: isAppointment
      ? `You're booked in for ${when}. We'll be in touch to confirm, and you can manage it from your account.`
      : "Thanks! Your question has been sent and we'll reply soon.",
  };
}

export async function cancelBooking(fd: FormData): Promise<void> {
  const customer = await getCustomer();
  if (!customer) redirect("/login?next=/account");
  const id = String(fd.get("leadId") ?? "");
  const lead = await db.lead.findFirst({
    where: { id, customerId: customer.id, status: { not: "CLOSED" } },
    include: { vehicle: true },
  });
  if (!lead) return;
  await db.$transaction([
    db.lead.update({ where: { id }, data: { status: "CLOSED" } }),
    db.leadActivity.create({ data: { leadId: id, kind: "STATUS", content: "Cancelled by the customer online" } }),
  ]);
  after(() =>
    notifyStaff("lead", {
      subject: `Cancelled: ${LEAD_TYPE_LABELS[lead.type].toLowerCase()} by ${lead.name}`,
      text: `${lead.name} cancelled their ${LEAD_TYPE_LABELS[lead.type].toLowerCase()}${lead.vehicle ? ` of the ${vehicleTitle(lead.vehicle)}` : ""} on ${formatAppointment(lead.appointmentDate, lead.appointmentTime)}.`,
      sms: `Cancelled: ${lead.name}, ${formatAppointment(lead.appointmentDate, lead.appointmentTime)}`,
    }),
  );
  revalidatePath("/account");
  revalidatePath("/admin", "layout");
}

// ─── General contact form (no account needed) ────────────────────────────────

export async function sendContactMessage(_: FormState, fd: FormData): Promise<FormState> {
  // Honeypot: real people never see or fill the "website" field.
  if (String(fd.get("website") ?? "") !== "") return { ok: true, message: "Thanks, we'll be in touch soon." };
  if (!rateLimit(`contact:${await clientIp()}`, 5, 60 * 60_000))
    return { error: "You've sent a few messages already. Please call us if it's urgent." };

  const parsed = parseForm(contactSchema, fd);
  if (parsed.state) return parsed.state;
  const customer = await getCustomer();
  const lead = await db.lead.create({ data: { type: "CONTACT", ...parsed.data, customerId: customer?.id } });

  after(() =>
    notifyStaff("lead", {
      subject: `New message from ${lead.name}`,
      text: `${lead.name} (${lead.phone}, ${lead.email})\n\n${lead.message}\n\nOpen: ${siteUrl(`/admin/leads/${lead.id}`)}`,
      sms: `New website message from ${lead.name} ${lead.phone}`,
    }),
  );
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Thanks for getting in touch. We'll reply as soon as we can." };
}

// ─── Sell your car ───────────────────────────────────────────────────────────

const MAX_SELL_PHOTOS = 20;

export async function submitSellRequest(_: FormState, fd: FormData): Promise<FormState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Please sign in to continue." };
  if (!rateLimit(`sell:${customer.id}`, 5, 24 * 60 * 60_000))
    return { error: "You've submitted several cars today. Please contact us directly." };

  const parsed = parseForm(sellRequestSchema, fd, { outstandingFinance: checkbox(fd, "outstandingFinance") });
  if (parsed.state) return { ...parsed.state, error: `${parsed.state?.error} Photos need to be re-selected.` };

  const photos = uploadedFiles(fd, "photos");
  if (photos.length === 0)
    return { error: "Please add at least one photo of your car.", fieldErrors: { photos: "Add at least one photo" } };
  if (photos.length > MAX_SELL_PHOTOS)
    return { error: `Please add at most ${MAX_SELL_PHOTOS} photos.`, fieldErrors: { photos: "Too many photos" } };

  let keys: string[];
  try {
    keys = await saveImages(photos, "sell-requests");
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message, fieldErrors: { photos: e.message } };
    throw e;
  }

  const request = await db.sellRequest.create({
    data: {
      ...parsed.data,
      customerId: customer.id,
      images: { create: keys.map((key, position) => ({ key, position })) },
    },
  });

  const car = `${request.year} ${request.make} ${request.model}`;
  after(async () => {
    await notifyStaff("sellRequest", {
      subject: `Car offered to buy: ${car} (${request.registration})`,
      text: `${customer.name} (${customer.phone}, ${customer.email}) wants to sell their ${car}, ${request.mileage.toLocaleString("en-GB")} miles, asking ${formatPrice(request.askingPrice)}.\n\nOpen: ${siteUrl(`/admin/sell-requests/${request.id}`)}`,
      sms: `Car offered: ${car}, asking ${formatPrice(request.askingPrice)}. ${customer.name} ${customer.phone}`,
    });
    await confirmToCustomer(customer.email, {
      subject: "We've received your car details",
      text: `Hi ${customer.name},\n\nThanks for sending us the details of your ${car}. We'll review them and get back to you. You can check the status any time: ${siteUrl("/account")}`,
    });
  });

  revalidatePath("/admin", "layout");
  redirect("/account?notice=sell-submitted#sell");
}
