import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSettings } from "@/lib/settings";

// Every page (and its <title>) reads the dealership's settings and stock from the
// database, so render on request rather than at build time. This also means
// `next build` never needs a database, which hosts like Netlify don't provide.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `${s.dealershipName} | ${s.tagline}`, template: `%s | ${s.dealershipName}` },
    description: s.heroSubtitle,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
