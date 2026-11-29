import { PrismaClient, TransactionType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SYSTEM_CATEGORIES: Array<{
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}> = [
  { name: "Ăn uống", type: "EXPENSE", icon: "utensils", color: "#ef4444" },
  { name: "Di chuyển", type: "EXPENSE", icon: "car", color: "#f97316" },
  { name: "Nhà ở & Hóa đơn", type: "EXPENSE", icon: "home", color: "#8b5cf6" },
  { name: "Mua sắm", type: "EXPENSE", icon: "shopping-bag", color: "#ec4899" },
  { name: "Giải trí", type: "EXPENSE", icon: "gamepad-2", color: "#06b6d4" },
  { name: "Sức khỏe", type: "EXPENSE", icon: "heart-pulse", color: "#10b981" },
  { name: "Giáo dục", type: "EXPENSE", icon: "graduation-cap", color: "#3b82f6" },
  { name: "Chi phí khác", type: "EXPENSE", icon: "receipt", color: "#64748b" },
  { name: "Lương chính", type: "INCOME", icon: "banknote", color: "#16a34a" },
  { name: "Thưởng & Phụ cấp", type: "INCOME", icon: "gift", color: "#22c55e" },
  { name: "Đầu tư & Lãi", type: "INCOME", icon: "trending-up", color: "#0ea5e9" },
  { name: "Thu nhập khác", type: "INCOME", icon: "wallet", color: "#6366f1" },
];

async function main() {
  console.log("Seeding QLCTCN PostgreSQL database...");

  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const userPassword = await bcrypt.hash("User@123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@qlctcn.vn" },
    update: {},
    create: {
      email: "admin@qlctcn.vn",
      fullName: "Quản trị viên Hệ thống",
      passwordHash: adminPassword,
      role: "ADMIN",
      isActive: true,
      currency: "VND",
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: "user@qlctcn.vn" },
    update: {},
    create: {
      email: "user@qlctcn.vn",
      fullName: "Nguyễn Hữu Tú",
      passwordHash: userPassword,
      role: "USER",
      isActive: true,
      currency: "VND",
    },
  });

  const catMap = new Map<string, string>();
  for (const cat of SYSTEM_CATEGORIES) {
    const existing = await prisma.category.findFirst({
      where: { isSystem: true, name: cat.name, type: cat.type },
    });
    if (existing) {
      catMap.set(cat.name, existing.id);
    } else {
      const created = await prisma.category.create({
        data: { ...cat, isSystem: true, userId: null },
      });
      catMap.set(cat.name, created.id);
    }
  }

  const existingTxCount = await prisma.transaction.count({
    where: { userId: demoUser.id },
  });

  if (existingTxCount === 0) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth(); // 0-based

    const sampleTransactions: Array<{
      cat: string;
      type: TransactionType;
      amount: number;
      monthOffset: number;
      day: number;
      note: string;
    }> = [
      // 2 tháng trước
      { cat: "Lương chính", type: "INCOME", amount: 15000000, monthOffset: -2, day: 5, note: "Lương tháng" },
      { cat: "Nhà ở & Hóa đơn", type: "EXPENSE", amount: 4200000, monthOffset: -2, day: 7, note: "Tiền trọ, điện, nước, internet" },
      { cat: "Ăn uống", type: "EXPENSE", amount: 2800000, monthOffset: -2, day: 15, note: "Chi phí ăn uống cả tháng" },
      { cat: "Di chuyển", type: "EXPENSE", amount: 650000, monthOffset: -2, day: 18, note: "Xăng xe và gửi xe" },
      { cat: "Giải trí", type: "EXPENSE", amount: 900000, monthOffset: -2, day: 22, note: "Xem phim, cafe cuối tuần" },

      // Tháng trước
      { cat: "Lương chính", type: "INCOME", amount: 15500000, monthOffset: -1, day: 5, note: "Lương tháng" },
      { cat: "Thưởng & Phụ cấp", type: "INCOME", amount: 2000000, monthOffset: -1, day: 12, note: "Thưởng hoàn thành sprint" },
      { cat: "Nhà ở & Hóa đơn", type: "EXPENSE", amount: 4350000, monthOffset: -1, day: 6, note: "Tiền phòng + điện nước" },
      { cat: "Ăn uống", type: "EXPENSE", amount: 3150000, monthOffset: -1, day: 14, note: "Đi chợ và ăn trưa văn phòng" },
      { cat: "Mua sắm", type: "EXPENSE", amount: 1850000, monthOffset: -1, day: 19, note: "Mua đồ dùng cá nhân" },
      { cat: "Di chuyển", type: "EXPENSE", amount: 720000, monthOffset: -1, day: 21, note: "Đổ xăng, Grab" },
      { cat: "Giáo dục", type: "EXPENSE", amount: 1200000, monthOffset: -1, day: 25, note: "Mua sách và khóa học online" },

      // Tháng hiện tại
      { cat: "Lương chính", type: "INCOME", amount: 16000000, monthOffset: 0, day: 5, note: "Lương tháng hiện tại" },
      { cat: "Đầu tư & Lãi", type: "INCOME", amount: 1450000, monthOffset: 0, day: 10, note: "Lãi tiết kiệm & cổ tức" },
      { cat: "Nhà ở & Hóa đơn", type: "EXPENSE", amount: 4300000, monthOffset: 0, day: 6, note: "Tiền thuê nhà và hóa đơn dịch vụ" },
      { cat: "Ăn uống", type: "EXPENSE", amount: 2650000, monthOffset: 0, day: 12, note: "Siêu thị và ăn uống hàng ngày" },
      { cat: "Ăn uống", type: "EXPENSE", amount: 680000, monthOffset: 0, day: Math.min(now.getDate(), 20), note: "Liên hoan nhóm đồ án" },
      { cat: "Di chuyển", type: "EXPENSE", amount: 580000, monthOffset: 0, day: 14, note: "Xăng xe tháng" },
      { cat: "Mua sắm", type: "EXPENSE", amount: 2100000, monthOffset: 0, day: 16, note: "Phụ kiện làm việc" },
      { cat: "Sức khỏe", type: "EXPENSE", amount: 450000, monthOffset: 0, day: 18, note: "Khám sức khỏe định kỳ" },
      { cat: "Giải trí", type: "EXPENSE", amount: 790000, monthOffset: 0, day: Math.min(now.getDate(), 24), note: "Cafe & giải trí" },
    ];

    await prisma.transaction.createMany({
      data: sampleTransactions.map((t) => ({
        userId: demoUser.id,
        categoryId: catMap.get(t.cat)!,
        type: t.type,
        amount: t.amount,
        occurredAt: new Date(y, m + t.monthOffset, t.day, 10, 0, 0),
        note: t.note,
      })),
    });

    const curMonth = m + 1;
    const curYear = y;

    await prisma.budget.createMany({
      data: [
        {
          userId: demoUser.id,
          categoryId: null,
          month: curMonth,
          year: curYear,
          limitAmount: 13000000,
          alertThreshold: 80,
        },
        {
          userId: demoUser.id,
          categoryId: catMap.get("Ăn uống")!,
          month: curMonth,
          year: curYear,
          limitAmount: 3500000,
          alertThreshold: 80,
        },
        {
          userId: demoUser.id,
          categoryId: catMap.get("Mua sắm")!,
          month: curMonth,
          year: curYear,
          limitAmount: 2000000,
          alertThreshold: 80,
        },
        {
          userId: demoUser.id,
          categoryId: catMap.get("Giải trí")!,
          month: curMonth,
          year: curYear,
          limitAmount: 1000000,
          alertThreshold: 75,
        },
      ],
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "SYSTEM_SEEDED",
      targetType: "System",
      detail: "Khởi tạo dữ liệu mẫu hệ thống Quản lý Chi tiêu Cá nhân",
    },
  });

  console.log("Seed completed!");
  console.log("Demo Admin: admin@qlctcn.vn / Admin@123");
  console.log("Demo User : user@qlctcn.vn / User@123");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
