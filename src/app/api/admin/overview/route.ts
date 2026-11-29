import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireAdmin } from "@/lib/auth";
import { AdminService } from "@/services/admin.service";

export async function GET() {
  return withApiHandler(async () => {
    await requireAdmin();
    const overview = await AdminService.getSystemOverview();
    return NextResponse.json(overview);
  });
}
