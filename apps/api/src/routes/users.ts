import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

const createUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR", "TREASURER", "EVENT_MANAGER"]),
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR", "TREASURER", "EVENT_MANAGER"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});

// GET /api/v1/users
router.get("/", authenticate, authorize("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const { search, role, page = "1", limit = "20" } = req.query;
    const pageNum = Math.max(parseInt(page as string) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit as string) || 20, 1), 100);

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: "insensitive" } },
        { email: { contains: search as string, mode: "insensitive" } },
      ];
    }
    if (role) where.role = role;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, name: true, email: true, avatar: true, role: true,
          status: true, lastLoginAt: true, createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ success: true, data: users, meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/users/:id
router.get("/:id", authenticate, authorize("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, name: true, email: true, avatar: true, role: true,
        status: true, lastLoginAt: true, createdAt: true,
      },
    });
    if (!user) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "User not found" } });
    res.json({ success: true, data: user });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/users
router.post("/", authenticate, authorize("SUPER_ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createUserSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      return res.status(409).json({ success: false, error: { code: "EMAIL_EXISTS", message: "Email already registered" } });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await prisma.user.create({
      data: { name: parsed.name, email: parsed.email, passwordHash, role: parsed.role },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "USER_CREATED", entity: "User", entityId: user.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    const { passwordHash: _ph, ...safe } = user;
    res.status(201).json({ success: true, data: safe, message: "User created" });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/users/:id
router.patch("/:id", authenticate, authorize("SUPER_ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = updateUserSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "User not found" } });

    const user = await prisma.user.update({ where: { id: req.params.id }, data: parsed });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "USER_UPDATED", entity: "User", entityId: user.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    const { passwordHash: _ph, ...safe } = user;
    res.json({ success: true, data: safe, message: "User updated" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/users/:id/reset-password
router.post("/:id/reset-password", authenticate, authorize("SUPER_ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({ newPassword: z.string().min(8) });
    const { newPassword } = schema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "User not found" } });

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: req.params.id }, data: { passwordHash } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "USER_PASSWORD_RESET", entity: "User", entityId: req.params.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: null, message: "Password reset" });
  } catch (e) {
    next(e);
  }
});

export default router;
