"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavigationSettings } from "@/lib/settings";
import type { MenuNode } from "@/lib/menu";

// Legacy static fallback (PRD §13 — do not break existing nav when menu empty/api down).
const FALLBACK_ITEMS = [
  { href: "/", label: "Home", visible: () => true },
  { href: "/blog", label: "Artikel", visible: (n: NavigationSettings) => n.articles },
  { href: "/kajian", label: "Kajian", visible: (n: NavigationSettings) => n.kajian },
  { href: "/jadwal-azan", label: "Jadwal Azan", visible: (n: NavigationSettings) => n.azan },
  { href: "/keuangan", label: "Keuangan", visible: (n: NavigationSettings) => n.finance },
] as const;

type FlatNav = { href: string; label: string };

function toHref(node: MenuNode): string {
  if (node.url) return node.url;
  if (node.type === "POST" && node.objectId) return `/blog/${node.objectId}`;
  if (node.type === "CATEGORY" && node.objectId) return `/blog?category=${node.objectId}`;
  return "#";
}

export default function SiteHeader({
  siteName,
  logoUrl,
  iconUrl,
  nav,
  menu,
}: {
  siteName: string;
  logoUrl?: string;
  iconUrl?: string;
  nav: NavigationSettings;
  menu: MenuNode[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openSub, setOpenSub] = useState<Record<string, boolean>>({});

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  // Tree from API, else legacy static
  const tree = menu.length > 0
    ? menu
    : FALLBACK_ITEMS.filter((it) => it.visible(nav)).map((it) => ({
        id: it.href, menuId: "", parentId: null, type: "CUSTOM_LINK", title: it.label, url: it.href,
        target: "SELF", cssClass: null, sortOrder: 0, status: "ACTIVE", children: [],
      })) as unknown as MenuNode[];

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  // Desktop recursive dropdown
  function DesktopSubmenu(nodes: MenuNode[], depth: number) {
    if (!nodes?.length) return null;
    return (
      <ul className={depth === 0 ? "flex items-center gap-1.5 text-sm font-medium" : "min-w-44 rounded-lg border bg-[color:var(--header-bg)] p-1 shadow-lg"}>
        {nodes.map((n) => {
          const href = toHref(n);
          const kids = n.children || [];
          const isChild = depth > 0;
          return (
            <li key={n.id} className="group relative">
              <Link
                href={href}
                target={n.target === "BLANK" ? "_blank" : undefined}
                rel={n.target === "BLANK" ? "noopener noreferrer" : undefined}
                className={`nav-btn flex items-center gap-1 rounded-sm px-3 py-2 transition-all duration-150 hover:text-[color:var(--site-nav-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  isActive(href)
                    ? "nav-active border-b-2 border-[color:var(--site-nav-active)]"
                    : "border-transparent border-b-2 hover:border-[color:var(--site-nav-hover)]"
                }`}
              >
                {n.title}
                {kids.length > 0 && <span className="text-[9px] opacity-60">▾</span>}
              </Link>
              {kids.length > 0 && (
                <div
                  className={`absolute z-20 hidden pt-1 group-hover:block ${
                    isChild ? "left-full top-0 pl-1" : "left-0 top-full"
                  }`}
                >
                  {DesktopSubmenu(kids, depth + 1)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  // Mobile recursive expandable
  function MobileSubmenu(nodes: MenuNode[], depth: number) {
    return (
      <ul className={depth === 0 ? "flex flex-col gap-1 text-sm font-medium" : "ml-3 border-l pl-3"}>
        {nodes.map((n) => {
          const href = toHref(n);
          const kids = n.children || [];
          const expanded = !!openSub[n.id];
          return (
            <li key={n.id}>
              <div className="flex items-center justify-between">
                <Link
                  href={href}
                  onClick={() => {
                    if (kids.length === 0) setOpen(false);
                  }}
                  className={`nav-btn block flex-1 rounded px-3 py-2 ${isActive(href) ? "bg-emerald-50" : "hover:bg-neutral-100"}`}
                >
                  {n.title}
                </Link>
                {kids.length > 0 && (
                  <button
                    onClick={() => setOpenSub({ ...openSub, [n.id]: !expanded })}
                    aria-label={`Toggle ${n.title}`}
                    className="px-2 py-1 text-xs"
                  >
                    {expanded ? "▾" : "▸"}
                  </button>
                )}
              </div>
              {expanded && kids.length > 0 && MobileSubmenu(kids, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <header className="site-header sticky top-0 z-30 border-b bg-[color:var(--header-bg)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        {/* Logo / Nama Masjid — kiri */}
        <Link href="/" className="flex min-w-0 items-center gap-2">
          {iconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={iconUrl} alt="" className="h-8 w-8 shrink-0 rounded object-contain" />
          ) : (
            <span className="text-2xl">🕌</span>
          )}
          <span className="hidden min-w-0 truncate text-xl font-bold sm:inline-block" style={{ color: "var(--site-nav-normal)" }}>
            {siteName}
          </span>
        </Link>

        {/* Desktop nav — recursive dropdown */}
        <nav className="hidden md:block" aria-label="Main navigation">
          {DesktopSubmenu(tree, 0)}
        </nav>

        {/* Hamburger — mobile only */}
        <button
          type="button"
          aria-label="Buka menu navigasi"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open)}
          className="md:hidden flex h-9 w-9 shrink-0 items-center justify-center text-[color:var(--site-nav-normal)] hover:bg-neutral-100 focus:ring-2 focus:ring-offset-2 focus:outline-none"
        >
          <span className="sr-only">Menu</span>
          <span className="relative block h-5 w-5">
            <span className={`absolute left-0 top-0 h-0.5 w-5 rounded bg-current transition-transform duration-200 ${open ? "rotate-45 translate-y-1.5" : ""}`} />
            <span className={`absolute left-0 top-2 h-0.5 w-5 rounded bg-current transition-opacity duration-200 ${open ? "opacity-0" : "opacity-100"}`} />
            <span className={`absolute left-0 bottom-0 h-0.5 w-5 rounded bg-current transition-transform duration-200 ${open ? "-rotate-45 -translate-y-1.5" : ""}`} />
          </span>
        </button>
      </div>

      {/* Mobile drawer — full-height right sidebar, scroll inside (PRD §2/§3 mobile overlay) */}
      <div
        id="mobile-navigation"
        className={`md:hidden fixed inset-y-0 right-0 z-40 flex h-screen w-72 max-w-[85vw] transform flex-col border-l bg-[color:var(--header-bg)] shadow-lg transition-transform duration-250 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex-1 overflow-y-auto px-4 py-6 pt-14">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setOpen(false)}
            className="mb-4 self-end text-sm underline"
          >
            ✕ Tutup
          </button>
          {MobileSubmenu(tree, 0)}
        </div>
      </div>

      {/* Overlay — taps outside or Escape closes drawer */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          aria-hidden="true"
        />
      )}
    </header>
  );
}