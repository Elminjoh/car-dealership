import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkPreviewCode, hasPreviewAccess, previewEnabled, previewToken } from "@/lib/preview";

const env = { ...process.env };

beforeEach(() => {
  process.env.AUTH_SECRET = "test-secret-that-is-definitely-long-enough-1234";
});
afterEach(() => {
  process.env = { ...env };
});

describe("preview mode", () => {
  it("is off when PREVIEW_PASSWORD is empty, and then lets everyone in", () => {
    process.env.PREVIEW_PASSWORD = "  ";
    expect(previewEnabled()).toBe(false);
    expect(hasPreviewAccess(undefined)).toBe(true);
    expect(checkPreviewCode("anything")).toBe(false);
  });

  it("accepts the code regardless of case and surrounding spaces", () => {
    process.env.PREVIEW_PASSWORD = "Bonnet-Clutch-482";
    expect(previewEnabled()).toBe(true);
    expect(checkPreviewCode("  BONNET-clutch-482 ")).toBe(true);
    expect(checkPreviewCode("bonnet-clutch-483")).toBe(false);
    expect(checkPreviewCode("")).toBe(false);
  });

  it("only accepts a cookie made from the current code and secret", () => {
    process.env.PREVIEW_PASSWORD = "garage-keys-100";
    const cookie = previewToken("garage-keys-100");
    expect(hasPreviewAccess(cookie)).toBe(true);
    expect(hasPreviewAccess(undefined)).toBe(false);
    expect(hasPreviewAccess(cookie.slice(0, -1) + "x")).toBe(false);

    process.env.PREVIEW_PASSWORD = "new-code-200";
    expect(hasPreviewAccess(cookie)).toBe(false);

    process.env.PREVIEW_PASSWORD = "garage-keys-100";
    process.env.AUTH_SECRET = "a-different-secret-that-is-also-long-enough-99";
    expect(hasPreviewAccess(cookie)).toBe(false);
  });
});
