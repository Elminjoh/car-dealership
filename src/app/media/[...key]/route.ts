import { staffWith } from "@/lib/auth/staff";
import { CONTENT_TYPES, isValidKey, openUpload, PRIVATE_FOLDERS, type UploadFolder } from "@/lib/storage";

// Serves uploaded files (from disk or Netlify Blobs, see src/lib/storage.ts).
// Sell-my-car photos are private (admins only); everything else is public.
// Supports Range requests so videos can seek.

export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!isValidKey(key)) return new Response("Not found", { status: 404 });

  const folder = key.split("/")[0] as UploadFolder;
  const isPrivate = Boolean(PRIVATE_FOLDERS[folder]);
  if (isPrivate && !(await staffWith("sellRequests.manage"))) return new Response("Not found", { status: 404 });

  const file = await openUpload(key);
  if (!file) return new Response("Not found", { status: 404 });
  const { size } = file;

  const ext = key.split(".").pop()!.toLowerCase();
  const headers = new Headers({
    "Content-Type": CONTENT_TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });

  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) {
      headers.set("Content-Range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(file.stream(start, end), { status: 206, headers });
  }

  headers.set("Content-Length", String(size));
  return new Response(file.stream(), { headers });
}
