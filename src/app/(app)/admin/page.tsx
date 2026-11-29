"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  FolderKanban,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Unlock,
  Users,
} from "lucide-react";
import type { CategoryDTO, TransactionType, UserRole } from "@/types/app";
import { cn, formatCurrency, formatDateVN } from "@/lib/format";
import {
  CategoryIcon,
  COLOR_OPTIONS,
  ICON_OPTIONS,
} from "@/components/CategoryIcon";

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  currency: string;
  createdAt: string;
  _count: { transactions: number; budgets: number; categories: number };
}

interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  detail: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; email: string } | null;
}

export default function AdminPage() {
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"users" | "categories" | "logs">("users");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    lockedUsers: 0,
    totalTransactions: 0,
    systemCategories: 0,
    totalVolume: 0,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [systemCategories, setSystemCategories] = useState<CategoryDTO[]>([]);

  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<TransactionType>("EXPENSE");
  const [catIcon, setCatIcon] = useState("wallet");
  const [catColor, setCatColor] = useState("#3b82f6");
  const [catSaving, setCatSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [ovRes, usersRes, catRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch(`/api/admin/users?search=${encodeURIComponent(search)}`),
        fetch("/api/categories"),
      ]);

      if (ovRes.status === 403 || usersRes.status === 403) {
        setForbidden(true);
        return;
      }

      if (ovRes.ok) {
        const ov = await ovRes.json();
        setStats(ov.stats);
        setLogs(ov.recentLogs ?? []);
      }
      if (usersRes.ok) {
        const u = await usersRes.json();
        setUsers(u.users ?? []);
      }
      if (catRes.ok) {
        const c = await catRes.json();
        setSystemCategories(
          (c.categories ?? []).filter((item: CategoryDTO) => item.isSystem)
        );
      }
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await loadAll();
    })();
    return () => {
      active = false;
    };
  }, [loadAll]);

  async function toggleUserActive(u: AdminUserRow) {
    setError("");
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Không thể cập nhật trạng thái người dùng.");
      return;
    }
    loadAll();
  }

  async function toggleUserRole(u: AdminUserRow) {
    setError("");
    const nextRole: UserRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Không thể thay đổi vai trò.");
      return;
    }
    loadAll();
  }

  async function handleCreateSystemCategory(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCatSaving(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName,
          type: catType,
          icon: catIcon,
          color: catColor,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể tạo danh mục hệ thống.");
        return;
      }
      setCatName("");
      loadAll();
    } finally {
      setCatSaving(false);
    }
  }

  if (forbidden) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <ShieldCheck className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h1 className="text-lg font-bold text-rose-900">
          Không có quyền truy cập
        </h1>
        <p className="text-sm text-rose-700 mt-1">
          Trang này chỉ dành cho Quản trị viên (ADMIN).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Quản trị Hệ thống
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Quản lý tài khoản phân quyền, danh mục mặc định và nhật ký hệ thống
        </p>
      </div>

      {/* System KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tổng người dùng</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {stats.totalUsers}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stats.activeUsers} hoạt động • {stats.lockedUsers} bị khóa
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tổng giao dịch</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {stats.totalTransactions}
          </div>
          <div className="mt-1 text-xs text-slate-500">Toàn hệ thống</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tổng khối lượng GD</span>
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900">
            {formatCurrency(stats.totalVolume, "VND")}
          </div>
          <div className="mt-1 text-xs text-slate-500">Thu + Chi ghi nhận</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Danh mục hệ thống</span>
            <FolderKanban className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {stats.systemCategories}
          </div>
          <div className="mt-1 text-xs text-slate-500">Dùng chung mặc định</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "users" as const, label: "Quản lý Người dùng" },
          { id: "categories" as const, label: "Danh mục Mặc định" },
          { id: "logs" as const, label: "Nhật ký Hệ thống" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium transition",
              tab === t.id
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm người dùng theo tên hoặc email..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <th className="px-4 py-3">Người dùng</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Số GD</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        Đang tải...
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {u.fullName}
                          </div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-xs font-semibold",
                              u.role === "ADMIN"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-50 text-blue-700"
                            )}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-xs font-semibold",
                              u.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            )}
                          >
                            {u.isActive ? "Hoạt động" : "Đã khóa"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {u._count.transactions}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => toggleUserRole(u)}
                              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Đổi thành {u.role === "ADMIN" ? "USER" : "ADMIN"}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleUserActive(u)}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium",
                                u.isActive
                                  ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              )}
                            >
                              {u.isActive ? (
                                <>
                                  <Lock className="w-3 h-3" />
                                  <span>Khóa</span>
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3 h-3" />
                                  <span>Mở khóa</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900 mb-4">
              Thêm danh mục mặc định
            </h2>
            <form onSubmit={handleCreateSystemCategory} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tên danh mục
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ví dụ: Bảo hiểm"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Loại
                </label>
                <select
                  value={catType}
                  onChange={(e) => setCatType(e.target.value as TransactionType)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="EXPENSE">Chi tiêu</option>
                  <option value="INCOME">Thu nhập</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Biểu tượng
                </label>
                <select
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {ICON_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Màu sắc
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_OPTIONS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCatColor(hex)}
                      className={cn(
                        "h-6 w-6 rounded-full border-2",
                        catColor === hex
                          ? "border-slate-900"
                          : "border-transparent"
                      )}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={catSaving}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                <span>{catSaving ? "Đang tạo..." : "Thêm danh mục hệ thống"}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900 mb-4">
              Danh sách danh mục mặc định ({systemCategories.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {systemCategories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-white shrink-0"
                    style={{ backgroundColor: c.color }}
                  >
                    <CategoryIcon icon={c.icon} />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {c.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.type === "INCOME" ? "Thu nhập" : "Chi tiêu"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "logs" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Tác nhân</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    {formatDateVN(l.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {l.actor ? (
                      <div>
                        <div className="font-medium text-slate-900">
                          {l.actor.fullName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {l.actor.email}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Hệ thống</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-700">
                    {l.action}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
