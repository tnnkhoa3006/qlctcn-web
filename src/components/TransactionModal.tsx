"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { CategoryDTO, TransactionDTO, TransactionType } from "@/types/app";
import { formatDateInput } from "@/lib/format";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  categories: CategoryDTO[];
  editing?: TransactionDTO | null;
}

function TransactionModalForm({
  onClose,
  onSaved,
  categories,
  editing,
}: Omit<TransactionModalProps, "open">) {
  const initialType: TransactionType = editing?.type ?? "EXPENSE";
  const initialFiltered = categories.filter((c) => c.type === initialType);

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [categoryId, setCategoryId] = useState(
    editing?.categoryId ?? initialFiltered[0]?.id ?? ""
  );
  const [occurredAt, setOccurredAt] = useState(
    editing ? formatDateInput(editing.occurredAt) : formatDateInput(new Date())
  );
  const [note, setNote] = useState(editing?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    const nextList = categories.filter((c) => c.type === nextType);
    if (!nextList.some((c) => c.id === categoryId)) {
      setCategoryId(nextList[0]?.id ?? "");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const url = editing
        ? `/api/transactions/${editing.id}`
        : "/api/transactions";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount: Number(amount),
          categoryId,
          occurredAt,
          note: note || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể lưu giao dịch.");
        return;
      }

      onSaved();
      onClose();
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-slate-900">
            {editing ? "Chỉnh sửa giao dịch" : "Ghi nhận giao dịch mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleTypeChange("EXPENSE")}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                type === "EXPENSE"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Chi tiêu
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("INCOME")}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                type === "INCOME"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Thu nhập
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Số tiền
            </label>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Ví dụ: 150000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Danh mục
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.isSystem ? "" : "(Cá nhân)"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ngày phát sinh
            </label>
            <input
              type="date"
              required
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ghi chú (tùy chọn)
            </label>
            <textarea
              rows={2}
              maxLength={255}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mô tả ngắn về khoản thu/chi..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Lưu giao dịch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TransactionModal(props: TransactionModalProps) {
  if (!props.open) return null;
  return (
    <TransactionModalForm
      key={props.editing?.id ?? "new"}
      onClose={props.onClose}
      onSaved={props.onSaved}
      categories={props.categories}
      editing={props.editing}
    />
  );
}
