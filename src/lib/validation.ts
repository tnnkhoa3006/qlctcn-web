import { z } from "zod";

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Họ tên phải có ít nhất 2 ký tự.")
    .max(80, "Họ tên không vượt quá 80 ký tự."),
  email: z.string().trim().email("Email không đúng định dạng.").toLowerCase(),
  password: z
    .string()
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự.")
    .max(100, "Mật khẩu tối đa 100 ký tự."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email không đúng định dạng.").toLowerCase(),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Họ tên phải có ít nhất 2 ký tự.")
    .max(80, "Họ tên không vượt quá 80 ký tự."),
  currency: z.enum(["VND", "USD"]),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại."),
  newPassword: z
    .string()
    .min(6, "Mật khẩu mới phải có ít nhất 6 ký tự.")
    .max(100, "Mật khẩu tối đa 100 ký tự."),
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên danh mục không được để trống.")
    .max(50, "Tên danh mục tối đa 50 ký tự."),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().trim().min(1).max(30).default("wallet"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Mã màu phải theo định dạng hex (#RRGGBB).")
    .default("#2563eb"),
});

export const transactionSchema = z.object({
  amount: z.coerce
    .number()
    .positive("Số tiền phải lớn hơn 0.")
    .max(1_000_000_000_000, "Số tiền vượt quá giới hạn cho phép."),
  type: z.enum(["INCOME", "EXPENSE"]),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục."),
  occurredAt: z.string().min(1, "Vui lòng chọn ngày giao dịch."),
  note: z.string().trim().max(255, "Ghi chú tối đa 255 ký tự.").optional().nullable(),
});

export const budgetSchema = z.object({
  categoryId: z.string().nullable().optional(),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  limitAmount: z.coerce
    .number()
    .positive("Hạn mức ngân sách phải lớn hơn 0.")
    .max(1_000_000_000_000, "Hạn mức vượt quá giới hạn cho phép."),
  alertThreshold: z.coerce.number().int().min(10).max(100).default(80),
});

export const adminUserUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(["USER", "ADMIN"]).optional(),
});
