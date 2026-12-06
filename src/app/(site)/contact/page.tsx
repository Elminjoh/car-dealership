import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getCustomer } from "@/lib/auth/customer";
import { getSettings } from "@/lib/settings";
import { DAY_LABELS, DAYS } from "@/lib/hours";
import { sendContactMessage } from "@/actions/site";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/form";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const [settings, customer] = await Promise.all([getSettings(), getCustomer()]);

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold tracking-tight">Contact us</h1>
      <p className="mt-2 text-slate-600">Questions about a car, finance or part exchange? We&apos;re happy to help.</p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem]">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Send us a message</h2>
          <ActionForm action={sendContactMessage} resetOnSuccess>
            {/* Honeypot for bots: hidden from people and screen readers */}
            <div className="hidden" aria-hidden>
              <label>
                Website <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField name="name" label="Name" defaultValue={customer?.name} autoComplete="name" required />
              <TextField name="phone" type="tel" label="Phone" defaultValue={customer?.phone} autoComplete="tel" required />
            </div>
            <TextField name="email" type="email" label="Email" defaultValue={customer?.email} autoComplete="email" required />
            <TextAreaField name="message" label="Message" rows={5} required />
            <SubmitButton>Send message</SubmitButton>
          </ActionForm>
        </section>

        <aside className="space-y-4">
          <div className="card space-y-4 p-5 text-sm">
            <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 font-semibold hover:text-brand-700">
              <Phone className="h-5 w-5 text-brand-600" aria-hidden /> {settings.phone}
            </a>
            <a href={`mailto:${settings.email}`} className="flex items-center gap-3 hover:text-brand-700">
              <Mail className="h-5 w-5 text-brand-600" aria-hidden /> {settings.email}
            </a>
            <div className="flex gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <div>
                <p className="whitespace-pre-line">{settings.address}</p>
                {settings.mapUrl && (
                  <a href={settings.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-brand-700">
                    Get directions →
                  </a>
                )}
              </div>
            </div>
          </div>
          <div className="card p-5 text-sm">
            <p className="mb-3 flex items-center gap-2 font-semibold">
              <Clock className="h-5 w-5 text-brand-600" aria-hidden /> Opening hours
            </p>
            <dl className="space-y-1.5">
              {DAYS.map((d) => (
                <div key={d} className="flex justify-between">
                  <dt className="text-slate-600">{DAY_LABELS[d]}</dt>
                  <dd className="font-medium">
                    {settings.hours[d].closed ? "Closed" : `${settings.hours[d].open} – ${settings.hours[d].close}`}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
