import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  PiggyBank,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-blue-50/40 flex flex-col">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 leading-tight">
                QLCTCN
              </div>
              <div className="text-[11px] text-slate-500">
                Đồ án PTTKHT – Nhóm 12
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm transition"
            >
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-medium text-blue-700 mb-6">
            Next.js + PostgreSQL + Prisma + OOAD
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            Kiểm soát tài chính cá nhân{" "}
            <span className="text-blue-600">chủ động & minh bạch</span>
          </h1>
          <p className="mt-5 text-lg text-slate-600 leading-relaxed">
            Hệ thống Quản lý Chi tiêu Cá nhân giúp ghi nhận giao dịch thu chi,
            đặt hạn mức ngân sách theo từng danh mục, cảnh báo vượt chi và trực
            quan hóa dòng tiền qua biểu đồ báo cáo.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition"
            >
              <span>Bắt đầu sử dụng</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Tạo tài khoản mới
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-4">
              <Wallet className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900">
              Ghi nhận Thu – Chi
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Theo dõi giao dịch theo danh mục, tìm kiếm & lọc lịch sử linh
              hoạt.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 mb-4">
              <PiggyBank className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900">Quản lý Ngân sách</h3>
            <p className="mt-2 text-sm text-slate-600">
              Thiết lập hạn mức tháng hoặc theo danh mục, cảnh báo khi gần vượt
              ngưỡng.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900">Báo cáo Thống kê</h3>
            <p className="mt-2 text-sm text-slate-600">
              Biểu đồ dòng tiền 6 tháng, cơ cấu danh mục và xuất báo cáo CSV.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900">Phân quyền Quản trị</h3>
            <p className="mt-2 text-sm text-slate-600">
              Bảo mật phiên đăng nhập, quản lý người dùng và danh mục hệ thống.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
