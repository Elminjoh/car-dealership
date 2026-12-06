import { CheckCircle2, CircleAlert } from "lucide-react";
import { requireStaff } from "@/lib/auth/staff";
import { getSettings } from "@/lib/settings";
import { DAY_LABELS, DAYS } from "@/lib/hours";
import { emailConfigured, smsConfigured } from "@/lib/notify";
import { sendTestNotification, updateDealership, updateHours, updateNotifications } from "@/actions/admin/settings";
import { ActionForm, CheckboxField, FieldError, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireStaff("settings.manage");
  const s = await getSettings();
  const email = emailConfigured();
  const sms = smsConfigured();

  return (
    <>
      <PageHeader title="Settings" description="Dealership details, opening hours and alerts." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Dealership details</h2>
          <ActionForm action={updateDealership} className="space-y-4">
            <TextField name="dealershipName" label="Dealership name" defaultValue={s.dealershipName} required />
            <TextField name="tagline" label="Tagline" defaultValue={s.tagline} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField name="phone" label="Phone" type="tel" defaultValue={s.phone} required />
              <TextField name="email" label="Public email" type="email" defaultValue={s.email} required />
            </div>
            <TextAreaField name="address" label="Address" rows={3} defaultValue={s.address} required />
            <TextField name="mapUrl" label="Google Maps link" type="url" defaultValue={s.mapUrl ?? ""} placeholder="https://maps.app.goo.gl/…" />
            <SubmitButton>Save details</SubmitButton>
          </ActionForm>
        </section>

        <section className="card p-5">
          <h2 className="mb-1 font-semibold">Opening hours</h2>
          <p className="mb-4 text-sm text-slate-500">Shown on the website and used for viewing/test-drive booking slots.</p>
          <ActionForm action={updateHours} className="space-y-2">
            {DAYS.map((d) => (
              <div key={d}>
                <div className="grid grid-cols-[6.5rem_1fr_1fr_auto] items-center gap-2">
                  <span className="text-sm font-medium">{DAY_LABELS[d]}</span>
                  <input type="time" name={`${d}_open`} defaultValue={s.hours[d].open} className="input py-2" aria-label={`${DAY_LABELS[d]} opening time`} />
                  <input type="time" name={`${d}_close`} defaultValue={s.hours[d].close} className="input py-2" aria-label={`${DAY_LABELS[d]} closing time`} />
                  <label className="flex items-center gap-1.5 text-sm text-slate-600">
                    <input type="checkbox" name={`${d}_closed`} defaultChecked={s.hours[d].closed} className="h-4 w-4 accent-brand-600" /> Closed
                  </label>
                </div>
                <FieldError name={`${d}_open`} />
              </div>
            ))}
            <div className="pt-2">
              <SubmitButton>Save hours</SubmitButton>
            </div>
          </ActionForm>
        </section>

        <section className="card p-5 xl:col-span-2">
          <h2 className="mb-1 font-semibold">Notifications</h2>
          <p className="mb-4 text-sm text-slate-500">Get an email and/or text when a customer books, asks a question or offers you their car.</p>
          <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ProviderStatus ok={email} label="Email (SMTP)" hint="Set SMTP_HOST, SMTP_USER, SMTP_PASS in .env" />
            <ProviderStatus ok={sms} label="SMS (Twilio)" hint="Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM in .env" />
          </div>
          <ActionForm action={updateNotifications} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TextField
                name="notifyEmails"
                label="Send staff alerts to (emails)"
                defaultValue={s.notifyEmails}
                placeholder="owner@example.com, sales@example.com"
                hint="Separate with commas."
              />
              <TextField
                name="smsNumbers"
                label="Send SMS alerts to (mobile numbers)"
                defaultValue={s.smsNumbers}
                placeholder="+447700900123"
                hint="International format, separated by commas."
              />
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <CheckboxField name="notifyOnLead" label="New bookings, enquiries and messages" defaultChecked={s.notifyOnLead} />
              <CheckboxField name="notifyOnSellRequest" label="New sell-my-car submissions" defaultChecked={s.notifyOnSellRequest} />
              <CheckboxField name="smsEnabled" label="Also send alerts by SMS" defaultChecked={s.smsEnabled} />
              <CheckboxField
                name="customerConfirmations"
                label="Email customers a confirmation"
                hint="When they book or submit their car."
                defaultChecked={s.customerConfirmations}
              />
            </div>
            <SubmitButton>Save notification settings</SubmitButton>
          </ActionForm>
          <ActionForm action={sendTestNotification} className="mt-4 border-t border-slate-100 pt-4">
            <SubmitButton className="btn btn-secondary btn-sm">Send a test alert</SubmitButton>
          </ActionForm>
        </section>
      </div>
    </>
  );
}

function ProviderStatus({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div className={`flex items-start gap-2 rounded-lg p-3 text-sm ${ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
      <div>
        <p className="font-medium">
          {label}: {ok ? "connected" : "not connected"}
        </p>
        {!ok && <p className="text-xs">Alerts are written to the server log until you {hint.charAt(0).toLowerCase() + hint.slice(1)}.</p>}
      </div>
    </div>
  );
}
