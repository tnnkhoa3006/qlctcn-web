import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireAdmin } from "@/lib/auth";
import { adminUserUpdateSchema } from "@/lib/validation";
import { AdminService } from "@/services/admin.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminUserUpdateSchema.parse(body);
    const user = await AdminService.updateUser(admin.id, id, parsed);
    return NextResponse.json({ user });
  });
}
