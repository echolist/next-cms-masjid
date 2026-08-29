import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRouter from "./routes/auth";
import usersRouter from "./routes/users";
import categoriesRouter from "./routes/categories";
import postsRouter from "./routes/posts";
import azanRouter from "./routes/azan";
import financeRouter from "./routes/finance";
import kajianRouter from "./routes/kajian";
import settingsRouter from "./routes/settings";
import menusRouter from "./routes/menus";
import prisma from "./prisma";
import errorHandler from "./middleware/errorHandler";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", usersRouter);
app.use("/api/v1/categories", categoriesRouter);
app.use("/api/v1/posts", postsRouter);
app.use("/api/v1/azan", azanRouter);
app.use("/api/v1/finance", financeRouter);
app.use("/api/v1/kajian", kajianRouter);
app.use("/api/v1/settings", settingsRouter);
app.use("/api/v1/menus", menusRouter);

// GET /api/v1/dashboard — admin summary cards
app.get("/api/v1/dashboard", async (_req, res, next) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalPosts, publishedPosts, draftPosts, totalCategories,
      monthIncome, monthExpense,
      upcomingKajian, kajianThisMonth,
      todayPrayers,
    ] = await Promise.all([
      prisma.post.count(),
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.post.count({ where: { status: "DRAFT" } }),
      prisma.category.count(),
      prisma.financeTransaction.aggregate({ where: { type: "INCOME", transactionDate: { gte: monthStart } }, _sum: { amount: true } }),
      prisma.financeTransaction.aggregate({ where: { type: "EXPENSE", transactionDate: { gte: monthStart } }, _sum: { amount: true } }),
      prisma.kajian.count({ where: { status: "PUBLISHED", startAt: { gte: now } } }),
      prisma.kajian.count({ where: { startAt: { gte: monthStart, lt: new Date(now.getFullYear(), now.getMonth() + 1, 1) } } }),
      prisma.prayerSchedule.findMany({ where: { date: today }, orderBy: { time: "asc" } }),
    ]);

    // next prayer = first enabled prayer today whose time is still ahead
    const nextPrayer =
      todayPrayers.find((p) => p.enabled && p.time > now) ?? null;

    res.json({
      success: true,
      data: {
        cms: {
          totalPosts, publishedPosts, draftPosts, totalCategories,
        },
        finance: {
          incomeThisMonth: monthIncome._sum.amount ?? 0,
          expenseThisMonth: monthExpense._sum.amount ?? 0,
          balanceAllTime:
            Number((await prisma.financeTransaction.aggregate({ where: { type: "INCOME" }, _sum: { amount: true } }))._sum.amount) -
            Number((await prisma.financeTransaction.aggregate({ where: { type: "EXPENSE" }, _sum: { amount: true } }))._sum.amount),
        },
        kajian: { upcomingKajian, kajianThisMonth },
        azan: { todayPrayers, nextPrayer },
      },
    });
  } catch (e) {
    next(e);
  }
});

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use(errorHandler);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API running on port ${port}`));

export default app;
