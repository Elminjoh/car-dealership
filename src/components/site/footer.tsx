import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { summariseHours } from "@/lib/hours";
import type { Settings } from "@/lib/settings";

export function SiteFooter({ settings }: { settings: Settings }) {
  return (
    <footer className="mt-20 border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-bold text-white">{settings.dealershipName}</p>
          <p className="mt-2 text-sm">{settings.tagline}</p>
        </div>
        <div className="space-y-3 text-sm">
          <p className="font-semibold text-white">Visit us</p>
          <p className="flex gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="whitespace-pre-line">{settings.address}</span>
          </p>
          {settings.mapUrl && (
            <a href={settings.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-brand-300 hover:text-brand-200">
              Get directions →
            </a>
          )}
        </div>
        <div className="space-y-3 text-sm">
          <p className="font-semibold text-white">Get in touch</p>
          <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-white">
            <Phone className="h-4 w-4" aria-hidden /> {settings.phone}
          </a>
          <a href={`mailto:${settings.email}`} className="flex items-center gap-2 hover:text-white">
            <Mail className="h-4 w-4" aria-hidden /> {settings.email}
          </a>
        </div>
        <div className="text-sm">
          <p className="mb-3 flex items-center gap-2 font-semibold text-white">
            <Clock className="h-4 w-4" aria-hidden /> Opening hours
          </p>
          <dl className="space-y-1">
            {summariseHours(settings.hours).map((row) => (
              <div key={row.days} className="flex justify-between gap-4">
                <dt>{row.days}</dt>
                <dd className="text-white">{row.hours}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.dealershipName}. All rights reserved.
          </p>
          <div className="flex gap-4">
            <Link href="/cars" className="hover:text-slate-300">
              Cars for sale
            </Link>
            <Link href="/sell" className="hover:text-slate-300">
              Sell your car
            </Link>
            <Link href="/admin/login" className="hover:text-slate-300">
              Staff login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
