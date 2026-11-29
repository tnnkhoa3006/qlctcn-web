import { prisma } from "@/lib/prisma";
import {
  CategorySummaryCsvExporter,
  TransactionCsvExporter,
  type CategorySummaryRow,
} from "@/domain/BaoCao";
import { BudgetService } from "@/services/budget.service";
import {
  TransactionService,
  type TransactionFilterParams,
} from "@/services/transaction.service";

export class ReportService {
  static async getDashboardAnalytics(
    userId: string,
    month: number,
    year: number
  ) {
    const currentStart = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const currentEnd = new Date(year, month, 0, 23, 59, 59, 999);

    const prevDate = new Date(year, month - 2, 1);
    const prevStart = new Date(
      prevDate.getFullYear(),
      prevDate.getMonth(),
      1,
      0,
      0,
      0,
      0
    );
    const prevEnd = new Date(
      prevDate.getFullYear(),
      prevDate.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    );

    // 6-month trend window ending at (month, year)
    const trendStart = new Date(year, month - 6, 1, 0, 0, 0, 0);

    const [
      currentTransactions,
      prevTransactions,
      trendTransactions,
      recentTransactions,
      budgets,
    ] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          userId,
          occurredAt: { gte: currentStart, lte: currentEnd },
        },
        include: {
          category: {
            select: { id: true, name: true, type: true, color: true, icon: true },
          },
        },
      }),
      prisma.transaction.groupBy({
        by: ["type"],
        where: {
          userId,
          occurredAt: { gte: prevStart, lte: prevEnd },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        where: {
          userId,
          occurredAt: { gte: trendStart, lte: currentEnd },
        },
        select: { amount: true, type: true, occurredAt: true },
      }),
      prisma.transaction.findMany({
        where: { userId },
        include: {
          category: {
            select: { id: true, name: true, type: true, color: true, icon: true },
          },
        },
        orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
        take: 6,
      }),
      BudgetService.listWithProgress(userId, month, year),
    ]);

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryMap = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        type: "INCOME" | "EXPENSE";
        color: string;
        totalAmount: number;
        transactionCount: number;
      }
    >();

    for (const tx of currentTransactions) {
      const amount = Number(tx.amount);
      if (tx.type === "INCOME") {
        totalIncome += amount;
      } else {
        totalExpense += amount;
      }

      const existing = categoryMap.get(tx.categoryId);
      if (existing) {
        existing.totalAmount += amount;
        existing.transactionCount += 1;
      } else {
        categoryMap.set(tx.categoryId, {
          categoryId: tx.category.id,
          categoryName: tx.category.name,
          type: tx.type,
          color: tx.category.color,
          totalAmount: amount,
          transactionCount: 1,
        });
      }
    }

    const prevIncome = Number(
      prevTransactions.find((p) => p.type === "INCOME")?._sum.amount ?? 0
    );
    const prevExpense = Number(
      prevTransactions.find((p) => p.type === "EXPENSE")?._sum.amount ?? 0
    );

    const calcDelta = (cur: number, prev: number) => {
      if (prev === 0) return cur > 0 ? 100 : 0;
      return Math.round(((cur - prev) / prev) * 1000) / 10;
    };

    const expenseByCategory = Array.from(categoryMap.values())
      .filter((c) => c.type === "EXPENSE")
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .map((c) => ({
        ...c,
        sharePercent:
          totalExpense > 0
            ? Math.round((c.totalAmount / totalExpense) * 1000) / 10
            : 0,
      }));

    const incomeByCategory = Array.from(categoryMap.values())
      .filter((c) => c.type === "INCOME")
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .map((c) => ({
        ...c,
        sharePercent:
          totalIncome > 0
            ? Math.round((c.totalAmount / totalIncome) * 1000) / 10
            : 0,
      }));

    // Build 6-month trend buckets
    const buckets: Array<{
      key: string;
      label: string;
      month: number;
      year: number;
      income: number;
      expense: number;
      balance: number;
    }> = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(year, month - 1 - offset, 1);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      buckets.push({
        key: `${y}-${m}`,
        label: `T${m}/${String(y).slice(-2)}`,
        month: m,
        year: y,
        income: 0,
        expense: 0,
        balance: 0,
      });
    }

    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const tx of trendTransactions) {
      const d = tx.occurredAt;
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const bucket = bucketMap.get(key);
      if (!bucket) continue;
      const amount = Number(tx.amount);
      if (tx.type === "INCOME") bucket.income += amount;
      else bucket.expense += amount;
      bucket.balance = bucket.income - bucket.expense;
    }

    const netBalance = totalIncome - totalExpense;
    const savingRate =
      totalIncome > 0
        ? Math.round(((totalIncome - totalExpense) / totalIncome) * 1000) / 10
        : 0;

    return {
      period: { month, year },
      summary: {
        totalIncome,
        totalExpense,
        netBalance,
        savingRate,
        transactionCount: currentTransactions.length,
        incomeChangePercent: calcDelta(totalIncome, prevIncome),
        expenseChangePercent: calcDelta(totalExpense, prevExpense),
      },
      cashflowTrend: buckets,
      expenseByCategory,
      incomeByCategory,
      budgets,
      budgetAlerts: budgets.filter((b) => b.status !== "SAFE"),
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        amount: Number(t.amount),
        type: t.type,
        occurredAt: t.occurredAt.toISOString(),
        note: t.note,
        category: t.category,
      })),
    };
  }

  static async exportTransactionsCsv(
    userId: string,
    filters: TransactionFilterParams
  ): Promise<string> {
    const where = TransactionService.buildWhereClause(userId, filters);
    const items = await prisma.transaction.findMany({
      where,
      include: { category: { select: { name: true } } },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    });

    const exporter = new TransactionCsvExporter();
    return exporter.xuatBaoCao(
      items.map((t) => ({
        occurredAt: t.occurredAt,
        type: t.type,
        categoryName: t.category.name,
        amount: Number(t.amount),
        note: t.note,
      }))
    );
  }

  static async exportCategorySummaryCsv(
    userId: string,
    month: number,
    year: number
  ): Promise<string> {
    const analytics = await this.getDashboardAnalytics(userId, month, year);
    const rows: CategorySummaryRow[] = [
      ...analytics.expenseByCategory.map((c) => ({
        categoryName: c.categoryName,
        type: c.type,
        totalAmount: c.totalAmount,
        transactionCount: c.transactionCount,
        sharePercent: c.sharePercent,
      })),
      ...analytics.incomeByCategory.map((c) => ({
        categoryName: c.categoryName,
        type: c.type,
        totalAmount: c.totalAmount,
        transactionCount: c.transactionCount,
        sharePercent: c.sharePercent,
      })),
    ];

    const exporter = new CategorySummaryCsvExporter();
    return exporter.xuatBaoCao(rows);
  }
}
