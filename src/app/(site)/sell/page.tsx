import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Camera, HandCoins, PhoneCall } from "lucide-react";
import { getCustomer } from "@/lib/auth/customer";
import { submitSellRequest } from "@/actions/site";
import {
  CONDITION_LABELS,
  FUEL_LABELS,
  optionsOf,
  SERVICE_HISTORY_LABELS,
  TRANSMISSION_LABELS,
} from "@/lib/labels";
import {
  ActionForm,
  CheckboxField,
  FieldError,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/form";
import { ImageInput } from "@/components/image-input";

export const metadata: Metadata = { title: "Sell your car" };

export default async function SellPage() {
  const customer = await getCustomer();
  const thisYear = new Date().getFullYear();

  return (
    <div className="container-page py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">Sell your car to us</h1>
        <p className="mt-2 text-slate-600">
          Tell us about your car, add some photos and the price you&apos;re looking for. Our team will review it and get back to
          you. There&apos;s no obligation.
        </p>
      </div>

      <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { icon: Camera, title: "Add details & photos", text: "Takes about 3 minutes" },
          { icon: BadgeCheck, title: "We review", text: "Usually within a working day" },
          { icon: PhoneCall, title: "We contact you", text: "To discuss or arrange an inspection" },
          { icon: HandCoins, title: "Get paid", text: "Fast, secure payment" },
        ].map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="card flex items-start gap-3 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {i + 1}. {title}
              </p>
              <p className="text-xs text-slate-500">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      {!customer ? (
        <div className="card mt-8 max-w-2xl p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Create a free account to continue</h2>
          <p className="mt-1 text-sm text-slate-600">
            We&apos;ll keep your details on file so we can contact you about your car, and you can track our offer from your
            account.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/signup?next=/sell" className="btn btn-primary">
              Create account
            </Link>
            <Link href="/login?next=/sell" className="btn btn-secondary">
              Sign in
            </Link>
          </div>
        </div>
      ) : (
        <ActionForm action={submitSellRequest} className="mt-8 max-w-3xl space-y-6">
          <section className="card space-y-5 p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Your car</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                name="registration"
                label="Registration"
                placeholder="AB12 CDE"
                autoCapitalize="characters"
                required
              />
              <TextField name="year" label="Year" type="number" inputMode="numeric" min={1950} max={thisYear + 1} required />
              <TextField name="make" label="Make" placeholder="e.g. Ford" required />
              <TextField name="model" label="Model" placeholder="e.g. Focus" required />
              <TextField name="variant" label="Variant / trim" placeholder="e.g. 1.0 EcoBoost Titanium" />
              <TextField name="colour" label="Colour" />
              <TextField name="mileage" label="Mileage" inputMode="numeric" placeholder="e.g. 45,000" required />
              <SelectField name="fuelType" label="Fuel type" options={optionsOf(FUEL_LABELS)} placeholder="Choose…" required />
              <SelectField
                name="transmission"
                label="Gearbox"
                options={optionsOf(TRANSMISSION_LABELS)}
                placeholder="Choose…"
                required
              />
              <SelectField
                name="condition"
                label="Overall condition"
                options={optionsOf(CONDITION_LABELS).filter((o) => o.value !== "NEW")}
                placeholder="Choose…"
                required
              />
            </div>
          </section>

          <section className="card space-y-5 p-5 sm:p-6">
            <h2 className="text-lg font-semibold">History</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectField
                name="serviceHistory"
                label="Service history"
                options={optionsOf(SERVICE_HISTORY_LABELS)}
                placeholder="Not sure"
              />
              <TextField name="previousOwners" label="Previous owners" type="number" min={0} max={50} inputMode="numeric" />
              <TextField name="keys" label="Number of keys" type="number" min={0} max={10} inputMode="numeric" />
            </div>
            <TextAreaField
              name="accidentHistory"
              label="Accident or damage history"
              rows={3}
              placeholder="Leave blank if none. Mention any bodywork, scratches, warning lights, etc."
            />
            <CheckboxField name="outstandingFinance" label="There is outstanding finance on this car" />
          </section>

          <section className="card space-y-5 p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Photos & price</h2>
            <div>
              <ImageInput
                name="photos"
                max={20}
                hint="Up to 20 photos: front, back, both sides, interior, dashboard (showing mileage) and any damage."
              />
              <FieldError name="photos" />
            </div>
            <TextField
              name="askingPrice"
              label="Price you're looking for (£)"
              inputMode="numeric"
              placeholder="e.g. 7,500"
              required
              className="sm:max-w-xs"
            />
            <TextAreaField name="description" label="Anything else we should know?" rows={4} />
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Only our team can see your submission. We&apos;ll contact you on {customer.phone} or {customer.email}.
            </p>
            <SubmitButton className="btn btn-primary btn-lg">Send to dealership</SubmitButton>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
