import { prisma } from "@/lib/prisma";
import { NguoiDung } from "@/domain/NguoiDung";
import { hashPassword, verifyPassword } from "@/lib/auth";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { AuditService } from "@/services/audit.service";

export class AuthService {
  static async register(input: {
    fullName: string;
    email: string;
    password: string;
  }) {
    const email = input.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictError("Email này đã được đăng ký tài khoản.");
    }

    const passwordHash = await hashPassword(input.password);
    const created = await prisma.user.create({
      data: {
        email,
        fullName: input.fullName.trim(),
        passwordHash,
        role: "USER",
        isActive: true,
        currency: "VND",
      },
    });

    await AuditService.log({
      actorId: created.id,
      action: "USER_REGISTERED",
      targetType: "User",
      targetId: created.id,
      detail: `Đăng ký tài khoản mới: ${created.email}`,
    });

    return new NguoiDung(created).toPublicDTO();
  }

  static async login(input: { email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    const record = await prisma.user.findUnique({ where: { email } });

    if (!record) {
      throw new UnauthorizedError("Email hoặc mật khẩu không chính xác.");
    }

    const valid = await verifyPassword(input.password, record.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Email hoặc mật khẩu không chính xác.");
    }

    const domainUser = new NguoiDung(record);
    domainUser.ensureActive();

    await AuditService.log({
      actorId: record.id,
      action: "USER_LOGIN",
      targetType: "User",
      targetId: record.id,
      detail: `Đăng nhập hệ thống (${record.role})`,
    });

    return domainUser.toPublicDTO();
  }

  static async updateProfile(
    userId: string,
    input: { fullName: string; currency: "VND" | "USD" }
  ) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName: input.fullName.trim(),
        currency: input.currency,
      },
    });
    return new NguoiDung(updated).toPublicDTO();
  }

  static async changePassword(
    userId: string,
    input: { currentPassword: string; newPassword: string }
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError("Không tìm thấy tài khoản.");
    }

    const valid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new ValidationError("Mật khẩu hiện tại không đúng.");
    }

    const passwordHash = await hashPassword(input.newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await AuditService.log({
      actorId: userId,
      action: "USER_PASSWORD_CHANGED",
      targetType: "User",
      targetId: userId,
      detail: "Người dùng thay đổi mật khẩu",
    });
  }
}
