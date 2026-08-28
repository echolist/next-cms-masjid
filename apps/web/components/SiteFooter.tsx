import Link from "next/link";
import type { NavigationSettings } from "@/lib/settings";

export default function SiteFooter({ siteName, nav }: { siteName: string; nav: NavigationSettings }) {
  const items = [
    { href: "/", label: "Home", visible: () => true },
    { href: "/blog", label: "Artikel", visible: (n: NavigationSettings) => n.articles },
    { href: "/kajian", label: "Kajian", visible: (n: NavigationSettings) => n.kajian },
    { href: "/jadwal-azan", label: "Jadwal Azan", visible: (n: NavigationSettings) => n.azan },
    { href: "/keuangan", label: "Keuangan", visible: (n: NavigationSettings) => n.finance },
  ].filter((it) => it.visible(nav)) as { href: string; label: string }[];

  return (
    <footer className="site-footer mt-12 border-t py-6 text-center text-sm text-[color:var(--footer-text)]">
      <div className="mb-2 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {items.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="nav-btn text-sm font-medium text-[color:var(--site-nav-normal)] hover:text-[color:var(--site-nav-hover)] focus:outline-none"
          >
            {n.label}
          </Link>
        ))}
      </div>
      © {new Date().getFullYear()} {siteName} — Blog &amp; Manajemen Masjid
    </footer>
  );
}
