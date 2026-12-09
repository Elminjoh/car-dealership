// Client-safe helpers for uploaded files (served by src/app/media/[...key]/route.ts).

export function mediaUrl(key: string): string {
  // Demo photos from prisma/seed.ts ship with the site as static files in public/demo/,
  // so they work on any host, whichever database the demo data was loaded into.
  if (key.startsWith("demo/")) return `/${key}`;
  return `/media/${key}`;
}

/** YouTube/Vimeo watch link → embeddable URL, or null if not recognised. */
export function videoEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === "youtube.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.match(/^\/(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
