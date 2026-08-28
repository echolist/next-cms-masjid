"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { API_URL } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { mergeAppearance } from "@/lib/settings";

// ---------- Types (mirror lib/settings) ----------
type General = { siteName: string; tagline: string; logoUrl: string; iconUrl: string };
type Appearance = {
  theme: "LIGHT" | "DARK" | "CUSTOM";
  background: {
    type: "SOLID" | "GRADIENT" | "IMAGE";
    color: string;
    gradient: { from: string; to: string; direction: string } | null;
    image: { url: string; overlay: number; size: string; position: string } | null;
  };
  colors: { title: string; body: string; header: string; footer: string; link: string;
    nav: { normal: string; hover: string; active: string; mobile: string } };
};
type Homepage = {
  enabled: boolean;
  title: string;
  description: string;
  image: string | null;
  showPrayerSchedule: boolean;
  alignment: "LEFT" | "CENTER" | "RIGHT";
};
type Navigation = { articles: boolean; kajian: boolean; azan: boolean; finance: boolean };

const TABS = ["General", "Appearance", "Homepage", "Navigation"] as const;
type Tab = (typeof TABS)[number];

const GRADIENT_DIRS: Record<string, string> = {
  TO_RIGHT: "90deg", TO_LEFT: "270deg", TO_BOTTOM: "180deg", TO_TOP: "0deg", DIAGONAL: "135deg",
};

