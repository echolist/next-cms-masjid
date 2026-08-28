import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

const upsertDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  times: z.object({
    FAJR: z.string().regex(/^\d{2}:\d{2}$/),
    SUNRISE: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    DHUHR: z.string().regex(/^\d{2}:\d{2}$/),
    ASR: z.string().regex(/^\d{2}:\d{2}$/),
    MAGHRIB: z.string().regex(/^\d{2}:\d{2}$/),
    ISHA: z.string().regex(/^\d{2}:\d{2}$/),
  }),
});

// GET /api/v1/azan/today — must be before /:date
router.get("/today", async (_req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const schedules = await prisma.prayerSchedule.findMany({
      where: { date: today },
      orderBy: { time: "asc" },
    });
    res.json({ success: true, data: schedules });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/azan/month?year=2026&month=8
router.get("/month", async (req, res, next) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year as string) || now.getFullYear();
    const month = parseInt(req.query.month as string) || now.getMonth() + 1;
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const schedules = await prisma.prayerSchedule.findMany({
      where: { date: { gte: start, lt: end } },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    });
    res.json({ success: true, data: schedules });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/azan/upcoming?days=30 — grouped by date, single range query (PRD-02 §7/§9)
router.get("/upcoming", async (req, res, next) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days as string) || 30, 1), 90);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + days);

    // one range query; grouping in service layer — no N+1
    const schedules = await prisma.prayerSchedule.findMany({
      where: { date: { gte: start, lt: end }, enabled: true },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    });

    const PRAYER_KEY: Record<string, string> = {
      FAJR: "fajr", SUNRISE: "sunrise", DHUHR: "dhuhr", ASR: "asr", MAGHRIB: "maghrib", ISHA: "isha",
    };
    const fmtTime = (dt: Date) =>
      dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });

    const byDate = new Map<string, Record<string, string>>();
    for (const s of schedules) {
      const key = `${s.date.getFullYear()}-${String(s.date.getMonth() + 1).padStart(2, "0")}-${String(s.date.getDate()).padStart(2, "0")}`;
      if (!byDate.has(key)) byDate.set(key, {});
      byDate.get(key)![PRAYER_KEY[s.prayer] ?? s.prayer.toLowerCase()] = fmtTime(s.time);
    }

    res.json({
      success: true,
      data: {
        from: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`,
        to: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`,
        items: [...byDate.entries()].map(([date, prayers]) => ({ date, prayers })),
      },
    });
  } catch (e) {
    next(e);
  }
});

// PUT /api/v1/azan/date/:date — replace one day's schedule in a transaction (PRD-02 §4.1)
router.put("/date/:date", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
    const dateStr = dateSchema.parse(req.params.date);
    const parsed = upsertDaySchema.omit({ date: true }).parse(req.body);

    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);

    const result = await prisma.$transaction(async (tx) => {
      // delete existing rows for that day, then recreate — guarantees no duplicates
      await tx.prayerSchedule.deleteMany({ where: { date } });
      const rows = Object.entries(parsed.times).map(([prayer, time]) => {
        const [h, min] = (time as string).split(":").map(Number);
        const t = new Date(date);
        t.setHours(h, min, 0, 0);
        return { date, prayer: prayer as any, time: t };
      });
      return tx.prayerSchedule.createMany({ data: rows });
    });

    const saved = await prisma.prayerSchedule.findMany({ where: { date }, orderBy: { time: "asc" } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "AZAN_UPDATED",
        entity: "PrayerSchedule",
        entityId: dateStr,
        metadata: { count: result.count },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: saved, message: `Updated ${result.count} prayer times for ${dateStr}` });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/azan/date/:date — remove a whole day
router.delete("/date/:date", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(req.params.date);
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const del = await prisma.prayerSchedule.deleteMany({ where: { date } });
    if (del.count === 0) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "No schedule for this date" } });
    }
    res.json({ success: true, data: null, message: `Deleted ${del.count} rows` });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/azan/:date (YYYY-MM-DD)
