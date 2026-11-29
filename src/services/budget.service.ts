import { prisma } from "@/lib/prisma";
import { NganSach } from "@/domain/NganSach";
import { NotFoundError } from "@/lib/errors";
import { CategoryService } from "@/services/category.service";

export class BudgetService {
  static async listWithProgress(userId: string, month: number, year: number) {
    const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    const [budgets, expensesByCat] = await Promise.all([
      prisma.budget.findMany({
        where: { userId, month, year },
        include: {
          category: {
            select: { id: true, name: true, icon: true, color: true },
          },
        },
        orderBy: [{ categoryId: "asc" }, { createdAt: "asc" }],
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: {
          userId,
          type: "EXPENSE",
          occurredAt: { gte: start, lte: end },
        },
        _sum: { amount: true },
      }),
    ]);

    const spentByCategory = new Map<string, number>();
    let totalSpent = 0;

    for (const row of expensesByCat) {
      const val = Number(row._sum.amount ?? 0);
      spentByCategory.set(row.categoryId, val);
      totalSpent += val;
    }

    return budgets.map((b) => {
      const limitAmount = Number(b.limitAmount);
      const spentAmount = b.categoryId
        ? spentByCategory.get(b.categoryId) ?? 0
        : totalSpent;

      const entity = new NganSach({
        id: b.id,
        userId: b.userId,
        categoryId: b.categoryId,
        month: b.month,
        year: b.year,
        limitAmount,
        alertThreshold: b.alertThreshold,
      });

      const evaluation = entity.evaluateUsage(spentAmount);

      return {
        id: b.id,
        categoryId: b.categoryId,
        category: b.category,
        month: b.month,
        year: b.year,
        limitAmount,
        alertThreshold: b.alertThreshold,
        ...evaluation,
      };
    });
  }

  static async upsert(
    userId: string,
    input: {
      categoryId?: string | null;
      month: number;
      year: number;
      limitAmount: number;
      alertThreshold: number;
    }
  ) {
    const normalizedCategoryId = input.categoryId || null;
    if (normalizedCategoryId) {
      await CategoryService.ensureAccessible(
        userId,
        normalizedCategoryId,
        "EXPENSE"
      );
    }

    new NganSach({
      id: "new",
      userId,
      categoryId: normalizedCategoryId,
      month: input.month,
      year: input.year,
      limitAmount: input.limitAmount,
      alertThreshold: input.alertThreshold,
    });

    const existing = await prisma.budget.findFirst({
      where: {
        userId,
        categoryId: normalizedCategoryId,
        month: input.month,
        year: input.year,
      },
    });

    if (existing) {
      return prisma.budget.update({
        where: { id: existing.id },
        data: {
          limitAmount: input.limitAmount,
          alertThreshold: input.alertThreshold,
        },
        include: {
          category: {
            select: { id: true, name: true, icon: true, color: true },
          },
        },
      });
    }

    return prisma.budget.create({
      data: {
        userId,
        categoryId: normalizedCategoryId,
        month: input.month,
        year: input.year,
        limitAmount: input.limitAmount,
        alertThreshold: input.alertThreshold,
      },
      include: {
        category: {
          select: { id: true, name: true, icon: true, color: true },
        },
      },
    });
  }

  static async delete(userId: string, budgetId: string) {
    const existing = await prisma.budget.findFirst({
      where: { id: budgetId, userId },
    });
    if (!existing) {
      throw new NotFoundError("Không tìm thấy ngân sách.");
    }
    await prisma.budget.delete({ where: { id: budgetId } });
  }
}
