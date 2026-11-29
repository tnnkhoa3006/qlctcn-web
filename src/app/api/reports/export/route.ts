import { NextResponse } from "next/server";
import type { TransactionType } from "@prisma/client";
import { handleApiError } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { ReportService } from "@/services/report.service";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const kind = searchParams.get("kind") ?? "transactions";
    const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
    const year = Number(searchParams.get("year") ?? now.getFullYear());

    if (kind === "categories") {
      const csv = await ReportService.exportCategorySummaryCsv(
        user.id,
        month,
        year
      );
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="bao-cao-danh-muc-${year}-${month}.csv"`,
        },
      });
    }

    const typeParam = searchParams.get("type");
    const type: TransactionType | undefined =
      typeParam === "INCOME" || typeParam === "EXPENSE" ? typeParam : undefined;

    const csv = await ReportService.exportTransactionsCsv(user.id, {
      search: searchParams.get("search") ?? undefined,
      type,
      categoryId: searchParams.get("categoryId") ?? undefined,
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
      month: searchParams.get("month") ? month : undefined,
      year: searchParams.get("year") ? year : undefined,
    });

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="lich-su-giao-dich-${year}-${month}.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
