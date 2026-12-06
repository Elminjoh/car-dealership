"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form";
import { PREVIEW_COOKIE, PREVIEW_MAX_AGE, checkPreviewCode, previewPassword, previewToken } from "@/lib/preview";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/urls";

export async function enterPreview(_prev: FormState, formData: FormData): Promise<FormState> {
  // First visit lands on the guide, which explains what to try.
  const next = safeNext(formData.get("next"), "/preview");
  const code = previewPassword();
  if (!code) redirect(next);

  if (!rateLimit(`preview:${await clientIp()}`, 10, 10 * 60_000)) {
    return { error: "Too many attempts. Please wait a few minutes and try again." };
  }
  if (!checkPreviewCode(String(formData.get("code") ?? ""))) {
    return { fieldErrors: { code: "That access code isn't right. Check the message you were sent." } };
  }

  (await cookies()).set(PREVIEW_COOKIE, previewToken(code), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PREVIEW_MAX_AGE,
  });
  redirect(next);
}
