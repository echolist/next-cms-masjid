import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

const FINANCE_ROLES = ["SUPER_ADMIN", "TREASURER"];

const createTransactionSchema = z.object({
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD"),
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.number().positive(),
  description: z.string().min(3).max(500),
  categoryId: z.string().uuid(),
  referenceNumber: z.string().max(100).optional(),
  attachment: z.string().optional(),
});

const updateTransactionSchema = createTransactionSchema.partial();

// ===== Finance Categories (nested under /finance/categories) =====

router.get("/categories", async (_req, res, next) => {
  try {
    const cats = await prisma.financeCategory.findMany({ where: { active: true }, orderBy: [{ type: "asc" }, { name: "asc" }] });
    res.json({ success: true, data: cats });
  } catch (e) {
    next(e);
  }
});

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(["INCOME", "EXPENSE"]),
  description: z.string().optional(),
});

router.post("/categories", authenticate, authorize(...FINANCE_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createCategorySchema.parse(req.body);
    const cat = await prisma.financeCategory.create({ data: parsed });
    res.status(201).json({ success: true, data: cat, message: "Category created" });
  } catch (e) {
    next(e);
  }
});

// ===== Transactions =====

// GET /api/v1/finance/transactions?type=&categoryId=&from=&to=&search=&page=&limit=
router.get("/transactions", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 20, 1), 100);
    const where: any = {};
    if (req.query.type) where.type = req.query.type;
    if (req.query.categoryId) where.categoryId = req.query.categoryId;

    if (req.query.from || req.query.to) {
      where.transactionDate = {};
      if (req.query.from) where.transactionDate.gte = new Date(req.query.from as string);
      if (req.query.to) where.transactionDate.lte = new Date(req.query.to as string + "T23:59:59");
    }
    if (req.query.search) {
      where.description = { contains: req.query.search, mode: "insensitive" };
    }

    const [transactions, total] = await Promise.all([
      prisma.financeTransaction.findMany({
        where,
        include: { category: { select: { id: true, name: true, type: true } }, createdBy: { select: { id: true, name: true } } },
        orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.financeTransaction.count({ where }),
    ]);

    res.json({
      success: true,
      data: transactions,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/finance/summary?from=&to=
router.get("/summary", async (req, res, next) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let range: any = undefined;
    if (req.query.from || req.query.to) {
      range = {};
      if (req.query.from) range.gte = new Date(req.query.from as string);
      if (req.query.to) range.lte = new Date(req.query.to as string + "T23:59:59");
    }

    const base = range ? { transactionDate: range } : {};

    const [incomeAgg, expenseAgg] = await Promise.all([
      prisma.financeTransaction.aggregate({
        where: { ...base, type: "INCOME" },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.financeTransaction.aggregate({
        where: { ...base, type: "EXPENSE" },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    // This-month figures for dashboard cards
    const [monthIncome, monthExpense] = await Promise.all([
      prisma.financeTransaction.aggregate({
        where: { type: "INCOME", transactionDate: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.financeTransaction.aggregate({
        where: { type: "EXPENSE", transactionDate: { gte: monthStart } },
        _sum: { amount: true },
      }),
    ]);

    const income = Number(incomeAgg._sum.amount ?? 0);
    const expense = Number(expenseAgg._sum.amount ?? 0);

    res.json({
      success: true,
      data: {
        totalIncome: income,
        totalExpense: expense,
        balance: income - expense,
        transactionCount: (incomeAgg._count ?? 0) + (expenseAgg._count ?? 0),
        thisMonthIncome: monthIncome._sum.amount ?? 0,
        thisMonthExpense: monthExpense._sum.amount ?? 0,
      },
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/finance/report/monthly?year=2026&month=8
router.get("/report/monthly", async (req, res, next) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year as string) || now.getFullYear();
    const month = parseInt(req.query.month as string) || now.getMonth() + 1;
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const [byType, byCategory] = await Promise.all([
      prisma.financeTransaction.groupBy({
        by: ["type"],
        where: { transactionDate: { gte: start, lt: end } },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.financeTransaction.groupBy({
        by: ["type", "categoryId"],
        where: { transactionDate: { gte: start, lt: end } },
        _sum: { amount: true },
      }),
    ]);

    const categoryIds = byCategory.map((c) => c.categoryId);
    const categories = await prisma.financeCategory.findMany({ where: { id: { in: categoryIds } } });
    const catName = new Map(categories.map((c) => [c.id, c.name]));

    res.json({
      success: true,
      data: {
        year,
        month,
        totals: byType.map((t) => ({ type: t.type, total: t._sum.amount ?? 0, count: t._count })),
        byCategory: byCategory.map((c) => ({
          type: c.type,
          category: catName.get(c.categoryId) ?? c.categoryId,
          total: c._sum.amount ?? 0,
        })),
      },
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/finance/export/csv — same filters as transactions list
router.get("/export/csv", async (req, res, next) => {
  try {
    const where: any = {};
    if (req.query.type) where.type = req.query.type;
    if (req.query.from || req.query.to) {
      where.transactionDate = {};
      if (req.query.from) where.transactionDate.gte = new Date(req.query.from as string);
      if (req.query.to) where.transactionDate.lte = new Date(req.query.to as string + "T23:59:59");
    }

    const rows = await prisma.financeTransaction.findMany({
      where,
      include: { category: true },
      orderBy: { transactionDate: "asc" },
    });

    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      ["Tanggal", "Jenis", "Kategori", "Deskripsi", "Nomor Referensi", "Jumlah"].map(esc).join(","),
      ...rows.map((t) =>
        [
          t.transactionDate.toISOString().slice(0, 10),
          t.type,
          t.category?.name ?? "",
          t.description,
          t.referenceNumber ?? "",
          String(t.amount),
        ].map(esc).join(",")
      ),
    ];

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="laporan-keuangan-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send("\uFEFF" + lines.join("\n"));
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/finance/transactions/:id
router.get("/transactions/:id", async (req, res, next) => {
  try {
    const t = await prisma.financeTransaction.findUnique({
      where: { id: req.params.id },
      include: { category: true, createdBy: { select: { id: true, name: true } } },
    });
    if (!t) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Transaction not found" } });
    res.json({ success: true, data: t });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/finance/transactions
router.post("/transactions", authenticate, authorize(...FINANCE_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const parsed = createTransactionSchema.parse(req.body);
    const [y, m, d] = parsed.transactionDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);

    const t = await prisma.financeTransaction.create({
      data: {
        transactionDate: date,
        type: parsed.type,
        amount: parsed.amount,
        description: parsed.description,
        categoryId: parsed.categoryId,
        referenceNumber: parsed.referenceNumber,
        attachment: parsed.attachment,
        createdById: req.user!.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "FINANCE_CREATED", entity: "FinanceTransaction", entityId: t.id,
        metadata: { type: parsed.type, amount: parsed.amount },
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.status(201).json({ success: true, data: t, message: "Transaction created" });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/finance/transactions/:id
router.patch("/transactions/:id", authenticate, authorize(...FINANCE_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const parsed = updateTransactionSchema.parse(req.body);
    const existing = await prisma.financeTransaction.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Transaction not found" } });

    const data: any = { ...parsed };
    if (parsed.transactionDate) {
      const [y, m, d] = parsed.transactionDate.split("-").map(Number);
      delete data.transactionDate;
      data.transactionDate = new Date(y, m - 1, d);
    }

    const t = await prisma.financeTransaction.update({ where: { id: req.params.id }, data });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "FINANCE_UPDATED", entity: "FinanceTransaction", entityId: t.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: t, message: "Transaction updated" });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/finance/transactions/:id
router.delete("/transactions/:id", authenticate, authorize(...FINANCE_ROLES), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.financeTransaction.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Transaction not found" } });

    await prisma.financeTransaction.delete({ where: { id: req.params.id } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id, action: "FINANCE_DELETED", entity: "FinanceTransaction", entityId: req.params.id,
        ipAddress: req.ip, userAgent: req.headers["user-agent"],
      },
    });

    res.json({ success: true, data: null, message: "Transaction deleted" });
  } catch (e) {
    next(e);
  }
});

export default router;
