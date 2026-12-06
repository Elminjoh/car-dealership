import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { getSettings, splitList } from "./settings";

// Email (SMTP) and SMS (Twilio) alerts. Without credentials in .env, messages
// are written to the server console instead, so nothing breaks in development.
// Never throws: a failed alert must not fail a customer's booking.

type Message = { subject: string; text: string };

export const emailConfigured = () => Boolean(process.env.SMTP_HOST);
export const smsConfigured = () =>
  Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);

let transporter: Transporter | undefined;
function transport(): Transporter {
  const port = Number(process.env.SMTP_PORT || 587);
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

export async function sendEmail(to: string | string[], msg: Message): Promise<void> {
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!recipients.length) return;
  if (!emailConfigured()) {
    console.info(`[email → ${recipients.join(", ")}] ${msg.subject}\n${msg.text}\n`);
    return;
  }
  try {
    await transport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: recipients.join(", "),
      subject: msg.subject,
      text: msg.text,
    });
  } catch (err) {
    console.error("[email] send failed:", err);
  }
}

export async function sendSms(to: string[], body: string): Promise<void> {
  if (!to.length) return;
  if (!smsConfigured()) {
    console.info(`[sms → ${to.join(", ")}] ${body}\n`);
    return;
  }
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  await Promise.all(
    to.map(async (number) => {
      try {
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
          method: "POST",
          headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ To: number, From: process.env.TWILIO_FROM!, Body: body.slice(0, 600) }),
        });
        if (!res.ok) console.error("[sms] send failed:", res.status, await res.text());
      } catch (err) {
        console.error("[sms] send failed:", err);
      }
    }),
  );
}

/** Alert staff about a new lead or sell request, according to Admin → Settings. */
export async function notifyStaff(event: "lead" | "sellRequest", msg: Message & { sms: string }): Promise<void> {
  try {
    const s = await getSettings();
    if (!(event === "lead" ? s.notifyOnLead : s.notifyOnSellRequest)) return;
    await Promise.all([
      sendEmail(splitList(s.notifyEmails), msg),
      s.smsEnabled ? sendSms(splitList(s.smsNumbers), msg.sms) : undefined,
    ]);
  } catch (err) {
    console.error("[notify] failed:", err);
  }
}

/** Confirmation email to the customer, if enabled in settings. */
export async function confirmToCustomer(email: string, msg: Message): Promise<void> {
  try {
    const s = await getSettings();
    if (!s.customerConfirmations) return;
    await sendEmail(email, {
      subject: msg.subject,
      text: `${msg.text}\n\n${s.dealershipName}\n${s.phone}\n${s.address.replace(/\n/g, ", ")}`,
    });
  } catch (err) {
    console.error("[notify] customer confirmation failed:", err);
  }
}

export function siteUrl(path = ""): string {
  return `${(process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "")}${path}`;
}
