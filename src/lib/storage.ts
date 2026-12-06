import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Uploaded photos/videos are stored on local disk under UPLOAD_DIR and served
// by /media/[...key]. To use S3 / R2 / Supabase Storage instead, replace
// saveUpload, deleteUpload and the media route; nothing else touches the disk.

export const UPLOAD_ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR || "storage/uploads");

export type UploadFolder = "vehicles" | "videos" | "sell-requests" | "promotions";

/** Files in these folders are only served to staff with the right permission. */
export const PRIVATE_FOLDERS: Partial<Record<UploadFolder, true>> = { "sell-requests": true };

export const MAX_IMAGE_MB = 10;
export const MAX_VIDEO_MB = 50;
export const MAX_FILES_PER_UPLOAD = 30;

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

export const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml", // demo images created by the seed script only; never accepted as uploads
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

export class UploadError extends Error {}

/** Check the file's real signature, not just the browser-supplied MIME type. */
function signatureMatches(bytes: Buffer, ext: string): boolean {
  const hex = bytes.subarray(0, 12).toString("hex");
  switch (ext) {
    case "jpg":
      return hex.startsWith("ffd8ff");
    case "png":
      return hex.startsWith("89504e47");
    case "gif":
      return hex.startsWith("47494638");
    case "webp":
      return hex.startsWith("52494646") && bytes.subarray(8, 12).toString("ascii") === "WEBP";
    case "mp4":
    case "mov":
      return bytes.subarray(4, 8).toString("ascii") === "ftyp";
    case "webm":
      return hex.startsWith("1a45dfa3");
    default:
      return false;
  }
}

export async function saveUpload(file: File, folder: UploadFolder, kind: "image" | "video" = "image"): Promise<string> {
  const ext = (kind === "image" ? IMAGE_TYPES : VIDEO_TYPES)[file.type];
  if (!ext) {
    throw new UploadError(
      kind === "image"
        ? `"${file.name}" isn't a supported image (use JPG, PNG or WebP).`
        : `"${file.name}" isn't a supported video (use MP4 or WebM).`,
    );
  }
  const maxMb = kind === "image" ? MAX_IMAGE_MB : MAX_VIDEO_MB;
  if (file.size > maxMb * 1024 * 1024) throw new UploadError(`"${file.name}" is larger than ${maxMb} MB.`);

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!signatureMatches(bytes, ext)) throw new UploadError(`"${file.name}" doesn't look like a valid ${kind}.`);

  const key = `${folder}/${Date.now().toString(36)}-${randomBytes(8).toString("hex")}.${ext}`;
  const full = resolveKey(key)!;
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes);
  return key;
}

/** Save several images; if any fails, delete the ones already written. */
export async function saveImages(files: File[], folder: UploadFolder): Promise<string[]> {
  if (files.length > MAX_FILES_PER_UPLOAD)
    throw new UploadError(`Please upload at most ${MAX_FILES_PER_UPLOAD} photos at a time.`);
  const keys: string[] = [];
  try {
    for (const file of files) keys.push(await saveUpload(file, folder, "image"));
    return keys;
  } catch (e) {
    await Promise.all(keys.map(deleteUpload));
    throw e;
  }
}

/** Map a storage key to a path inside UPLOAD_ROOT, rejecting traversal. */
export function resolveKey(key: string): string | null {
  if (!/^[a-z-]+\/[\w.-]+$/.test(key) || key.includes("..")) return null;
  const full = path.resolve(/*turbopackIgnore: true*/ UPLOAD_ROOT, key);
  return full.startsWith(UPLOAD_ROOT + path.sep) ? full : null;
}

export async function deleteUpload(key: string | null | undefined): Promise<void> {
  const full = key ? resolveKey(key) : null;
  if (full) await unlink(full).catch(() => undefined);
}
