import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

const KAjian_ROLES = ["SUPER_ADMIN", "ADMIN", "EVENT_MANAGER"];

const createKajianSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().optional(),
  speaker: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  startAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "use ISO or YYYY-MM-DD")),
  endAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/)).optional(),
  coverImage: z.string().optional(),
});

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function uniqueSlug(base: string) {
  let slug = slugify(base);
  let i = 1;
  // ponytail: loop fine at mosque scale (a few hundred kajian); switch to suffix counter in DB if collisions grow
  while (await prisma.kajian.findUnique({ where: { slug } })) {
    slug = `${slugify(base)}-${++i}`;
  }
  return slug;
}

// GET /api/v1/kajian/upcoming — public
router.get("/upcoming", async (_req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(_req.query.limit as string) || 10, 1), 50);
    const kajians = await prisma.kajian.findMany({
      where: { status: "PUBLISHED", startAt: { gte: new Date() } },
      orderBy: { startAt: "asc" },
      take: limit,
    });
    res.json({ success: true, data: kajians });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/kajian?status=&from=&to=&search=&page=
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 20, 1), 100);
    const where: any = {};

    const isPublicListing = !req.headers.authorization;
    if (isPublicListing) {
      where.status = "PUBLISHED";
    } else {
      if (req.query.status) where.status = req.query.status;
    }
    if (req.query.from || req.query.to) {
      where.startAt = {};
      if (req.query.from) where.startAt.gte = new Date(req.query.from as string);
      if (req.query.to) where.startAt.lte = new Date(req.query.to as string + "T23:59:59");
    }
    if (req.query.search) {
      where.OR = [
        { title: { contains: req.query.search, mode: "insensitive" } },
        { speaker: { contains: req.query.search, mode: "insensitive" } },
      ];
    }

    const [kajians, total] = await Promise.all([
      prisma.kajian.findMany({
        where,
        orderBy: { startAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.kajian.count({ where }),
    ]);

    res.json({ success: true, data: kajians, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/kajian/slug/:slug
router.get("/slug/:slug", async (req, res, next) => {
  try {
    const kajian = await prisma.kajian.findUnique({ where: { slug: req.params.slug } });
    if (!kajian || kajian.status === "DRAFT") {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Kajian not found" } });
    }
    res.json({ success: true, data: kajian });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/kajian/:id
router.get("/:id", async (req, res, next) => {
  try {
    const kajian = await prisma.kajian.findUnique({ where: { id: req.params.id } });
    if (!kajian) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Kajian not found" } });
    res.json({ success: true, data: kajian });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/kajian
router.post("/", authenticate, authorize(...KAjian_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createKajianSchema.parse(req.body);
    const slug = await uniqueSlug(parsed.title);

    const kajian = await prisma.kajian.create({
      data: {
        title: parsed.title,
        slug,
        description: parsed.description,
        speaker: parsed.speaker,
        location: parsed.location,
        coverImage: parsed.coverImage,
        startAt: new Date(parsed.startAt),
        endAt: parsed.endAt ? new Date(parsed.endAt) : null,
        createdById: req.user!.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "KAJIAN_CREATED", entity: "Kajian", entityId: kajian.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.status(201).json({ success: true, data: kajian, message: "Kajian created" });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/kajian/:id
router.patch("/:id", authenticate, authorize(...KAjian_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createKajianSchema.partial().omit({ title: true }).extend({
      title: z.string().min(3).max(200).optional(),
    });
    const parsedBody = parsed.parse(req.body);

    const existing = await prisma.kajian.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Kajian not found" } });

    const data: any = { ...parsedBody };
    if (parsedBody.startAt) data.startAt = new Date(parsedBody.startAt);
    if (parsedBody.endAt !== undefined) data.endAt = parsedBody.endAt ? new Date(parsedBody.endAt) : null;

    const kajian = await prisma.kajian.update({ where: { id: req.params.id }, data });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "KAJIAN_UPDATED", entity: "Kajian", entityId: kajian.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: kajian, message: "Kajian updated" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/kajian/:id/publish
router.post("/:id/publish", authenticate, authorize(...KAjian_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const kajian = await prisma.kajian.update({ where: { id: req.params.id }, data: { status: "PUBLISHED" } });
    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "KAJIAN_PUBLISHED", entity: "Kajian", entityId: kajian.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });
    res.json({ success: true, data: kajian, message: "Kajian published" });
  } catch (e: any) {
    if (e?.code === "P2025") {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Kajian not found" } });
    }
    next(e);
  }
});

// POST /api/v1/kajian/:id/cancel
router.post("/:id/cancel", authenticate, authorize(...KAjian_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const kajian = await prisma.kajian.update({ where: { id: req.params.id }, data: { status: "CANCELLED" } });
    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "KAJIAN_CANCELLED", entity: "Kajian", entityId: kajian.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });
    res.json({ success: true, data: kajian, message: "Kajian cancelled" });
  } catch (e: any) {
    if (e?.code === "P2025") {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Kajian not found" } });
    }
    next(e);
  }
});

// DELETE /api/v1/kajian/:id
router.delete("/:id", authenticate, authorize(...KAjian_ROLES), async (req: AuthRequest, res, next) => {
  try {
    await prisma.kajian.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: null, message: "Kajian deleted" });
  } catch (e: any) {
    if (e?.code === "P2025") {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Kajian not found" } });
    }
    next(e);
  }
});

export default router;
