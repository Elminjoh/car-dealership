import type { Vehicle } from "@prisma/client";
import type { FormState } from "@/lib/form";
import { toDateInput } from "@/lib/format";
import {
  BODY_LABELS,
  COMMON_FEATURES,
  CONDITION_LABELS,
  FUEL_LABELS,
  optionsOf,
  SERVICE_HISTORY_LABELS,
  TRANSMISSION_LABELS,
  VEHICLE_STATUS_LABELS,
} from "@/lib/labels";
import {
  ActionForm,
  CheckboxField,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/form";
import { ImageInput } from "@/components/image-input";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/** Full vehicle form (add + edit). Photos are only part of it when adding. */
export function VehicleForm({
  action,
  vehicle,
  features = [],
  submitLabel,
}: {
  action: Action;
  vehicle?: Vehicle;
  features?: string[];
  submitLabel: string;
}) {
  const v = vehicle;
  const thisYear = new Date().getFullYear();
  const common = new Set<string>(COMMON_FEATURES);
  const extra = features.filter((f) => !common.has(f));

  return (
    <ActionForm action={action} className="space-y-6">
      <Section title="Listing">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TextField name="make" label="Make" defaultValue={v?.make} required placeholder="Ford" />
          <TextField name="model" label="Model" defaultValue={v?.model} required placeholder="Focus" />
          <TextField name="variant" label="Variant / trim" defaultValue={v?.variant ?? ""} placeholder="1.0 EcoBoost Titanium" />
          <TextField name="price" label="Price (£)" defaultValue={v?.price} inputMode="numeric" required />
          <SelectField name="status" label="Status" options={optionsOf(VEHICLE_STATUS_LABELS)} defaultValue={v?.status ?? "AVAILABLE"} required />
          <TextField
            name="registration"
            label="Registration"
            defaultValue={v?.registration ?? ""}
            hint="Internal only, never shown on the website."
          />
        </div>
        <CheckboxField name="featured" label="Feature on the homepage" defaultChecked={v?.featured} />
      </Section>

      <Section title="Specification">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TextField name="year" label="Year" type="number" min={1950} max={thisYear + 1} defaultValue={v?.year} required />
          <TextField name="mileage" label="Mileage" inputMode="numeric" defaultValue={v?.mileage} required />
          <SelectField name="fuelType" label="Fuel" options={optionsOf(FUEL_LABELS)} defaultValue={v?.fuelType ?? ""} placeholder="Choose…" required />
          <SelectField
            name="transmission"
            label="Transmission"
            options={optionsOf(TRANSMISSION_LABELS)}
            defaultValue={v?.transmission ?? ""}
            placeholder="Choose…"
            required
          />
          <SelectField name="bodyType" label="Body type" options={optionsOf(BODY_LABELS)} defaultValue={v?.bodyType ?? ""} placeholder="Choose…" required />
          <TextField name="doors" label="Doors" type="number" min={1} max={9} defaultValue={v?.doors ?? 5} required />
          <TextField name="seats" label="Seats" type="number" min={1} max={60} defaultValue={v?.seats ?? ""} />
          <TextField name="engineSize" label="Engine size (litres)" inputMode="decimal" defaultValue={v?.engineSize ?? ""} placeholder="1.6" />
          <TextField name="colour" label="Colour" defaultValue={v?.colour ?? ""} />
          <SelectField name="condition" label="Condition" options={optionsOf(CONDITION_LABELS)} defaultValue={v?.condition ?? "GOOD"} required />
        </div>
        <TextAreaField
          name="description"
          label="Description"
          rows={6}
          defaultValue={v?.description}
          hint="Shown on the car's page. Leave a blank line between paragraphs."
        />
      </Section>

      <Section title="History">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <TextField name="previousOwners" label="Previous owners" type="number" min={0} defaultValue={v?.previousOwners ?? ""} />
          <TextField name="keys" label="Keys" type="number" min={0} max={10} defaultValue={v?.keys ?? ""} />
          <TextField name="motExpiry" label="MOT expiry" type="date" defaultValue={toDateInput(v?.motExpiry)} />
          <SelectField
            name="serviceHistory"
            label="Service history"
            options={optionsOf(SERVICE_HISTORY_LABELS)}
            defaultValue={v?.serviceHistory ?? ""}
            placeholder="Not specified"
          />
        </div>
        <TextAreaField
          name="serviceNotes"
          label="Service record"
          rows={4}
          defaultValue={v?.serviceNotes}
          placeholder={"Mar 2025 · 42,100 miles · Full service (main dealer)\nFeb 2024 · 35,800 miles · Interim service, new brake pads"}
          hint="One entry per line; shown as a timeline on the website."
        />
        <CheckboxField name="accidentFree" label="No accidents recorded" defaultChecked={v ? v.accidentFree : true} />
        <TextAreaField
          name="accidentHistory"
          label="Accident / damage details"
          rows={3}
          defaultValue={v?.accidentHistory}
          hint="Untick the box above and describe any recorded damage or repairs."
        />
      </Section>

      <Section title="Features">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {COMMON_FEATURES.map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="feature" value={f} defaultChecked={features.includes(f)} className="h-4 w-4 accent-brand-600" />
              {f}
            </label>
          ))}
        </div>
        <TextField
          name="extraFeatures"
          label="Other features"
          defaultValue={extra.join(", ")}
          placeholder="Heated steering wheel, Head-up display"
          hint="Separate with commas."
        />
      </Section>

      <Section title={v ? "Video" : "Photos & video"}>
        {!v && <ImageInput name="photos" hint="Add up to 30 photos; the first is the cover. You can reorder them after saving." />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            name="videoUrl"
            label="YouTube / Vimeo link"
            type="url"
            defaultValue={v?.videoUrl ?? ""}
            placeholder="https://youtu.be/…"
          />
          <div>
            <label htmlFor="video" className="label">
              {v?.videoKey ? "Replace uploaded video" : "Or upload a video"}
            </label>
            <input id="video" name="video" type="file" accept="video/mp4,video/webm,video/quicktime" className="input py-2" />
            <p className="hint">MP4 or WebM, up to 50 MB.</p>
          </div>
        </div>
      </Section>

      <div className="sticky bottom-16 z-10 flex justify-end rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur lg:bottom-4">
        <SubmitButton className="btn btn-primary btn-lg">{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}
