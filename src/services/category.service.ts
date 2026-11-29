import type { TransactionType, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DanhMuc } from "@/domain/DanhMuc";
import { ConflictError, NotFoundError } from "@/lib/errors";

export class CategoryService {
  static async listAccessible(userId: string, type?: TransactionType) {
    const categories = await prisma.category.findMany({
      where: {
        ...(type ? { type } : {}),
        OR: [{ isSystem: true }, { userId }],
      },
      orderBy: [{ isSystem: "desc" }, { type: "asc" }, { name: "asc" }],
    });
    return categories;
  }

  static async ensureAccessible(
    userId: string,
    categoryId: string,
    expectedType?: TransactionType
  ) {
    const cat = await prisma.category.findFirst({
      where: {
        id: categoryId,
        OR: [{ isSystem: true }, { userId }],
      },
    });
    if (!cat) {
      throw new NotFoundError("Không tìm thấy danh mục hoặc bạn không có quyền sử dụng.");
    }
    if (expectedType && cat.type !== expectedType) {
      throw new ConflictError(
        `Danh mục "${cat.name}" thuộc loại ${
          cat.type === "INCOME" ? "Thu nhập" : "Chi tiêu"
        }, không khớp với loại giao dịch đã chọn.`
      );
    }
    return cat;
  }

  static async createForUser(
    userId: string,
    input: { name: string; type: TransactionType; icon: string; color: string }
  ) {
    const entity = new DanhMuc({
      id: "new",
      name: input.name,
      type: input.type,
      icon: input.icon,
      color: input.color,
      isSystem: false,
      userId,
    });

    const duplicate = await prisma.category.findFirst({
      where: {
        type: entity.type,
        name: { equals: entity.name, mode: "insensitive" },
        OR: [{ isSystem: true }, { userId }],
      },
    });
    if (duplicate) {
      throw new ConflictError("Tên danh mục này đã tồn tại.");
    }

    return prisma.category.create({
      data: {
        name: entity.name,
        type: entity.type,
        icon: input.icon,
        color: input.color,
        isSystem: false,
        userId,
      },
    });
  }

  static async updateCategory(
    actorId: string,
    actorRole: UserRole,
    categoryId: string,
    input: { name: string; type: TransactionType; icon: string; color: string }
  ) {
    const existing = await prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!existing) {
      throw new NotFoundError("Không tìm thấy danh mục.");
    }

    const domainCat = new DanhMuc(existing);
    domainCat.ensureEditableBy(actorId, actorRole);

    const trimmedName = input.name.trim();
    const duplicate = await prisma.category.findFirst({
      where: {
        id: { not: categoryId },
        type: input.type,
        name: { equals: trimmedName, mode: "insensitive" },
        OR: existing.isSystem
          ? [{ isSystem: true }]
          : [{ isSystem: true }, { userId: existing.userId }],
      },
    });
    if (duplicate) {
      throw new ConflictError("Tên danh mục đã trùng với một danh mục khác.");
    }

    return prisma.category.update({
      where: { id: categoryId },
      data: {
        name: trimmedName,
        type: input.type,
        icon: input.icon,
        color: input.color,
      },
    });
  }

  static async deleteCategory(
    actorId: string,
    actorRole: UserRole,
    categoryId: string
  ) {
    const existing = await prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!existing) {
      throw new NotFoundError("Không tìm thấy danh mục.");
    }

    const domainCat = new DanhMuc(existing);
    domainCat.ensureEditableBy(actorId, actorRole);

    const [txCount, budgetCount] = await Promise.all([
      prisma.transaction.count({ where: { categoryId } }),
      prisma.budget.count({ where: { categoryId } }),
    ]);

    if (txCount > 0 || budgetCount > 0) {
      throw new ConflictError(
        `Không thể xóa danh mục "${existing.name}" vì đang được sử dụng trong ${txCount} giao dịch và ${budgetCount} ngân sách.`
      );
    }

    await prisma.category.delete({ where: { id: categoryId } });
  }
}
