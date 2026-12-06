import type { z } from "zod";

/** What every server action bound to a form returns. */
export type FormState =
  | {
      ok?: boolean;
      message?: string;
      error?: string;
      fieldErrors?: Record<string, string>;
    }
  | undefined;

/** First error message per field, keyed by field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    out[key] ??= issue.message;
  }
  return out;
}

/** FormData → plain object of string values (files and repeated keys ignored). */
export function formValues(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of fd.entries()) {
    if (typeof value === "string" && !(key in out)) out[key] = value;
  }
  return out;
}

/** Validate a form against a schema; returns data or a FormState with errors. */
export function parseForm<S extends z.ZodType>(
  schema: S,
  fd: FormData,
  extra: Record<string, unknown> = {},
): { data: z.output<S>; state?: undefined } | { data?: undefined; state: NonNullable<FormState> } {
  const result = schema.safeParse({ ...formValues(fd), ...extra });
  if (result.success) return { data: result.data };
  return { state: { error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(result.error) } };
}

/** Checkbox inputs are only present in FormData when ticked. */
export function checkbox(fd: FormData, name: string): boolean {
  const v = fd.get(name);
  return v === "on" || v === "true" || v === "1";
}

/** Non-empty uploaded files for an <input type="file" multiple>. */
export function uploadedFiles(fd: FormData, name: string): File[] {
  return fd.getAll(name).filter((v): v is File => typeof v === "object" && v !== null && "size" in v && v.size > 0);
}
