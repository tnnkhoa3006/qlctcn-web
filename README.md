# Hệ thống Quản lý Chi tiêu Cá nhân (QLCTCN)

Ứng dụng web full-stack xây dựng bằng **Next.js (App Router + TypeScript)**, **Tailwind CSS**, **Prisma ORM** và **PostgreSQL**, bám sát phương pháp **Phân tích & Thiết kế Hướng đối tượng (OOAD)** trong báo cáo `PTTKHT_Nhom12.docx`.

## Kiến trúc dự án (OOAD)
- `prisma/schema.prisma`: Mô hình dữ liệu quan hệ (`User`, `Category`, `Transaction`, `Budget`, `AuditLog`).
- `src/domain/`: Các thực thể miền (`NguoiDung`, `DanhMuc`, `GiaoDich`, `NganSach`, `BaoCao`) đóng gói quy tắc nghiệp vụ và đa hình xuất báo cáo.
- `src/services/`: Tầng xử lý nghiệp vụ tách theo đơn trách nhiệm (`AuthService`, `CategoryService`, `TransactionService`, `BudgetService`, `ReportService`, `AdminService`, `AuditService`).
- `src/app/api/`: REST API Route Handlers kèm validation (`Zod`) và xác thực phiên HTTP-only JWT (`jose` + `bcryptjs`).
- `src/app/(app)/`: Giao diện người dùng (`dashboard`, `transactions`, `budgets`, `categories`, `reports`, `admin`, `profile`).

## Cài đặt & Khởi chạy

1. Tạo database PostgreSQL tên `qlctcn` (hoặc cập nhật `DATABASE_URL` trong `.env`):
   ```bash
   createdb -U postgres qlctcn
   ```
2. Cập nhật file `.env` (tham khảo `.env.example`) với mật khẩu PostgreSQL của bạn.
3. Đồng bộ schema và nạp dữ liệu mẫu:
   ```bash
   npm install
   npx prisma db push
   npm run db:seed
   ```
4. Chạy ứng dụng:
   ```bash
   npm run dev
   ```
   Mở `http://localhost:3000`.

## Tài khoản mẫu (sau khi chạy `npm run db:seed`)
- **Người dùng cá nhân**: `user@qlctcn.vn` / `User@123`
- **Quản trị viên (Admin)**: `admin@qlctcn.vn` / `Admin@123`