router.get("/:date", async (req, res, next) => {
  try {
    const d = new Date(req.params.date + "T00:00:00");
    if (isNaN(d.getTime())) {
      return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid date" } });
    }
    d.setHours(0, 0, 0, 0);
    const schedules = await prisma.prayerSchedule.findMany({
      where: { date: d },
      orderBy: { time: "asc" },
    });
    if (schedules.length === 0) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "No schedule for this date" } });
    }
    res.json({ success: true, data: schedules });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/azan — list with pagination
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 50, 1), 100);
    const [schedules, total] = await Promise.all([
      prisma.prayerSchedule.findMany({
        orderBy: [{ date: "asc" }, { time: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        include: { reminders: true },
      }),
      prisma.prayerSchedule.count(),
    ]);
    res.json({ success: true, data: schedules, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/azan — bulk upsert one day
router.post("/", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = upsertDaySchema.parse(req.body);
    const [y, m, d] = parsed.date.split("-").map(Number);
    const date = new Date(y, m - 1, d);

    const rows = Object.entries(parsed.times).map(([prayer, time]) => {
      const [h, min] = (time as string).split(":").map(Number);
      return { prayer: prayer as any, hours: h, minutes: min };
    });

    // ponytail: sequential upserts fine for 6 rows/day; use createMany+batch when importing months
    const created = [];
    for (const r of rows) {
      const time = new Date(date);
      time.setHours(r.hours, r.minutes, 0, 0);
      const row = await prisma.prayerSchedule.upsert({
        where: { date_prayer: { date, prayer: r.prayer } },
        update: { time },
        create: { date, prayer: r.prayer, time },
      });
      created.push(row);
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "AZAN_UPDATED", entity: "PrayerSchedule", entityId: parsed.date,
        metadata: { count: created.length }, ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.status(201).json({ success: true, data: created, message: `Saved ${created.length} prayer times` });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/azan/:id
router.patch("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      enabled: z.boolean().optional(),
    });
    const parsed = schema.parse(req.body);
    const data: any = {};
    if (parsed.time) {
      const existing = await prisma.prayerSchedule.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Schedule not found" } });
      const [h, m] = parsed.time.split(":").map(Number);
      const t = new Date(existing.date);
      t.setHours(h, m, 0, 0);
      data.time = t;
    }
    if (parsed.enabled !== undefined) data.enabled = parsed.enabled;

    const updated = await prisma.prayerSchedule.update({ where: { id: req.params.id }, data });
    res.json({ success: true, data: updated, message: "Updated" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/azan/import — import 1 month from AlAdhan API
router.post("/import", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      year: z.number().int().min(2000).max(2100).optional(),
      month: z.number().int().min(1).max(12).optional(),
      city: z.string().min(1).default("Jakarta"),
      country: z.string().min(1).default("Indonesia"),
      method: z.number().int().min(0).max(23).optional(),
    });
    const q = schema.parse(req.body);
    const now = new Date();
    const year = q.year ?? now.getFullYear();
    const month = q.month ?? now.getMonth() + 1;

    const url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(q.city)}&country=${encodeURIComponent(q.country)}${q.method !== undefined ? `&method=${q.method}` : ""}`;
    const resp = await fetch(url);
    if (!resp.ok) {
      return res.status(502).json({ success: false, error: { code: "UPSTREAM_ERROR", message: `AlAdhan returned ${resp.status}` } });
    }
    const json: any = await resp.json();
    if (json.code !== 200 || !Array.isArray(json.data)) {
      return res.status(502).json({ success: false, error: { code: "UPSTREAM_ERROR", message: "Unexpected AlAdhan response" } });
    }

    const PRAYER_MAP: Record<string, string> = {
      Fajr: "FAJR", Sunrise: "SUNRISE", Dhuhr: "DHUHR", Asr: "ASR", Maghrib: "MAGHRIB", Isha: "ISHA",
    };

    let count = 0;
    for (const day of json.data) {
      // gregorian date format from AlAdhan: DD-MM-YYYY
      const [d, m, y] = day.date.gregorian.date.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      for (const [apiName, prayer] of Object.entries(PRAYER_MAP)) {
        const raw: string | undefined = day.timings[apiName];
        if (!raw) continue;
        const timeStr = raw.split(" ")[0]; // strip "(WIB)" suffix
        const [h, min] = timeStr.split(":").map(Number);
        const time = new Date(date);
        time.setHours(h, min, 0, 0);
        await prisma.prayerSchedule.upsert({
          where: { date_prayer: { date, prayer: prayer as any } },
          update: { time },
          create: { date, prayer: prayer as any, time },
        });
        count++;
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "AZAN_IMPORTED",
        entity: "PrayerSchedule",
        entityId: `${year}-${month}`,
        metadata: { source: "aladhan", city: q.city, country: q.country, rows: count },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: { imported: count, month, year, city: q.city }, message: `Imported ${count} prayer times for ${month}/${year}` });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/azan/:id
router.delete("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    await prisma.prayerSchedule.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: null, message: "Deleted" });
  } catch (e: any) {
    if (e?.code === "P2025") {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Schedule not found" } });
    }
    next(e);
  }
});

export default router;
