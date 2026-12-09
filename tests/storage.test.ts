import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// A tiny but valid JPEG header, enough to pass the signature check.
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8]);
const jpegFile = () => new File([JPEG], "car.jpg", { type: "image/jpeg" });

async function readAll(stream: ReadableStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const tmp = mkdtempSync(path.join(tmpdir(), "dealer-storage-"));
process.env.UPLOAD_DIR = path.join(tmp, "uploads");

afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function exercise() {
  const storage = await import("@/lib/storage");
  const key = await storage.saveUpload(jpegFile(), "vehicles");
  expect(key).toMatch(/^vehicles\/[\w-]+\.jpg$/);

  const file = await storage.openUpload(key);
  expect(file?.size).toBe(JPEG.length);
  expect(await readAll(file!.stream())).toEqual(JPEG);
  expect(await readAll(file!.stream(2, 5))).toEqual(JPEG.subarray(2, 6));

  await storage.deleteUpload(key);
  expect(await storage.openUpload(key)).toBeNull();
  return key;
}

describe("storage on local disk (not on Netlify)", () => {
  it("saves, reads, reads a range and deletes", async () => {
    delete process.env.NETLIFY_BLOBS_CONTEXT;
    vi.resetModules();
    await exercise();
  });

  it("rejects keys that try to escape the upload folder", async () => {
    const { openUpload, isValidKey } = await import("@/lib/storage");
    expect(isValidKey("../secret.txt")).toBe(false);
    expect(isValidKey("vehicles/../../x.jpg")).toBe(false);
    expect(await openUpload("vehicles/../../x.jpg")).toBeNull();
  });

  it("never deletes demo photos", async () => {
    const { isValidKey } = await import("@/lib/storage");
    expect(isValidKey("demo/vehicles/seed-1-1.svg")).toBe(false);
  });
});

describe("storage on Netlify (Netlify Blobs)", () => {
  let server: { stop: () => Promise<void> };

  beforeAll(async () => {
    const { BlobsServer } = await import("@netlify/blobs/server");
    const blobs = new BlobsServer({ directory: path.join(tmp, "blobs"), token: "test-token" });
    const { port } = await blobs.start();
    server = blobs;
    const url = `http://localhost:${port}`;
    process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(
      JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, siteID: "test-site", token: "test-token" }),
    ).toString("base64");
  });

  afterAll(async () => {
    delete process.env.NETLIFY_BLOBS_CONTEXT;
    await server?.stop();
  });

  it("saves, reads, reads a range and deletes", async () => {
    vi.resetModules();
    await exercise();
  });
});
