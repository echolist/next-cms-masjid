import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getSiteSettings, resolveCssVars } from "@/lib/settings";
import { getMainMenuTree } from "@/lib/menu";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    title: { default: s.general.siteName || "Masjid CMS", template: `%s | ${s.general.siteName}` },
    description:
      s.general.tagline ||
      "Website resmi masjid: artikel, jadwal kajian, jadwal azan, dan laporan keuangan.",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // PRD §46 — settings fetched once at root layout, applied as CSS vars
  const settings = await getSiteSettings();
  const { general, appearance, navigation } = settings;
  const cssVars = resolveCssVars(appearance);
  const styleVars = Object.fromEntries(Object.entries(cssVars).map(([k, v]) => [k, v])) as React.CSSProperties;

  // PRD-navigasi-dinamis §8/§9 — dynamic main menu tree (falls back to [] → legacy static nav)
  const menu = await getMainMenuTree();

  return (
    <html lang="id">
      <head>
        {general.iconUrl ? <link rel="icon" href={general.iconUrl} /> : null}
      </head>
      <body
        className={`site-body flex min-h-screen flex-col antialiased ${appearance.background?.image ? "has-bg-image" : ""}`}
        style={styleVars}
      >
        {appearance.background?.image && (
          <div
            aria-hidden
            className="fixed inset-0 -z-10"
            style={{
              backgroundImage: cssVars["--site-bg-image"],
              backgroundSize: cssVars["--site-bg-size"],
              backgroundPosition: cssVars["--site-bg-position"],
            }}
          >
            <div className="absolute inset-0" style={{ background: `rgba(255,255,255,${1 - Number(cssVars["--site-bg-overlay"] ?? 0.6)})` }} />
          </div>
        )}
        <SiteHeader siteName={general.siteName} logoUrl={general.logoUrl || undefined} iconUrl={general.iconUrl || undefined} nav={navigation} menu={menu} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">{children}</main>
        <SiteFooter siteName={general.siteName} menu={menu} />
      </body>
    </html>
  );
}
