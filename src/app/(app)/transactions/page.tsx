"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { CategoryDTO, TransactionDTO } from "@/types/app";
import { cn, formatCurrency, formatDateVN } from "@/lib/format";
import { CategoryIcon } from "@/components/CategoryIcon";
import { TransactionModal } from "@/components/TransactionModal";

export default function TransactionsPage() {
  const [items, setItems] = useState<TransactionDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [currency, setCurrency] = useState("VND");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
  });

  const [search, setSearch] = useState("");
  const [type, setType] = useState<"" | "INCOME" | "EXPENSE">("");
  const [categoryId, setCategoryId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionDTO | null>(null);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", "15");
      if (search.trim()) params.set("search", search.trim());
      if (type) params.set("type", type);
      if (categoryId) params.set("categoryId", categoryId);
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const [txRes, catRes, meRes] = await Promise.all([
        fetch(`/api/transactions?${params.toString()}`),
        fetch("/api/categories"),
        fetch("/api/auth/me"),
      ]);

      if (txRes.ok) {
        const json = await txRes.json();
        setItems(json.items ?? []);
        setTotal(json.total ?? 0);
        setTotalPages(json.totalPages ?? 1);
        setSummary(
          json.summary ?? { totalIncome: 0, totalExpense: 0, netBalance: 0 }
        );
      }
      if (catRes.ok) {
        const catJson = await catRes.json();
        setCategories(catJson.categories ?? []);
      }
      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson.user?.currency) setCurrency(meJson.user.currency);
      }
    } catch {
      setError("Không thể tải danh sách giao dịch.");
    } finally {
      setLoading(false);
    }
  }, [page, search, type, categoryId, from, to]);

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

  async function handleDelete(id: string) {
    if (!confirm("Bạn chắc chắn muốn xóa giao dịch này?")) return;
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (res.ok) {
      loadData();
    } else {
      const data = await res.json();
      setError(data.error || "Xóa giao dịch thất bại.");
    }
  }

  const exportParams = new URLSearchParams({ kind: "transactions" });
  if (search.trim()) exportParams.set("search", search.trim());
  if (type) exportParams.set("type", type);
  if (categoryId) exportParams.set("categoryId", categoryId);
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  const exportUrl = `/api/reports/export?${exportParams.toString()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Lịch sử giao dịch
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ghi nhận, tìm kiếm và quản lý toàn bộ khoản thu nhập và chi tiêu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            <span>Xuất CSV</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm giao dịch</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Tìm theo ghi chú hoặc danh mục..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={type}
            onChange={(e) => {
              setPage(1);
              setType(e.target.value as "" | "INCOME" | "EXPENSE");
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Tất cả loại</option>
            <option value="EXPENSE">Chi tiêu</option>
            <option value="INCOME">Thu nhập</option>
          </select>

          <select
            value={categoryId}
            onChange={(e) => {
              setPage(1);
              setCategoryId(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === "INCOME" ? "Thu" : "Chi"})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setType("");
              setCategoryId("");
              setFrom("");
              setTo("");
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Đặt lại bộ lọc
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 shrink-0">Từ ngày:</span>
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setPage(1);
                setFrom(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 shrink-0">Đến ngày:</span>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setPage(1);
                setTo(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Filtered summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="text-xs text-slate-500">Tổng thu (theo bộ lọc)</div>
          <div className="text-lg font-bold text-emerald-600 mt-0.5">
            {formatCurrency(summary.totalIncome, currency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="text-xs text-slate-500">Tổng chi (theo bộ lọc)</div>
          <div className="text-lg font-bold text-rose-600 mt-0.5">
            {formatCurrency(summary.totalExpense, currency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="text-xs text-slate-500">Chênh lệch ({total} GD)</div>
          <div
            className={cn(
              "text-lg font-bold mt-0.5",
              summary.netBalance >= 0 ? "text-slate-900" : "text-rose-600"
            )}
          >
            {formatCurrency(summary.netBalance, currency)}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Ngày</th>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Ghi chú</th>
                <th className="px-4 py-3 text-right">Số tiền</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Không tìm thấy giao dịch nào phù hợp.
                  </td>
                </tr>
              ) : (
                items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {formatDateVN(tx.occurredAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-white shrink-0"
                          style={{ backgroundColor: tx.category.color }}
                        >
                          <CategoryIcon
                            icon={tx.category.icon}
                            className="w-3.5 h-3.5"
                          />
                        </span>
                        <span className="font-medium text-slate-900">
                          {tx.category.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                      {tx.note || <span className="text-slate-300">—</span>}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-3 text-right font-semibold whitespace-nowrap",
                        tx.type === "INCOME"
                          ? "text-emerald-600"
                          : "text-rose-600"
                      )}
                    >
                      {tx.type === "INCOME" ? "+" : "-"}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(tx);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tx.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Trang {page} / {totalPages} (Tổng {total} giao dịch)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40 hover:bg-slate-50"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40 hover:bg-slate-50"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
        categories={categories}
        editing={editing}
      />
    </div>
  );
}
