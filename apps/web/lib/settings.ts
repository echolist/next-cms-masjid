import { api } from "./api";

// ---------- Types mirroring PRD-02 §27 ----------
export interface NavigationSettings {
  articles: boolean;
  kajian: boolean;
  azan: boolean;
  finance: boolean;
}

export interface HomepageSettings {
  enabled: boolean;
  title: string;
  description: string;
  image: string | null;
  showPrayerSchedule: boolean;
  alignment: "LEFT" | "CENTER" | "RIGHT";
}

export interface AppearanceSettings {
  theme: "LIGHT" | "DARK" | "CUSTOM";
  background: {
    type: "SOLID" | "GRADIENT" | "IMAGE";
    color: string;
    gradient: { from: string; to: string; direction: string } | null;
    image: { url: string; overlay: number; size: string; position: string } | null;
  };
  colors: { title: string; body: string; header: string; footer: string; link: string;
    nav: { normal: string; hover: string; active: string; mobile: string } };
}

export interface GeneralSettings {
  siteName: string;
  tagline: string;
  logoUrl: string;
  iconUrl: string;
}

export interface SiteSettings {
  general: GeneralSettings;
  appearance: AppearanceSettings;
  homepage: HomepageSettings;
  navigation: NavigationSettings;
}

const LIGHT_DEFAULTS: AppearanceSettings = {
  theme: "LIGHT",
  background: { type: "SOLID", color: "#FFFFFF", gradient: null, image: null },
  colors: { title: "#111827", body: "#374151", header: "#FFFFFF", footer: "#111827", link: "#2563EB", nav: { normal: "#1E293B", hover: "#10B981", active: "#10B981", mobile: "#10B981" } },
};

const DARK_DEFAULTS: AppearanceSettings = {
  theme: "DARK",
  background: { type: "SOLID", color: "#111827", gradient: null, image: null },
  colors: { title: "#F9FAFB", body: "#D1D5DB", header: "#0B1120", footer: "#0B1120", link: "#60A5FA", nav: { normal: "#F9FAFB", hover: "#6EE7B7", active: "#6EE7B7", mobile: "#F9FAFB" } },
};

/** Fetch all settings server-side (cached by Next). Falls back to defaults if API is down. */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const data = await api<SiteSettings>("/settings", { next: { revalidate: 15 } });
    return {
      general: data.general ?? { siteName: "Masjid Al-Ikhlas", tagline: "", logoUrl: "", iconUrl: "" },
      appearance: mergeAppearance(data.appearance),
      homepage: data.homepage ?? {
        enabled: true,
        title: "Selamat Datang di Masjid",
        description: "",
        image: null,
        showPrayerSchedule: true,
        alignment: "CENTER",
      },
      navigation: data.navigation ?? { articles: true, kajian: true, azan: true, finance: true },
    };
  } catch {
    return {
      general: { siteName: "Masjid Al-Ikhlas", tagline: "", logoUrl: "", iconUrl: "" },
      appearance: LIGHT_DEFAULTS,
      homepage: {
        enabled: true,
        title: "Selamat Datang di Masjid",
        description: "",
        image: null,
        showPrayerSchedule: true,
        alignment: "CENTER",
      },
      navigation: { articles: true, kajian: true, azan: true, finance: true },
    };
  }
}

const GRADIENT_DIR: Record<string, string> = {
  TO_RIGHT: "90deg",
  TO_LEFT: "270deg",
  TO_BOTTOM: "180deg",
  TO_TOP: "0deg",
  DIAGONAL: "135deg",
};

// Fill in nav colors for data persisted before the nav-color field existed.
function mergeNavColors(colors?: Partial<AppearanceSettings["colors"]> | AppearanceSettings["colors"]): AppearanceSettings["colors"] {
  const def = LIGHT_DEFAULTS.colors.nav;
  return {
    title: colors?.title ?? LIGHT_DEFAULTS.colors.title,
    body: colors?.body ?? LIGHT_DEFAULTS.colors.body,
    header: colors?.header ?? LIGHT_DEFAULTS.colors.header,
    footer: colors?.footer ?? LIGHT_DEFAULTS.colors.footer,
    link: colors?.link ?? LIGHT_DEFAULTS.colors.link,
    nav: {
      normal: colors?.nav?.normal ?? def.normal,
      hover: colors?.nav?.hover ?? def.hover,
      active: colors?.nav?.active ?? def.active,
      mobile: colors?.nav?.mobile ?? def.mobile,
    },
  };
}
/** PRD-navigasi §40 — ensure nav colors exist on legacy data */
export function mergeAppearance(a?: AppearanceSettings | null): AppearanceSettings {
  if (!a) return LIGHT_DEFAULTS;
  return { ...LIGHT_DEFAULTS, ...a, colors: mergeNavColors(a.colors) };
}

/** Resolve theme presets + custom overrides into CSS variable declarations (PRD §45). */
export function resolveCssVars(a: AppearanceSettings): Record<string, string> {
  const base = a.theme === "DARK" ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  const c = a.theme === "CUSTOM" || a.theme === "DARK" ? { ...base.colors, ...a.colors } : a.colors;
  const nc = (c.nav ?? (a.theme === "DARK" ? DARK_DEFAULTS.colors.nav : LIGHT_DEFAULTS.colors.nav));

  const vars: Record<string, string> = {
    "--site-bg": base.background.color,
    "--site-title": c.title,
    "--site-body": c.body,
    "--site-link": c.link,
    "--site-nav-normal": nc.normal,
    "--site-nav-hover": nc.hover,
    "--site-nav-active": nc.active,
    "--site-nav-mobile": nc.mobile,
    "--header-bg": c.header,
    "--footer-bg": c.footer,
    // readable text derived from bg luminance
    "--header-text": luminance(c.header) > 0.55 ? "#1F2937" : "#F9FAFB",
    "--footer-text": luminance(c.footer) > 0.55 ? "#1F2937" : "#F9FAFB",
  };

  const bg = a.background ?? base.background;
  if (bg.type === "GRADIENT" && bg.gradient) {
    vars["--site-bg"] = `linear-gradient(${GRADIENT_DIR[bg.gradient.direction] ?? "180deg"}, ${bg.gradient.from}, ${bg.gradient.to})`;
  } else if (bg.type === "IMAGE" && bg.image) {
    vars["--site-bg"] = base.background.color;
    vars["--site-bg-image"] = `url(${JSON.stringify(bg.image.url)})`;
    vars["--site-bg-size"] = bg.image.size;
    vars["--site-bg-position"] = bg.image.position;
    vars["--site-bg-overlay"] = String(bg.image.overlay);
  } else {
    vars["--site-bg"] = bg.color || base.background.color;
  }
  return vars;
}

export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
