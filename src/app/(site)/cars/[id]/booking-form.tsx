"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Car, Loader2, MessageSquare } from "lucide-react";
import { createBooking } from "@/actions/site";
import { ActionForm, FieldError, SubmitButton, TextAreaField, useFormCtx } from "@/components/form";

type Kind = "VIEWING" | "TEST_DRIVE" | "ENQUIRY";

const TABS: { kind: Kind; label: string; icon: typeof Car }[] = [
  { kind: "VIEWING", label: "Viewing", icon: CalendarDays },
  { kind: "TEST_DRIVE", label: "Test drive", icon: Car },
  { kind: "ENQUIRY", label: "Question", icon: MessageSquare },
];

export function BookingForm({
  vehicleId,
  minDate,
  maxDate,
  canBook,
}: {
  vehicleId: string;
  minDate: string;
  maxDate: string;
  /** false when the car is reserved: questions only. */
  canBook: boolean;
}) {
  const [kind, setKind] = useState<Kind>(canBook ? "VIEWING" : "ENQUIRY");
  const tabs = canBook ? TABS : TABS.filter((t) => t.kind === "ENQUIRY");

  return (
    <ActionForm action={createBooking} className="space-y-4" resetOnSuccess>
      <input type="hidden" name="vehicleId" value={vehicleId} />
      <input type="hidden" name="type" value={kind} />

      {tabs.length > 1 && (
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
          {tabs.map(({ kind: k, label, icon: Icon }) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => setKind(k)}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium transition ${kind === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      )}

      {kind !== "ENQUIRY" && <SlotPicker vehicleId={vehicleId} minDate={minDate} maxDate={maxDate} />}

      <TextAreaField
        name="message"
        label={kind === "ENQUIRY" ? "Your question" : "Anything we should know? (optional)"}
        rows={3}
        required={kind === "ENQUIRY"}
        placeholder={kind === "ENQUIRY" ? "e.g. Is part exchange possible? When was the cambelt changed?" : "e.g. I'd like to bring my part-exchange"}
      />

      <SubmitButton className="btn btn-primary btn-lg w-full">
        {kind === "VIEWING" ? "Book viewing" : kind === "TEST_DRIVE" ? "Book test drive" : "Send question"}
      </SubmitButton>
    </ActionForm>
  );
}

function SlotPicker({ vehicleId, minDate, maxDate }: { vehicleId: string; minDate: string; maxDate: string }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const { state } = useFormCtx();

  // After a successful booking, clear the picker (adjusting state during
  // render when the action result changes, per React docs).
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.ok) {
      setTime("");
      setDate("");
      setSlots(null);
    }
  }

  async function pickDate(value: string) {
    setDate(value);
    setTime("");
    if (!value) return setSlots(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}/slots?date=${value}`);
      setSlots(res.ok ? ((await res.json()) as { slots: string[] }).slots : []);
    } catch {
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="appointmentDate" className="label">
          Date <span className="text-red-500">*</span>
        </label>
        <input
          id="appointmentDate"
          name="appointmentDate"
          type="date"
          required
          min={minDate}
          max={maxDate}
          value={date}
          onChange={(e) => pickDate(e.target.value)}
          className="input"
        />
        <FieldError name="appointmentDate" />
      </div>

      <input type="hidden" name="appointmentTime" value={time} />
      {date && (
        <div>
          <span className="label">
            Time <span className="text-red-500">*</span>
          </span>
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking availability…
            </p>
          ) : slots && slots.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTime(s)}
                  aria-pressed={time === s}
                  className={`rounded-lg border px-2 py-2 text-sm font-medium transition ${time === s ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-brand-400"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              No times available on this day (we may be closed or fully booked). Please choose another date.
            </p>
          )}
          <FieldError name="appointmentTime" />
        </div>
      )}
    </div>
  );
}

export function SignInToBook({ returnTo }: { returnTo: string }) {
  const next = encodeURIComponent(returnTo);
  return (
    <div className="space-y-3 text-center">
      <p className="text-sm text-slate-600">
        Create a free account or sign in to book a viewing, arrange a test drive or ask us a question about this car.
      </p>
      <Link href={`/signup?next=${next}`} className="btn btn-primary btn-lg w-full">
        Create account
      </Link>
      <Link href={`/login?next=${next}`} className="btn btn-secondary w-full">
        I already have an account
      </Link>
    </div>
  );
}
