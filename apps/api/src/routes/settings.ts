import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

// ---------- Schemas (PRD-02 §27, §50) ----------
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be #RRGGBB");

const generalSchema = z.object({
  siteName: z.string().min(1).max(100),
  tagline: z.string().max(200).default(""),
  logoUrl: z.string().max(500).default(""),
  iconUrl: z.string().max(500).default(""),
});

const backgroundSchema = z.object({
  type: z.enum(["SOLID", "GRADIENT", "IMAGE"]),
  color: hex.default("#FFFFFF"),
  gradient: z
    .object({
      from: hex,
      to: hex,
      direction: z.enum(["TO_RIGHT", "TO_LEFT", "TO_BOTTOM", "TO_TOP", "DIAGONAL"]).default("TO_BOTTOM"),
    })
    .nullable()
    .default(null),
  image: z
    .object({
      url: z.string().max(500),
      overlay: z.number().min(0).max(1).default(0.4),
      size: z.enum(["cover", "contain", "auto"]).default("cover"),
      position: z.string().max(50).default("center"),
    })
    .nullable()
    .default(null),
});

const appearanceSchema = z.object({
  theme: z.enum(["LIGHT", "DARK", "CUSTOM"]).default("LIGHT"),
  background: backgroundSchema,
  colors: z.object({
    title: hex,
    body: hex,
    header: hex,
    footer: hex,
    link: hex,
    // PRD-navigasi §40 — warna menu navigasi (normal/hover/active/mobile)
    nav: z.object({
      normal: hex.default("#1E293B"),
      hover: hex.default("#10B981"),
      active: hex.default("#10B981"),
      mobile: hex.default("#10B981"),
    }).default({ normal: "#1E293B", hover: "#10B981", active: "#10B981", mobile: "#10B981" })
  }),
});

const homepageSchema = z.object({
  enabled: z.boolean().default(true),
  title: z.string().max(200).default("Selamat Datang di Masjid"),
  description: z.string().max(1000).default(""),
  image: z.string().max(500).nullable().default(null),
  showPrayerSchedule: z.boolean().default(true),
  alignment: z.enum(["LEFT", "CENTER", "RIGHT"]).default("CENTER"),
});

const navigationSchema = z.object({
  articles: z.boolean(),
  kajian: z.boolean(),
  azan: z.boolean(),
  finance: z.boolean(),
});

const SECTION_SCHEMAS = {
  general: generalSchema,
  appearance: appearanceSchema,
  homepage: homepageSchema,
  navigation: navigationSchema,
} as const;

type SectionKey = keyof typeof SECTION_SCHEMAS;
const SECTIONS = Object.keys(SECTION_SCHEMAS) as SectionKey[];

// PRD §43 — roles allowed to change settings
const canWrite = authorize("SUPER_ADMIN", "ADMIN");

// ---------- Cache (PRD §44): tiny in-process cache, invalidated on write ----------
let cache: Record<string, unknown> | null = null;
function invalidateCache() {
  cache = null;
}

/** shallow-ish deep merge for JSON settings objects */
function deepMerge<T>(target: T, patch: unknown): T {
  if (patch && typeof patch === "object" && !Array.isArray(patch)) {
    const out = { ...(target as object) } as Record<string, unknown>;
    for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
      out[k] = deepMerge(out[k], v);
    }
    return out as T;
  }
  return patch as T;
}

async function readAll(): Promise<Record<string, unknown>> {
  if (cache) return cache;
  const rows = await prisma.siteSetting.findMany();
  const data: Record<string, unknown> = {};
  for (const r of rows) data[r.key] = r.value;
  // merge seeded defaults for any missing section
  const defaults = await getDefaultSections();
  const merged = { ...defaults, ...data };
  // backfill nav colors for appearance rows persisted before the field existed
  if (typeof merged.appearance === "object" && merged.appearance) {
    const appear = merged.appearance as { colors?: unknown };
    if (typeof appear.colors === "object" && appear.colors && typeof (appear.colors as { nav?: unknown })?.nav !== "object") {
      const defNav = (defaults.appearance as { colors: { nav: Record<string, string> } }).colors.nav;
      (appear as { colors: Record<string, unknown> }).colors = { ...(appear.colors as Record<string, unknown>), nav: { ...defNav } };
    }
  }
  cache = merged;
  return merged;
}

// Defaults mirror seed.ts so the API works even before seeding.
async function getDefaultSections(): Promise<Record<string, unknown>> {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: SECTIONS } } });
  const present = new Set(rows.map((r) => r.key));
  const out: Record<string, unknown> = {};
  for (const key of SECTIONS) {
    if (!present.has(key)) out[key] = DEFAULT_SECTION_VALUES[key];
  }
  return out;
}

const DEFAULT_SECTION_VALUES: Record<SectionKey, object> = {
  general: { siteName: "Masjid Al-Ikhlas", tagline: "", logoUrl: "", iconUrl: "" },
  appearance: {
    theme: "LIGHT",
    background: { type: "SOLID", color: "#FFFFFF", gradient: null, image: null },
    colors: {
      title: "#111827", body: "#374151", header: "#FFFFFF", footer: "#111827", link: "#2563EB",
      nav: { normal: "#1E293B", hover: "#10B981", active: "#10B981", mobile: "#10B981" },
    },
  },
  homepage: { enabled: true, title: "Selamat Datang di Masjid", description: "", image: null, showPrayerSchedule: true, alignment: "CENTER" },
  navigation: { articles: true, kajian: true, azan: true, finance: true },
};

// ---------- Routes ----------

// GET /api/v1/settings — full settings (public-safe; contains no secrets by design)
router.get("/", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await readAll() });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/settings/public — explicit public subset (PRD §40/§41)
router.get("/public", async (_req, res, next) => {
  try {
    const all = await readAll();
    res.json({
      success: true,
      data: {
        general: all.general,
        appearance: all.appearance,
        homepage: all.homepage,
        navigation: all.navigation,
      },
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/settings/:section
router.get("/:section", async (req, res, next) => {
  try {
    const section = req.params.section as string;
    if (!SECTIONS.includes(section as SectionKey)) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Unknown settings section" } });
    }
    const all = await readAll();
    res.json({ success: true, data: all[section as SectionKey] ?? null });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/settings/:section — admin only (PRD §42/§43)
router.patch("/:section", authenticate, canWrite, async (req: AuthRequest, res, next) => {
  try {
    const section = req.params.section as string;
    if (!SECTIONS.includes(section as SectionKey)) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Unknown settings section" } });
    }
    const schema = SECTION_SCHEMAS[section as SectionKey];
    // deep-merge: existing (full + backfilled) then client patch — supports partial PATCH (PRD §49)
    const existing = (await readAll())[section as SectionKey] as object;
    const merged = deepMerge(existing, req.body ?? {});
    invalidateCache();
    const parsed = schema.parse(merged);

    const saved = await prisma.siteSetting.upsert({
      where: { key: section },
      update: { value: parsed },
      create: { key: section, value: parsed },
    });

    invalidateCache();

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "SETTINGS_UPDATED",
        entity: "SiteSetting",
        entityId: section,
        metadata: parsed as any,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: saved.value, message: `${section} saved` });
  } catch (e) {
    next(e);
  }
});

export default router;
