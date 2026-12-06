import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { getSettings } from "@/lib/settings";
import { PreviewBadge } from "@/components/preview";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader name={settings.dealershipName} phone={settings.phone} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
      <PreviewBadge />
    </div>
  );
}
