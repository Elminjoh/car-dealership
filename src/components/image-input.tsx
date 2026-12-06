"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";

const MAX_DIMENSION = 2000;
const JPEG_QUALITY = 0.82;

/**
 * Shrink a phone photo (often 4–8 MB) to a ~300 KB JPEG before upload,
 * honouring EXIF rotation. Falls back to the original file if the browser
 * can't decode it (e.g. HEIC on Chrome); the server then validates it.
 */
async function resizeImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000 && /jpe?g|webp/.test(file.type)) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // flatten PNG transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Multi-photo picker with previews; resizes images in the browser. */
export function ImageInput({
  name,
  label = "Photos",
  hint,
  max = 30,
  multiple = true,
}: {
  name: string;
  label?: string;
  hint?: string;
  max?: number;
  multiple?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const picked = Array.from(input.files ?? []);
    const files = picked.slice(0, max);
    setNote(picked.length > max ? `Only the first ${max} photos will be uploaded.` : null);
    setBusy(true);
    const resized = await Promise.all(files.map(resizeImage));
    const dt = new DataTransfer();
    resized.forEach((f) => dt.items.add(f));
    input.files = dt.files;
    setPreviews(resized.map((f) => URL.createObjectURL(f)));
    setBusy(false);
  }

  return (
    <div>
      <span className="label">{label}</span>
      <label
        htmlFor={name}
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600 transition hover:border-brand-400 hover:bg-brand-50/40"
      >
        {busy ? <Loader2 className="h-6 w-6 animate-spin text-brand-600" /> : <ImagePlus className="h-6 w-6 text-slate-400" />}
        <span className="font-medium text-slate-800">
          {busy ? "Preparing photos…" : previews.length ? `${previews.length} photo(s) selected, tap to change` : "Tap to add photos"}
        </span>
        <span className="text-xs text-slate-500">{hint ?? "JPG, PNG or WebP. Large photos are resized automatically."}</span>
      </label>
      <input
        ref={inputRef}
        id={name}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple={multiple}
        onChange={onChange}
        className="sr-only"
      />
      {note && <p className="hint text-amber-700">{note}</p>}
      {previews.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {previews.map((src, i) => (
            <img key={src} src={src} alt={`Selected photo ${i + 1}`} className="aspect-[4/3] w-full rounded-md object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}