function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  const lin = [((n >> 16) & 255), ((n >> 8) & 255), n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
const textOn = (hex: string) => (luminance(hex) > 0.55 ? "#1F2937" : "#F9FAFB");

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<Tab>("General");
  const [general, setGeneral] = useState<General>({ siteName: "", tagline: "", logoUrl: "", iconUrl: "" });
  const [appearance, setAppearance] = useState<Appearance>({
    theme: "LIGHT",
    background: { type: "SOLID", color: "#FFFFFF", gradient: null, image: null },
    colors: { title: "#111827", body: "#374151", header: "#FFFFFF", footer: "#111827", link: "#2563EB",
      nav: { normal: "#1E293B", hover: "#10B981", active: "#10B981", mobile: "#10B981" } },
  });
  const [homepage, setHomepage] = useState<Homepage>({
    enabled: true, title: "", description: "", image: null, showPrayerSchedule: true, alignment: "CENTER",
  });
  const [navigation, setNavigation] = useState<Navigation>({ articles: true, kajian: true, azan: true, finance: true });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/settings`)
      .then((r) => r.json())
      .then((j) => {
        if (j.success) {
          if (j.data.general) setGeneral(j.data.general);
          if (j.data.appearance) setAppearance(mergeAppearance(j.data.appearance));
          if (j.data.homepage) setHomepage(j.data.homepage);
          if (j.data.navigation) setNavigation(j.data.navigation);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const save = useCallback(async (section: string, body: unknown) => {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(`${API_URL}/settings/${section}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(body),
      });
      const j = await res.json();
      setMessage(j.success ? "Tersimpan ✓" : `Gagal: ${j?.error?.message ?? res.status}`);
    } catch {
      setMessage("Gagal: tidak dapat menghubungi server");
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 3000);
    }
  }, []);

  // ---------- Realtime preview values (PRD §36) ----------
  const previewStyle = useMemo(() => {
    const bg = appearance.background;
    let background: string = bg.color;
    if (bg.type === "GRADIENT" && bg.gradient)
      background = `linear-gradient(${GRADIENT_DIRS[bg.gradient.direction] ?? "180deg"}, ${bg.gradient.from}, ${bg.gradient.to})`;
    return {
      "--p-bg": background,
      "--p-title": appearance.colors.title,
      "--p-body": appearance.colors.body,
      "--p-link": appearance.colors.link,
      "--p-header": appearance.colors.header,
      "--p-footer": appearance.colors.footer,
      "--p-nav-normal": appearance.colors.nav.normal,
      "--p-nav-hover": appearance.colors.nav.hover,
      "--p-nav-active": appearance.colors.nav.active,
    } as React.CSSProperties;
  }, [appearance]);

  if (loading) return <p className="opacity-60">Memuat…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pengaturan Situs</h1>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-3 py-2 text-sm ${tab === t ? "border-b-2 border-emerald-600 font-semibold text-emerald-700" : "opacity-60 hover:opacity-100"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {message && <p className="text-sm text-emerald-700">{message}</p>}

      {/* ===== General ===== */}
      {tab === "General" && (
        <form
          onSubmit={(e) => { e.preventDefault(); save("general", general); }}
          className="grid max-w-xl grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2"
        >
          <label className="text-sm">Nama Situs
            <input required value={general.siteName} onChange={(e) => setGeneral({ ...general, siteName: e.target.value })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <label className="text-sm">Tagline
            <input value={general.tagline} onChange={(e) => setGeneral({ ...general, tagline: e.target.value })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <label className="text-sm sm:col-span-2">URL Logo (banner)
            <input placeholder="https://…" value={general.logoUrl} onChange={(e) => setGeneral({ ...general, logoUrl: e.target.value })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <label className="text-sm sm:col-span-2">URL Icon (favicon)
            <input placeholder="https://…" value={general.iconUrl} onChange={(e) => setGeneral({ ...general, iconUrl: e.target.value })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <div className="sm:col-span-2"><SaveBtn saving={saving} /></div>
        </form>
      )}

      {/* ===== Appearance ===== */}
      {tab === "Appearance" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <form
            onSubmit={(e) => { e.preventDefault(); save("appearance", appearance); }}
            className="space-y-3 rounded-lg border p-4"
          >
            {/* Theme */}
            <div className="flex gap-2">
              {(["LIGHT", "DARK", "CUSTOM"] as const).map((t) => (
                <button key={t} type="button"
                  onClick={() => {
                    if (t === "LIGHT") setAppearance({
                      theme: "LIGHT",
                      background: { type: "SOLID", color: "#FFFFFF", gradient: null, image: null },
                      colors: { title: "#111827", body: "#374151", header: "#FFFFFF", footer: "#111827", link: "#2563EB",
                        nav: { normal: "#1E293B", hover: "#10B981", active: "#10B981", mobile: "#10B981" } },
                    });
                    else if (t === "DARK") setAppearance({
                      theme: "DARK",
                      background: { type: "SOLID", color: "#111827", gradient: null, image: null },
                      colors: { title: "#F9FAFB", body: "#D1D5DB", header: "#0B1120", footer: "#0B1120", link: "#60A5FA",
                        nav: { normal: "#F9FAFB", hover: "#6EE7B7", active: "#6EE7B7", mobile: "#F9FAFB" } },
                    });
                    else setAppearance({ ...appearance, theme: "CUSTOM" });
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${appearance.theme === t ? "bg-emerald-700 text-white" : "border opacity-70"}`}
                >{t}</button>
              ))}
            </div>

            {/* Background type */}
            <div className="flex items-center gap-3 text-sm">
              <span>Background:</span>
              {(["SOLID", "GRADIENT", "IMAGE"] as const).map((bt) => (
                <label key={bt} className="flex items-center gap-1">
                  <input type="radio" checked={appearance.background.type === bt} onChange={() => setAppearance({ ...appearance, background: { ...appearance.background, type: bt } })} />
                  {bt}
                </label>
              ))}
            </div>

            {appearance.background.type === "SOLID" && (
              <ColorField label="Warna Background" value={appearance.background.color} onChange={(v) => setAppearance({ ...appearance, background: { ...appearance.background, color: v } })} />
            )}

            {appearance.background.type === "GRADIENT" && (
              <div className="grid grid-cols-1 gap-2 rounded border p-3 sm:grid-cols-3">
                <ColorField label="From" value={appearance.background.gradient?.from ?? "#FFFFFF"} onChange={(v) => setAppearance({ ...appearance, background: { ...appearance.background, gradient: { from: v, to: appearance.background.gradient?.to ?? "#F3F4F6", direction: appearance.background.gradient?.direction ?? "TO_BOTTOM" } } })} />
                <ColorField label="To" value={appearance.background.gradient?.to ?? "#F3F4F6"} onChange={(v) => setAppearance({ ...appearance, background: { ...appearance.background, gradient: { from: appearance.background.gradient?.from ?? "#FFFFFF", to: v, direction: appearance.background.gradient?.direction ?? "TO_BOTTOM" } } })} />
                <label className="text-sm">Direction
                  <select value={appearance.background.gradient?.direction ?? "TO_BOTTOM"} onChange={(e) => setAppearance({ ...appearance, background: { ...appearance.background, gradient: { from: appearance.background.gradient?.from ?? "#FFFFFF", to: appearance.background.gradient?.to ?? "#F3F4F6", direction: e.target.value } } })} className="mt-1 w-full rounded border px-2 py-1.5">
                    {Object.keys(GRADIENT_DIRS).map((d) => <option key={d}>{d}</option>)}
                  </select>
                </label>
              </div>
            )}

            {appearance.background.type === "IMAGE" && (
              <div className="space-y-2 rounded border p-3">
                <label className="block text-sm">URL Image
                  <input value={appearance.background.image?.url ?? ""} placeholder="https://…" onChange={(e) => setAppearance({ ...appearance, background: { ...appearance.background, image: { url: e.target.value, overlay: appearance.background.image?.overlay ?? 0.4, size: "cover", position: "center" } } })} className="mt-1 w-full rounded border px-2 py-1.5" />
                </label>
                <label className="block text-sm">Overlay ({appearance.background.image?.overlay ?? 0.4})
                  <input type="range" min="0" max="1" step="0.05" value={appearance.background.image?.overlay ?? 0.4} onChange={(e) => appearance.background.image && setAppearance({ ...appearance, background: { ...appearance.background, image: { ...appearance.background.image, overlay: Number(e.target.value) } } })} className="w-full" />
                </label>
              </div>
            )}

            {/* Colors */}
            <fieldset className="grid grid-cols-1 gap-2 rounded border p-3 sm:grid-cols-2">
              <legend className="px-1 text-xs uppercase opacity-60">Warna</legend>
              {(Object.keys(appearance.colors).filter((k) => k !== "nav") as (keyof Omit<Appearance["colors"], "nav">)[]).map((k) => (
                <ColorField key={k} label={{ title: "Judul", body: "Body", header: "Header", footer: "Footer", link: "Link" }[k]} value={appearance.colors[k]} onChange={(v) => setAppearance({ ...appearance, colors: { ...appearance.colors, [k]: v } })} />
              ))}
           </fieldset>

            {/* Nav button colors (PRD-navigasi §40) */}
            <fieldset className="grid grid-cols-1 gap-2 rounded border p-3 sm:grid-cols-2">
              <legend className="px-1 text-xs uppercase opacity-60">Warna Tombol Menu</legend>
              <ColorField label="Normal" value={appearance.colors.nav.normal} onChange={(v) => setAppearance({ ...appearance, colors: { ...appearance.colors, nav: { ...appearance.colors.nav, normal: v } } })} />
              <ColorField label="Hover" value={appearance.colors.nav.hover} onChange={(v) => setAppearance({ ...appearance, colors: { ...appearance.colors, nav: { ...appearance.colors.nav, hover: v } } })} />
              <ColorField label="Active" value={appearance.colors.nav.active} onChange={(v) => setAppearance({ ...appearance, colors: { ...appearance.colors, nav: { ...appearance.colors.nav, active: v } } })} />
              <ColorField label="Mobile" value={appearance.colors.nav.mobile} onChange={(v) => setAppearance({ ...appearance, colors: { ...appearance.colors, nav: { ...appearance.colors.nav, mobile: v } } })} />
           </fieldset>

            <SaveBtn saving={saving} />
          </form>

          {/* Live preview (PRD §36) */}
          <div>
            <p className="mb-1 text-xs uppercase tracking-wide opacity-60">Preview realtime</p>
            <div style={previewStyle} className="overflow-hidden rounded-lg border shadow-sm">
              <div style={{ background: "var(--p-header)", color: textOn(appearance.colors.header) }} className="flex items-center justify-between px-3 py-2 text-xs">
                <strong>{general.siteName || "Nama Situs"}</strong>
                <span className="flex gap-1">
                  <span style={{ color: appearance.colors.nav.normal }} className="rounded-full border px-2 py-0.5 text-[10px] font-medium">Home</span>
                  <span style={{ color: appearance.colors.nav.hover, borderColor: appearance.colors.nav.hover }} className="rounded-full border px-2 py-0.5 text-[10px] font-medium">Hover</span>
                  <span style={{ color: appearance.colors.nav.active, background: appearance.colors.nav.active + "18" }} className="rounded-full border px-2 py-0.5 text-[10px] font-medium">Active</span>
                </span>
              </div>
              <div style={{ background: "var(--p-bg)" }} className="space-y-2 p-4">
                <h3 style={{ color: "var(--p-title)" }} className="font-bold">{homepage.title || "Hero Title"}</h3>
                <p style={{ color: "var(--p-body)" }} className="text-xs">{homepage.description || "Deskripsi masjid…"}</p>
                <a style={{ color: "var(--p-link)" }} className="text-xs underline">Tautan contoh</a>
              </div>
              <div style={{ background: "var(--p-footer)", color: textOn(appearance.colors.footer) }} className="px-3 py-2 text-center text-[10px]">
                © Footer {general.siteName}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Homepage / Hero ===== */}
      {tab === "Homepage" && (
        <form
          onSubmit={(e) => { e.preventDefault(); save("homepage", homepage); }}
          className="grid max-w-2xl grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2"
        >
          <Toggle label="Hero aktif" checked={homepage.enabled} onChange={(v) => setHomepage({ ...homepage, enabled: v })} />
          <Toggle label="Tampilkan jadwal azan di hero" checked={homepage.showPrayerSchedule} onChange={(v) => setHomepage({ ...homepage, showPrayerSchedule: v })} />
          <label className="text-sm sm:col-span-2">Judul Hero
            <input value={homepage.title} onChange={(e) => setHomepage({ ...homepage, title: e.target.value })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <label className="text-sm sm:col-span-2">Deskripsi
            <textarea rows={3} value={homepage.description} onChange={(e) => setHomepage({ ...homepage, description: e.target.value })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <label className="text-sm sm:col-span-2">URL Gambar Siluet (opsional, PNG transparan / SVG)
            <input placeholder="https://…" value={homepage.image ?? ""} onChange={(e) => setHomepage({ ...homepage, image: e.target.value || null })} className="mt-1 w-full rounded border px-2 py-1.5" />
          </label>
          <label className="text-sm">Alignment
            <select value={homepage.alignment} onChange={(e) => setHomepage({ ...homepage, alignment: e.target.value as Homepage["alignment"] })} className="mt-1 w-full rounded border px-2 py-1.5">
              <option>LEFT</option><option>CENTER</option><option>RIGHT</option>
            </select>
          </label>
          <div className="sm:col-span-2"><SaveBtn saving={saving} /></div>
        </form>
      )}

      {/* ===== Navigation ===== */}
      {tab === "Navigation" && (
        <form
          onSubmit={(e) => { e.preventDefault(); save("navigation", navigation); }}
          className="max-w-md space-y-3 rounded-lg border p-4"
        >
          <p className="text-xs opacity-60">Menu yang dimatikan juga tidak bisa diakses lewat URL langsung (404).</p>
          <Toggle label="Artikel (/blog)" checked={navigation.articles} onChange={(v) => setNavigation({ ...navigation, articles: v })} />
          <Toggle label="Kajian (/kajian)" checked={navigation.kajian} onChange={(v) => setNavigation({ ...navigation, kajian: v })} />
          <Toggle label="Jadwal Azan (/jadwal-azan)" checked={navigation.azan} onChange={(v) => setNavigation({ ...navigation, azan: v })} />
          <Toggle label="Keuangan (/keuangan)" checked={navigation.finance} onChange={(v) => setNavigation({ ...navigation, finance: v })} />
          <SaveBtn saving={saving} />
        </form>
      )}
    </div>
  );
}

function SaveBtn({ saving }: { saving: boolean }) {
  return (
    <button disabled={saving} className="rounded bg-emerald-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50">
      {saving ? "Menyimpan…" : "Simpan"}
    </button>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        <input type="color" aria-label={`${label} picker`} value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} className="h-8 w-8 cursor-pointer rounded border p-0" />
        <input value={value} onChange={(e) => onChange(e.target.value)} className="w-24 rounded border px-2 py-1 font-mono text-xs" />
      </span>
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative h-7 w-14 shrink-0 rounded-full transition-colors ${checked ? "bg-emerald-600" : "bg-neutral-300"}`}>
        <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white transition-transform ${checked ? "translate-x-7" : "translate-x-0"}`} />
      </button>
    </label>
  );
}
