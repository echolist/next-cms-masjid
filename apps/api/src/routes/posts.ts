import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";
import { sanitizeContent, validateBase64Images, validateContentSize } from "../lib/contentSanitizer";

const router = express.Router();

/** PRD-02 §13/14 pipeline: sanitize → base64 checks → size guard. */
function sanitizeAndValidate(raw: string): string {
  const clean = sanitizeContent(raw);
  validateBase64Images(clean);
  validateContentSize(clean);
  return clean;
}

const createPostSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(1),
  excerpt: z.string().optional(),
  coverImage: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  ogImage: z.string().optional(),
  canonicalUrl: z.string().optional(),
  categoryId: z.string().uuid(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
});

const updatePostSchema = z.object({
  title: z.string().min(5).max(200).optional(),
  content: z.string().min(1).optional(),
  excerpt: z.string().optional(),
  coverImage: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  ogImage: z.string().optional(),
  canonicalUrl: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
});

function slugifyTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

// GET /api/v1/posts
router.get("/", async (req, res, next) => {
  try {
    const { search, category, status, page = "1", limit = "20" } = req.query;
    const pageNum = Math.max(parseInt(page as string) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit as string) || 20, 1), 100);

    const where: any = {};
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: "insensitive" } },
        { excerpt: { contains: search as string, mode: "insensitive" } },
      ];
    }
    if (category) {
      where.categoryId = category as string;
    }
    // public listing: only PUBLISHED unless caller sends an auth token (admin)
    if (req.headers.authorization) {
      if (status) where.status = status as string;
    } else {
      where.status = "PUBLISHED";
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        include: {
          author: { select: { id: true, name: true, email: true } },
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.post.count({ where }),
    ]);

    res.json({
      success: true,
      data: posts,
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

// GET /api/v1/posts/slug/:slug
router.get("/slug/:slug", async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({
      where: { slug: req.params.slug },
      include: {
        author: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found" },
      });
    }
    res.json({ success: true, data: post, message: "Success" });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/posts/:id
router.get("/:id", async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found" },
      });
    }
    res.json({ success: true, data: post, message: "Success" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/posts
router.post("/", authenticate, authorize("SUPER_ADMIN", "ADMIN", "EDITOR"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createPostSchema.parse(req.body);

    // PRD-02 §13/§14 — sanitize + validate WYSIWYG content before persisting
    let content: string;
    try {
      content = sanitizeAndValidate(parsed.content);
    } catch (e: any) {
      return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: e.message } });
    }

    const category = await prisma.category.findUnique({ where: { id: parsed.categoryId } });
    if (!category) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Category not found" },
      });
    }

    const slug = slugifyTitle(parsed.title);
    const existing = await prisma.post.findUnique({ where: { slug } });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: "DUPLICATE_SLUG", message: "Post slug already exists" },
      });
    }

    const post = await prisma.post.create({
      data: {
        title: parsed.title,
        slug,
        content,
        excerpt: parsed.excerpt,
        coverImage: parsed.coverImage,
        metaTitle: parsed.metaTitle,
        metaDescription: parsed.metaDescription,
        ogImage: parsed.ogImage,
        canonicalUrl: parsed.canonicalUrl,
        status: parsed.status ?? "DRAFT",
        publishedAt: parsed.status === "PUBLISHED" ? new Date() : null,
        authorId: req.user!.id,
        categoryId: parsed.categoryId,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "POST_CREATED",
        entity: "Post",
        entityId: post.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.status(201).json({ success: true, data: post, message: "Post created" });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/posts/:id
router.patch("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN", "EDITOR"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = updatePostSchema.parse(req.body);

    // PRD-02 §13/§14 — sanitize + validate on update too
    let content: string | undefined;
    if (parsed.content !== undefined) {
      try {
        content = sanitizeAndValidate(parsed.content);
      } catch (e: any) {
        return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: e.message } });
      }
    }

    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found" },
      });
    }

    const data: any = { ...parsed };
    if (content !== undefined) data.content = content;
    if (parsed.title) {
      data.slug = slugifyTitle(parsed.title);
    }
    if (parsed.status === "PUBLISHED" && existing.status !== "PUBLISHED") {
      data.publishedAt = new Date();
    }

    const post = await prisma.post.update({
      where: { id: req.params.id },
      data,
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "POST_UPDATED",
        entity: "Post",
        entityId: post.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: post, message: "Post updated" });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/posts/:id
router.delete("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found" },
      });
    }

    await prisma.post.delete({ where: { id: req.params.id } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "POST_DELETED",
        entity: "Post",
        entityId: req.params.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: null, message: "Post deleted" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/posts/:id/publish
router.post("/:id/publish", authenticate, authorize("SUPER_ADMIN", "ADMIN", "EDITOR"), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found" },
      });
    }

    const post = await prisma.post.update({
      where: { id: req.params.id },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "POST_PUBLISHED",
        entity: "Post",
        entityId: post.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: post, message: "Post published" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/posts/:id/archive
router.post("/:id/archive", authenticate, authorize("SUPER_ADMIN", "ADMIN", "EDITOR"), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found" },
      });
    }

    const post = await prisma.post.update({
      where: { id: req.params.id },
      data: { status: "ARCHIVED" },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: "POST_ARCHIVED",
        entity: "Post",
        entityId: post.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: post, message: "Post archived" });
  } catch (e) {
    next(e);
  }
});

export default router;