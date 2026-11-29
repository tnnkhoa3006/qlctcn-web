import { escapeCsvCell, formatDateVN } from "@/lib/format";

/**
 * Giao diện đa hình (Polymorphism) cho các bộ xuất báo cáo — minh họa mục 1.2.6.
 */
export interface ReportExporter<TInput> {
  xuatBaoCao(data: TInput): string;
}

export interface TransactionReportRow {
  occurredAt: Date;
  type: "INCOME" | "EXPENSE";
  categoryName: string;
  amount: number;
  note: string | null;
}

export interface CategorySummaryRow {
  categoryName: string;
  type: "INCOME" | "EXPENSE";
  totalAmount: number;
  transactionCount: number;
  sharePercent: number;
}

/**
 * Triển khai xuất báo cáo chi tiết giao dịch dạng CSV (UTF-8 BOM cho Excel).
 */
export class TransactionCsvExporter
  implements ReportExporter<TransactionReportRow[]>
{
  xuatBaoCao(rows: TransactionReportRow[]): string {
    const header = [
      "Ngày giao dịch",
      "Loại",
      "Danh mục",
      "Số tiền",
      "Ghi chú",
    ].map(escapeCsvCell);

    const lines = rows.map((row) =>
      [
        formatDateVN(row.occurredAt),
        row.type === "INCOME" ? "Thu nhập" : "Chi tiêu",
        row.categoryName,
        row.amount,
        row.note ?? "",
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    return "\uFEFF" + [header.join(","), ...lines].join("\r\n");
  }
}

/**
 * Triển khai xuất báo cáo tổng hợp theo danh mục dạng CSV.
 */
export class CategorySummaryCsvExporter
  implements ReportExporter<CategorySummaryRow[]>
{
  xuatBaoCao(rows: CategorySummaryRow[]): string {
    const header = [
      "Danh mục",
      "Loại",
      "Tổng tiền",
      "Số giao dịch",
      "Tỷ trọng (%)",
    ].map(escapeCsvCell);

    const lines = rows.map((row) =>
      [
        row.categoryName,
        row.type === "INCOME" ? "Thu nhập" : "Chi tiêu",
        row.totalAmount,
        row.transactionCount,
        row.sharePercent,
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    return "\uFEFF" + [header.join(","), ...lines].join("\r\n");
  }
}
