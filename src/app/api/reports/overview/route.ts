import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { ReportService } from "@/services/report.service";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
    const year = Number(searchParams.get("year") ?? now.getFullYear());

    const analytics = await ReportService.getDashboardAnalytics(
      user.id,
      month,
      year
    );
    return NextResponse.json(analytics);
  });
}
