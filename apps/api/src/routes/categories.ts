import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  status: z.boolean().optional(),
});

const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  status: z.boolean().optional(),
});

function slugifyName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

// GET /api/v1/categories
router.get("/", async (req, res, next) => {
  try {
    const { search, page = "1", limit = "20" } = req.query;
    const pageNum = Math.max(parseInt(page as string) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit as string) || 20, 1), 100);

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: "insensitive" } },
        { description: { contains: search as string, mode: "insensitive" } },
      ];
    }

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        include: { _count: { select: { posts: true } } },
      }),
      prisma.category.count({ where }),
    ]);

    res.json({
      success: true,
      data: categories,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
      message: "Success",
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/categories/:id
router.get("/:id", async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { posts: { select: { id: true, title: true, slug: true } } },
    });
    if (!category) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Category not found" },
      });
    }
    res.json({ success: true, data: category, message: "Success" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/categories
router.post("/", authenticate, authorize("SUPER_ADMIN", "ADMIN", "EDITOR"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createCategorySchema.parse(req.body);
    const slug = slugifyName(parsed.name);

    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: "DUPLICATE_SLUG", message: "Category slug already exists" },
      });
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description,
        status: parsed.status ?? true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "CATEGORY_CREATED",
        entity: "Category",
        entityId: category.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.status(201).json({ success: true, data: category, message: "Category created" });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/categories/:id
router.patch("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN", "EDITOR"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = updateCategorySchema.parse(req.body);

    const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Category not found" },
      });
    }

    const data: any = { ...parsed };
    if (parsed.name) {
      data.slug = slugifyName(parsed.name);
    }

    const category = await prisma.category.update({
      where: { id: req.params.id },
      data,
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "CATEGORY_UPDATED",
        entity: "Category",
        entityId: category.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: category, message: "Category updated" });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/categories/:id
router.delete("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Category not found" },
      });
    }

    await prisma.category.delete({ where: { id: req.params.id } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "CATEGORY_DELETED",
        entity: "Category",
        entityId: req.params.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: null, message: "Category deleted" });
  } catch (e) {
    next(e);
  }
});

export default router;