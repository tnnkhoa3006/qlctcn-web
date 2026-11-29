"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryDTO, DashboardAnalyticsDTO } from "@/types/app";
import { cn, formatCurrency, formatDateVN } from "@/lib/format";
import { CategoryIcon } from "@/components/CategoryIcon";
import { TransactionModal } from "@/components/TransactionModal";

export default function DashboardPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [currency, setCurrency] = useState("VND");
  const [data, setData] = useState<DashboardAnalyticsDTO | null>(null);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [overviewRes, catRes, meRes] = await Promise.all([
        fetch(`/api/reports/overview?month=${month}&year=${year}`),
        fetch("/api/categories"),
        fetch("/api/auth/me"),
      ]);
      if (overviewRes.ok) {
        setData(await overviewRes.json());
      }
      if (catRes.ok) {
        const catJson = await catRes.json();
        setCategories(catJson.categories ?? []);
      }
      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson.user?.currency) setCurrency(meJson.user.currency);
      }
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await fetchAll();
    })();
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Tổng quan tài chính
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi thu nhập, chi tiêu và tiến độ ngân sách tháng {month}/
            {year}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                Tháng {m}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm giao dịch</span>
          </button>
        </div>
      </div>

      {/* Budget Alerts */}
      {data && data.budgetAlerts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Cảnh báo ngân sách tháng {month}/{year}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {data.budgetAlerts.map((b) => (
              <div
                key={b.id}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-xs font-medium border",
                  b.status === "EXCEEDED"
                    ? "bg-rose-50 border-rose-200 text-rose-800"
                    : "bg-white border-amber-200 text-amber-800"
                )}
              >
                <span className="font-semibold">
                  {b.category ? b.category.name : "Tổng ngân sách tháng"}:
                </span>{" "}
                đã dùng {b.usagePercent}% (
                {formatCurrency(b.spentAmount, currency)} /{" "}
                {formatCurrency(b.limitAmount, currency)})
                {b.status === "EXCEEDED" ? " — ĐÃ VƯỢT HẠN MỨC!" : " — Sắp đạt ngưỡng"}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Tổng thu nhập</span>
                <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-emerald-600">
                {formatCurrency(data.summary.totalIncome, currency)}
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  {data.summary.incomeChangePercent >= 0 ? "+" : ""}
                  {data.summary.incomeChangePercent}% so với tháng trước
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Tổng chi tiêu</span>
                <span className="rounded-lg bg-rose-50 p-1.5 text-rose-600">
                  <ArrowDownRight className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-rose-600">
                {formatCurrency(data.summary.totalExpense, currency)}
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                <span>
                  {data.summary.expenseChangePercent >= 0 ? "+" : ""}
                  {data.summary.expenseChangePercent}% so với tháng trước
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Số dư ròng</span>
                <span className="rounded-lg bg-blue-50 p-1.5 text-blue-600">
                  <Wallet className="w-4 h-4" />
                </span>
              </div>
              <div
                className={cn(
                  "mt-2 text-2xl font-bold",
                  data.summary.netBalance >= 0
                    ? "text-slate-900"
                    : "text-rose-600"
                )}
              >
                {formatCurrency(data.summary.netBalance, currency)}
              </div>
              <div className="mt-1.5 text-xs text-slate-500">
                {data.summary.transactionCount} giao dịch trong tháng
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Tỷ lệ tiết kiệm</span>
                <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-indigo-600 font-semibold">
                  KPI
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-indigo-600">
                {data.summary.savingRate}%
              </div>
              <div className="mt-1.5 text-xs text-slate-500">
                (Thu nhập - Chi tiêu) / Thu nhập
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Xu hướng Thu – Chi 6 tháng
                  </h2>
                  <p className="text-xs text-slate-500">
                    So sánh dòng tiền vào và ra theo từng tháng
                  </p>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.cashflowTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) =>
                        v >= 1_000_000
                          ? `${(v / 1_000_000).toFixed(1)}M`
                          : String(v)
                      }
                    />
                    <Tooltip
                      formatter={(value) =>
                        formatCurrency(Number(value ?? 0), currency)
                      }
                    />
                    <Bar
                      dataKey="income"
                      name="Thu nhập"
                      fill="#16a34a"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="expense"
                      name="Chi tiêu"
                      fill="#ef4444"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Cơ cấu chi tiêu tháng {month}
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                Phân bổ theo từng danh mục
              </p>

              {data.expenseByCategory.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                  Chưa có khoản chi nào trong tháng này
                </div>
              ) : (
                <>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.expenseByCategory}
                          dataKey="totalAmount"
                          nameKey="categoryName"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={75}
                          paddingAngle={2}
                        >
                          {data.expenseByCategory.map((entry) => (
                            <Cell key={entry.categoryId} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) =>
                            formatCurrency(Number(val ?? 0), currency)
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 mt-2 max-h-32 overflow-y-auto pr-1">
                    {data.expenseByCategory.map((c) => (
                      <div
                        key={c.categoryId}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c.color }}
                          />
                          <span className="truncate text-slate-700">
                            {c.categoryName}
                          </span>
                        </div>
                        <span className="font-medium text-slate-900 shrink-0">
                          {c.sharePercent}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Bottom Grid: Recent Transactions & Budgets */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">
                  Giao dịch gần đây
                </h2>
                <Link
                  href="/transactions"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Xem tất cả →
                </Link>
              </div>

              {data.recentTransactions.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400">
                  Chưa có giao dịch nào. Hãy thêm giao dịch đầu tiên!
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-3 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-white shrink-0"
                          style={{ backgroundColor: tx.category.color }}
                        >
                          <CategoryIcon icon={tx.category.icon} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {tx.category.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {formatDateVN(tx.occurredAt)}
                            {tx.note ? ` • ${tx.note}` : ""}
                          </div>
                        </div>
                      </div>
                      <div
                        className={cn(
                          "text-sm font-semibold shrink-0",
                          tx.type === "INCOME"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        )}
                      >
                        {tx.type === "INCOME" ? "+" : "-"}
                        {formatCurrency(tx.amount, currency)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">
                  Tiến độ ngân sách tháng {month}/{year}
                </h2>
                <Link
                  href="/budgets"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Quản lý →
                </Link>
              </div>

              {data.budgets.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400">
                  Chưa thiết lập ngân sách cho tháng này.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.budgets.map((b) => {
                    const barWidth = Math.min(100, b.usagePercent);
                    return (
                      <div key={b.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-800">
                            {b.category
                              ? b.category.name
                              : "Tổng ngân sách tháng"}
                          </span>
                          <span className="text-xs text-slate-600">
                            {formatCurrency(b.spentAmount, currency)} /{" "}
                            {formatCurrency(b.limitAmount, currency)} (
                            {b.usagePercent}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              b.status === "EXCEEDED"
                                ? "bg-rose-600"
                                : b.status === "WARNING"
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            )}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchAll}
        categories={categories}
      />
    </div>
  );
}
