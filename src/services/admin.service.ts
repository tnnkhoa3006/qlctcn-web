import type { TransactionType, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { AuditService } from "@/services/audit.service";

export class AdminService {
  static async getSystemOverview() {
    const [
      totalUsers,
      activeUsers,
      totalTransactions,
      systemCategories,
      volumeAgg,
      recentLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.transaction.count(),
      prisma.category.count({ where: { isSystem: true } }),
      prisma.transaction.aggregate({ _sum: { amount: true } }),
      prisma.auditLog.findMany({
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

    return {
      stats: {
        totalUsers,
        activeUsers,
        lockedUsers: totalUsers - activeUsers,
        totalTransactions,
        systemCategories,
        totalVolume: Number(volumeAgg._sum.amount ?? 0),
      },
      recentLogs: recentLogs.map((l) => ({
        id: l.id,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        detail: l.detail,
        createdAt: l.createdAt.toISOString(),
        actor: l.actor,
      })),
    };
  }

  static async listUsers(search?: string) {
    const users = await prisma.user.findMany({
      where: search?.trim()
        ? {
            OR: [
              { fullName: { contains: search.trim(), mode: "insensitive" } },
              { email: { contains: search.trim(), mode: "insensitive" } },
            ],
          }
        : undefined,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        currency: true,
        createdAt: true,
        _count: {
          select: {
            transactions: true,
            budgets: true,
            categories: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return users.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
    }));
  }

  static async updateUser(
    adminId: string,
    targetUserId: string,
    input: { isActive?: boolean; role?: UserRole }
  ) {
    const target = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) {
      throw new NotFoundError("Không tìm thấy người dùng.");
    }

    if (adminId === targetUserId) {
      if (input.isActive === false) {
        throw new ValidationError("Bạn không thể tự khóa tài khoản quản trị của chính mình.");
      }
      if (input.role && input.role !== "ADMIN") {
        throw new ValidationError("Bạn không thể tự hạ quyền quản trị của chính mình.");
      }
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: {
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        currency: true,
        createdAt: true,
      },
    });

    await AuditService.log({
      actorId: adminId,
      action: "ADMIN_USER_UPDATED",
      targetType: "User",
      targetId: targetUserId,
      detail: `Cập nhật ${updated.email}: active=${updated.isActive}, role=${updated.role}`,
    });

    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  static async createSystemCategory(
    adminId: string,
    input: { name: string; type: TransactionType; icon: string; color: string }
  ) {
    const trimmed = input.name.trim();
    const duplicate = await prisma.category.findFirst({
      where: {
        isSystem: true,
        type: input.type,
        name: { equals: trimmed, mode: "insensitive" },
      },
    });
    if (duplicate) {
      throw new ConflictError("Danh mục hệ thống này đã tồn tại.");
    }

    const created = await prisma.category.create({
      data: {
        name: trimmed,
        type: input.type,
        icon: input.icon,
        color: input.color,
        isSystem: true,
        userId: null,
      },
    });

    await AuditService.log({
      actorId: adminId,
      action: "SYSTEM_CATEGORY_CREATED",
      targetType: "Category",
      targetId: created.id,
      detail: `Tạo danh mục mặc định: ${created.name} (${created.type})`,
    });

    return created;
  }
}
