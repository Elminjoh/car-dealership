"use client";

import { useCallback, useEffect, useState } from "react";
import { Car, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

/** Main photo with arrows + thumbnails, and a full-screen lightbox. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;

  const go = useCallback((delta: number) => setIndex((i) => (i + delta + count) % count), [count]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  // Basic swipe support for phones.
  const [touchX, setTouchX] = useState<number | null>(null);
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => setTouchX(e.touches[0]!.clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0]!.clientX - touchX;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      setTouchX(null);
    },
  };

  if (count === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
        <Car className="h-24 w-24" aria-hidden />
      </div>
    );
  }

  return (
    <div>
      <div className="group relative overflow-hidden rounded-2xl bg-slate-900" {...swipe}>
        <button type="button" onClick={() => setOpen(true)} className="block w-full cursor-zoom-in" aria-label="Open full-screen gallery">
          <img src={images[index]} alt={`${title}: photo ${index + 1} of ${count}`} className="aspect-[4/3] w-full object-cover" />
        </button>
        {count > 1 && (
          <>
            <ArrowButton side="left" onClick={() => go(-1)} />
            <ArrowButton side="right" onClick={() => go(1)} />
          </>
        )}
        <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-2">
          <span className="rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
            {index + 1} / {count}
          </span>
          <span className="rounded-md bg-black/60 p-1.5 text-white">
            <Expand className="h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </div>

      {count > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              className={`shrink-0 overflow-hidden rounded-lg ring-2 transition ${i === index ? "ring-brand-600" : "ring-transparent opacity-70 hover:opacity-100"}`}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
            >
              <img src={src} alt="" loading="lazy" className="h-16 w-24 object-cover sm:h-20 sm:w-28" />
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95" role="dialog" aria-modal="true" aria-label={`${title} photos`}>
          <div className="flex items-center justify-between p-4 text-white">
            <span className="text-sm">
              {index + 1} / {count}
            </span>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-white/10" aria-label="Close">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 pb-6" {...swipe}>
            <img src={images[index]} alt={`${title}: photo ${index + 1} of ${count}`} className="max-h-full max-w-full object-contain" />
            {count > 1 && (
              <>
                <ArrowButton side="left" onClick={() => go(-1)} large />
                <ArrowButton side="right" onClick={() => go(1)} large />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ArrowButton({ side, onClick, large }: { side: "left" | "right"; onClick: () => void; large?: boolean }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 -translate-y-1/2 ${side === "left" ? "left-3" : "right-3"} rounded-full bg-white/90 text-slate-900 shadow-lg transition hover:bg-white ${large ? "p-3" : "p-2 opacity-90 sm:opacity-0 sm:group-hover:opacity-100"}`}
    >
      <Icon className={large ? "h-6 w-6" : "h-5 w-5"} />
    </button>
  );
}
