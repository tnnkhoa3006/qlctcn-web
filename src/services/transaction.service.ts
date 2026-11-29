import type { Prisma, TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { GiaoDich } from "@/domain/GiaoDich";
import { NotFoundError } from "@/lib/errors";
import { CategoryService } from "@/services/category.service";

export interface TransactionFilterParams {
  search?: string;
  type?: TransactionType;
  categoryId?: string;
  from?: string;
  to?: string;
  month?: number;
  year?: number;
  page?: number;
  pageSize?: number;
}

export class TransactionService {
  static buildWhereClause(
    userId: string,
    filters: TransactionFilterParams
  ): Prisma.TransactionWhereInput {
    const where: Prisma.TransactionWhereInput = { userId };

    if (filters.type) {
      where.type = filters.type;
    }

    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { note: { contains: q, mode: "insensitive" } },
        { category: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    const occurredFilter: Prisma.DateTimeFilter = {};
    if (filters.month && filters.year) {
      const start = new Date(filters.year, filters.month - 1, 1, 0, 0, 0, 0);
      const end = new Date(filters.year, filters.month, 0, 23, 59, 59, 999);
      occurredFilter.gte = start;
      occurredFilter.lte = end;
    } else {
      if (filters.from) {
        occurredFilter.gte = new Date(`${filters.from}T00:00:00.000`);
      }
      if (filters.to) {
        occurredFilter.lte = new Date(`${filters.to}T23:59:59.999`);
      }
    }

    if (occurredFilter.gte || occurredFilter.lte) {
      where.occurredAt = occurredFilter;
    }

    return where;
  }

  static async list(userId: string, filters: TransactionFilterParams) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
    const where = this.buildWhereClause(userId, filters);

    const [items, total, incomeAgg, expenseAgg] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          category: {
            select: { id: true, name: true, type: true, icon: true, color: true },
          },
        },
        orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.transaction.count({ where }),
      prisma.transaction.aggregate({
        where: { ...where, type: "INCOME" },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { ...where, type: "EXPENSE" },
        _sum: { amount: true },
      }),
    ]);

    const totalIncome = Number(incomeAgg._sum.amount ?? 0);
    const totalExpense = Number(expenseAgg._sum.amount ?? 0);

    return {
      items: items.map((item) => ({
        id: item.id,
        amount: Number(item.amount),
        type: item.type,
        occurredAt: item.occurredAt.toISOString(),
        note: item.note,
        categoryId: item.categoryId,
        category: item.category,
        createdAt: item.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      summary: {
        totalIncome,
        totalExpense,
        netBalance: totalIncome - totalExpense,
      },
    };
  }

  static async create(
    userId: string,
    input: {
      amount: number;
      type: TransactionType;
      categoryId: string;
      occurredAt: string;
      note?: string | null;
    }
  ) {
    await CategoryService.ensureAccessible(userId, input.categoryId, input.type);

    const occurredDate = new Date(input.occurredAt);
    const entity = new GiaoDich({
      id: "new",
      amount: input.amount,
      type: input.type,
      occurredAt: occurredDate,
      note: input.note ?? null,
      userId,
      categoryId: input.categoryId,
    });

    const created = await prisma.transaction.create({
      data: {
        amount: entity.amount,
        type: entity.type,
        occurredAt: entity.occurredAt,
        note: entity.note,
        userId,
        categoryId: entity.categoryId,
      },
      include: {
        category: {
          select: { id: true, name: true, type: true, icon: true, color: true },
        },
      },
    });

    return {
      id: created.id,
      amount: Number(created.amount),
      type: created.type,
      occurredAt: created.occurredAt.toISOString(),
      note: created.note,
      categoryId: created.categoryId,
      category: created.category,
    };
  }

  static async update(
    userId: string,
    transactionId: string,
    input: {
      amount: number;
      type: TransactionType;
      categoryId: string;
      occurredAt: string;
      note?: string | null;
    }
  ) {
    const existing = await prisma.transaction.findFirst({
      where: { id: transactionId, userId },
    });
    if (!existing) {
      throw new NotFoundError("Không tìm thấy giao dịch.");
    }

    await CategoryService.ensureAccessible(userId, input.categoryId, input.type);

    const entity = new GiaoDich({
      id: existing.id,
      amount: input.amount,
      type: input.type,
      occurredAt: new Date(input.occurredAt),
      note: input.note ?? null,
      userId,
      categoryId: input.categoryId,
    });

    const updated = await prisma.transaction.update({
      where: { id: transactionId },
      data: {
        amount: entity.amount,
        type: entity.type,
        occurredAt: entity.occurredAt,
        note: entity.note,
        categoryId: entity.categoryId,
      },
      include: {
        category: {
          select: { id: true, name: true, type: true, icon: true, color: true },
        },
      },
    });

    return {
      id: updated.id,
      amount: Number(updated.amount),
      type: updated.type,
      occurredAt: updated.occurredAt.toISOString(),
      note: updated.note,
      categoryId: updated.categoryId,
      category: updated.category,
    };
  }

  static async delete(userId: string, transactionId: string) {
    const existing = await prisma.transaction.findFirst({
      where: { id: transactionId, userId },
    });
    if (!existing) {
      throw new NotFoundError("Không tìm thấy giao dịch.");
    }

    await prisma.transaction.delete({ where: { id: transactionId } });
  }
}
