import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const refreshSchema = z.object({
  refreshToken: z.string(),
});

function signTokens(user: { id: string; email: string; role: string }) {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || "change-me",
    { expiresIn: (process.env.JWT_EXPIRES_IN || "15m") as any }
  );
  const refreshToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_REFRESH_SECRET || "change-me-refresh",
    { expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || "7d") as any }
  );
  return { accessToken, refreshToken };
}

// POST /api/v1/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
      });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        error: { code: "ACCOUNT_INACTIVE", message: "Account is not active" },
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload = { id: user.id, email: user.email, role: user.role };
    const tokens = signTokens(payload);

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "USER_LOGIN",
        entity: "User",
        entityId: user.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      },
    });

    res.json({
      success: true,
      data: { user: payload, ...tokens },
      message: "Login successful",
    });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/refresh
router.post("/refresh", async (req, res, next) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    const payload = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || "change-me-refresh"
    ) as { id: string; email: string; role: string };

    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user || user.status !== "ACTIVE") {
      return res.status(401).json({
        success: false,
        error: { code: "UNAUTHORIZED", message: "Invalid refresh token" },
      });
    }

    const newPayload = { id: user.id, email: user.email, role: user.role };
    const tokens = signTokens(newPayload);
    res.json({ success: true, data: tokens, message: "Token refreshed" });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/logout
router.post("/logout", authenticate, (req: AuthRequest, res) => {
  // In a real app, you'd blacklist the token here
  res.json({ success: true, data: null, message: "Logged out" });
});

// GET /api/v1/auth/me
router.get("/me", authenticate, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "User not found" },
      });
    }
    res.json({ success: true, data: user, message: "Success" });
  } catch (e) {
    next(e);
  }
});

export default router;