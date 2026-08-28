"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavigationSettings } from "@/lib/settings";

// PRD-navigasi: menu mengikuti visibility Site Settings.
// Referensi tampilan mirip Masjid Istiqlal (https://www.istiqlal.or.id/)
const NAV_ITEMS = [
  { href: "/", label: "Home", visible: () => true },
  { href: "/blog", label: "Artikel", visible: (n: NavigationSettings) => n.articles },
  { href: "/kajian", label: "Kajian", visible: (n: NavigationSettings) => n.kajian },
  { href: "/jadwal-azan", label: "Jadwal Azan", visible: (n: NavigationSettings) => n.azan },
  { href: "/keuangan", label: "Keuangan", visible: (n: NavigationSettings) => n.finance },
] as const;

export default function SiteHeader({
  siteName,
  logoUrl,
  iconUrl,
  nav,
}: {
  siteName: string;
  logoUrl?: string;
  iconUrl?: string;
  nav: NavigationSettings;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items = NAV_ITEMS.filter((it) => it.visible(nav));

  // lock body scroll when drawer open (PRD §13)
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const isActive = (href: string) => pathname === href;

  // PRD-navigasi §27 — tombol nav pakai color vars dari site settings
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

        {/* Desktop nav — horizontal full-width link style (mirip IMSI) */}
        <nav className="hidden md:block" aria-label="Main navigation">
          <ul className="flex items-center gap-1.5 text-sm font-medium">
            {items.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={`nav-btn rounded-sm px-3 py-2 text-sm font-medium transition-all duration-150 hover:text-[color:var(--site-nav-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    isActive(n.href)
                      ? "nav-active border-b-2 border-[color:var(--site-nav-active)]"
                      : "border-transparent border-b-2 hover:border-[color:var(--site-nav-hover)]"
                  }`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
            {/* Donasi badge di kanan (mirip IMSI) — optional */}
            <li>
              <Link
                href="/keuangan"
                className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition-transform hover:scale-105"
              >
                Donasi
              </Link>
            </li>
          </ul>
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

      {/* Mobile drawer — masuk dari kanan */}
      <div
        id="mobile-navigation"
        className={`md:hidden fixed inset-y-0 right-0 z-40 w-72 max-w-[85vw] transform border-l bg-[color:var(--header-bg)] shadow-lg transition-transform duration-250 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mobile-nav flex h-full flex-col gap-1 p-6 pt-14">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setOpen(false)}
            className="self-end text-sm underline"
          >
            ✕ Tutup
          </button>
          <ul className="flex flex-col gap-1 text-sm font-medium">
            {items.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={`nav-btn block rounded-lg px-3 py-2 transition-colors ${
                    isActive(n.href) ? "nav-active bg-emerald-50" : "hover:bg-neutral-100"
                  }}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
    </header>
  );
}
