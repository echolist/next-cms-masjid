import Link from "next/link";
import type { NavigationSettings } from "@/lib/settings";
import type { MenuNode } from "@/lib/menu";

export default function SiteFooter({
  siteName,
  menu,
}: {
  siteName: string;
  menu: MenuNode[];
}) {
  // Use menu tree root items; fallback to legacy static when empty
  const items: { href: string; label: string }[] =
    menu.length > 0
      ? menu.map((n) => ({
          href: n.url && n.url.startsWith("http") ? n.url : n.url || "/",
          label: n.title,
        }))
      : ([
          { href: "/", label: "Home" },
          { href: "/blog", label: "Artikel" },
          { href: "/kajian", label: "Kajian" },
        ] as { href: string; label: string }[]);

  return (
    <footer className="site-footer mt-12 border-t py-6 text-center text-sm text-[color:var(--footer-text)]">
      <div className="mb-2 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {items.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            target={n.href.startsWith("http") ? "_blank" : undefined}
            rel={n.href.startsWith("http") ? "noopener noreferrer" : undefined}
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