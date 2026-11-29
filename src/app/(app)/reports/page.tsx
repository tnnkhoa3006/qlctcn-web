"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardAnalyticsDTO } from "@/types/app";
import { formatCurrency } from "@/lib/format";

export default function ReportsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [currency, setCurrency] = useState("VND");
  const [data, setData] = useState<DashboardAnalyticsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [res, meRes] = await Promise.all([
        fetch(`/api/reports/overview?month=${month}&year=${year}`),
        fetch("/api/auth/me"),
      ]);
      if (res.ok) setData(await res.json());
      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user?.currency) setCurrency(me.user.currency);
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

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Báo cáo & Thống kê
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Phân tích dòng tiền, tỷ trọng thu chi theo danh mục và xuất CSV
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

          <a
            href={`/api/reports/export?kind=categories&month=${month}&year=${year}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            <span>CSV Tổng hợp</span>
          </a>

          <a
            href={`/api/reports/export?kind=transactions&month=${month}&year=${year}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>CSV Giao dịch</span>
          </a>
        </div>
      </div>

      {loading || !data ? (
        <div className="h-72 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900 mb-1">
              Biến động dòng tiền 6 tháng
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Theo dõi Thu nhập, Chi tiêu và Số dư ròng qua các tháng
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.cashflowTrend}>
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
                    formatter={(val) =>
                      formatCurrency(Number(val ?? 0), currency)
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Thu nhập"
                    stroke="#16a34a"
                    fill="#16a34a"
                    fillOpacity={0.15}
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Chi tiêu"
                    stroke="#ef4444"
                    fill="#ef4444"
                    fillOpacity={0.15}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4">
                Chi tiết Chi tiêu theo danh mục ({month}/{year})
              </h2>
              {data.expenseByCategory.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  Không có dữ liệu chi tiêu trong tháng.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="py-2 text-left">Danh mục</th>
                      <th className="py-2 text-right">Số GD</th>
                      <th className="py-2 text-right">Tỷ trọng</th>
                      <th className="py-2 text-right">Tổng tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.expenseByCategory.map((c) => (
                      <tr key={c.categoryId}>
                        <td className="py-2.5 font-medium text-slate-800">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                            style={{ backgroundColor: c.color }}
                          />
                          {c.categoryName}
                        </td>
                        <td className="py-2.5 text-right text-slate-600">
                          {c.transactionCount}
                        </td>
                        <td className="py-2.5 text-right text-slate-600">
                          {c.sharePercent}%
                        </td>
                        <td className="py-2.5 text-right font-semibold text-rose-600">
                          {formatCurrency(c.totalAmount, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-4">
                Chi tiết Thu nhập theo danh mục ({month}/{year})
              </h2>
              {data.incomeByCategory.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  Không có dữ liệu thu nhập trong tháng.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="py-2 text-left">Danh mục</th>
                      <th className="py-2 text-right">Số GD</th>
                      <th className="py-2 text-right">Tỷ trọng</th>
                      <th className="py-2 text-right">Tổng tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.incomeByCategory.map((c) => (
                      <tr key={c.categoryId}>
                        <td className="py-2.5 font-medium text-slate-800">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                            style={{ backgroundColor: c.color }}
                          />
                          {c.categoryName}
                        </td>
                        <td className="py-2.5 text-right text-slate-600">
                          {c.transactionCount}
                        </td>
                        <td className="py-2.5 text-right text-slate-600">
                          {c.sharePercent}%
                        </td>
                        <td className="py-2.5 text-right font-semibold text-emerald-600">
                          {formatCurrency(c.totalAmount, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
