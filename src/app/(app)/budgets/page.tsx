"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Trash2, X } from "lucide-react";
import type { BudgetDTO, CategoryDTO } from "@/types/app";
import { cn, formatCurrency } from "@/lib/format";
import { CategoryIcon } from "@/components/CategoryIcon";

export default function BudgetsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState<BudgetDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [currency, setCurrency] = useState("VND");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<string>("");
  const [limitAmount, setLimitAmount] = useState("");
  const [alertThreshold, setAlertThreshold] = useState("80");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [bRes, catRes, meRes] = await Promise.all([
        fetch(`/api/budgets?month=${month}&year=${year}`),
        fetch("/api/categories?type=EXPENSE"),
        fetch("/api/auth/me"),
      ]);
      if (bRes.ok) {
        const json = await bRes.json();
        setBudgets(json.budgets ?? []);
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
      await loadData();
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: categoryId || null,
          month,
          year,
          limitAmount: Number(limitAmount),
          alertThreshold: Number(alertThreshold),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể lưu ngân sách.");
        return;
      }
      setModalOpen(false);
      loadData();
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Xóa hạn mức ngân sách này?")) return;
    const res = await fetch(`/api/budgets/${id}`, { method: "DELETE" });
    if (res.ok) loadData();
  }

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý ngân sách
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Đặt giới hạn chi tiêu theo tháng và danh mục để kiểm soát vượt chi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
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
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setError("");
              setCategoryId("");
              setLimitAmount("");
              setAlertThreshold("80");
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Thiết lập ngân sách</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600 font-medium">
            Chưa có hạn mức ngân sách nào cho tháng {month}/{year}
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Nhấn &ldquo;Thiết lập ngân sách&rdquo; để bắt đầu giới hạn chi tiêu.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {budgets.map((b) => {
            const width = Math.min(100, b.usagePercent);
            return (
              <div
                key={b.id}
                className={cn(
                  "rounded-2xl border bg-white p-5 shadow-sm space-y-3",
                  b.status === "EXCEEDED"
                    ? "border-rose-300"
                    : b.status === "WARNING"
                      ? "border-amber-300"
                      : "border-slate-200"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white shrink-0"
                      style={{
                        backgroundColor: b.category?.color ?? "#2563eb",
                      }}
                    >
                      <CategoryIcon icon={b.category?.icon ?? "wallet"} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {b.category
                          ? b.category.name
                          : "Tổng ngân sách toàn tháng"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Cảnh báo khi đạt {b.alertThreshold}% hạn mức
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setCategoryId(b.categoryId ?? "");
                        setLimitAmount(String(b.limitAmount));
                        setAlertThreshold(String(b.alertThreshold));
                        setModalOpen(true);
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-600">
                      Đã chi: {formatCurrency(b.spentAmount, currency)}
                    </span>
                    <span className="text-slate-900">
                      Hạn mức: {formatCurrency(b.limitAmount, currency)}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        b.status === "EXCEEDED"
                          ? "bg-rose-600"
                          : b.status === "WARNING"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      )}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 font-semibold",
                      b.status === "EXCEEDED"
                        ? "text-rose-600"
                        : b.status === "WARNING"
                          ? "text-amber-600"
                          : "text-emerald-600"
                    )}
                  >
                    {b.status === "SAFE" ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    {b.status === "EXCEEDED"
                      ? `Vượt mức ${formatCurrency(
                          Math.abs(b.remainingAmount),
                          currency
                        )}`
                      : b.status === "WARNING"
                        ? `Sắp chạm ngưỡng (${b.usagePercent}%)`
                        : `An toàn (${b.usagePercent}%)`}
                  </span>

                  {b.remainingAmount >= 0 && (
                    <span className="text-slate-500">
                      Còn lại: {formatCurrency(b.remainingAmount, currency)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Thiết lập ngân sách ({month}/{year})
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Phạm vi áp dụng
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="">Tổng ngân sách toàn tháng</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      Danh mục: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Số tiền hạn mức
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={limitAmount}
                  onChange={(e) => setLimitAmount(e.target.value)}
                  placeholder="Ví dụ: 3500000"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Ngưỡng cảnh báo (%)
                </label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  required
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Đang lưu..." : "Lưu ngân sách"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
