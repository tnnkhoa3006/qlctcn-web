import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireAdmin } from "@/lib/auth";
import { AdminService } from "@/services/admin.service";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const users = await AdminService.listUsers(search);
    return NextResponse.json({ users });
  });
}
