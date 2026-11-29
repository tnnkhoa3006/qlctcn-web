import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireAdmin } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import { AdminService } from "@/services/admin.service";

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = categorySchema.parse(body);
    const category = await AdminService.createSystemCategory(admin.id, parsed);
    return NextResponse.json({ category }, { status: 201 });
  });
}
