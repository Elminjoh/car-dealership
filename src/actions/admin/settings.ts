"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { checkbox, parseForm, type FormState } from "@/lib/form";
import { DAY_LABELS, DAYS, isTime, toMinutes, type OpeningHours } from "@/lib/hours";
import { emailConfigured, sendEmail, sendSms, smsConfigured } from "@/lib/notify";
import { getSettings, splitList } from "@/lib/settings";
import { dealershipSchema, notificationSchema } from "@/lib/validation";

async function save(data: Parameters<typeof db.siteSettings.update>[0]["data"]) {
  await getSettings(); // make sure the row exists
  await db.siteSettings.update({ where: { id: 1 }, data });
  revalidatePath("/", "layout");
}

export async function updateDealership(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("settings.manage");
  const parsed = parseForm(dealershipSchema, fd);
  if (parsed.state) return parsed.state;
  await save({ ...parsed.data, mapUrl: parsed.data.mapUrl ?? null });
  return { ok: true, message: "Dealership details saved." };
}

export async function updateHours(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("settings.manage");
  const hours = {} as OpeningHours;
  const fieldErrors: Record<string, string> = {};
  for (const day of DAYS) {
    const closed = checkbox(fd, `${day}_closed`);
    const open = String(fd.get(`${day}_open`) ?? "");
    const close = String(fd.get(`${day}_close`) ?? "");
    if (!closed && (!isTime(open) || !isTime(close) || toMinutes(close) <= toMinutes(open)))
      fieldErrors[`${day}_open`] = `${DAY_LABELS[day]}: closing time must be after opening time`;
    hours[day] = { closed, open: isTime(open) ? open : "09:00", close: isTime(close) ? close : "17:00" };
  }
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted days.", fieldErrors };
  await save({ openingHours: JSON.stringify(hours) });
  return { ok: true, message: "Opening hours saved. Booking slots now follow these hours." };
}

export async function updateNotifications(_: FormState, fd: FormData): Promise<FormState> {
  await requireStaff("settings.manage");
  const parsed = parseForm(notificationSchema, fd, {
    notifyOnLead: checkbox(fd, "notifyOnLead"),
    notifyOnSellRequest: checkbox(fd, "notifyOnSellRequest"),
    smsEnabled: checkbox(fd, "smsEnabled"),
    customerConfirmations: checkbox(fd, "customerConfirmations"),
  });
  if (parsed.state) return parsed.state;
  await save(parsed.data);
  return { ok: true, message: "Notification settings saved." };
}

export async function sendTestNotification(): Promise<FormState> {
  await requireStaff("settings.manage");
  const s = await getSettings();
  const emails = splitList(s.notifyEmails);
  const numbers = s.smsEnabled ? splitList(s.smsNumbers) : [];
  if (!emails.length && !numbers.length) return { error: "Add at least one email address or SMS number first." };
  await Promise.all([
    sendEmail(emails, {
      subject: `Test alert from ${s.dealershipName}`,
      text: "This is a test. New leads and sell-my-car requests will be sent here.",
    }),
    sendSms(numbers, `Test alert from ${s.dealershipName}`),
  ]);
  const notes = [
    emails.length && (emailConfigured() ? `email sent to ${emails.length} address(es)` : "email logged to the server console (SMTP not configured)"),
    numbers.length && (smsConfigured() ? `SMS sent to ${numbers.length} number(s)` : "SMS logged to the server console (Twilio not configured)"),
  ].filter(Boolean);
  return { ok: true, message: `Test sent: ${notes.join("; ")}.` };
}
