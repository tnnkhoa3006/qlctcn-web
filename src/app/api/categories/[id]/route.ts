import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import { CategoryService } from "@/services/category.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = categorySchema.parse(body);
    const category = await CategoryService.updateCategory(
      user.id,
      user.role,
      id,
      parsed
    );
    return NextResponse.json({ category });
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { id } = await context.params;
    await CategoryService.deleteCategory(user.id, user.role, id);
    return NextResponse.json({ ok: true });
  });
}
