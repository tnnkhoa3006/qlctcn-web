import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { BudgetService } from "@/services/budget.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { id } = await context.params;
    await BudgetService.delete(user.id, id);
    return NextResponse.json({ ok: true });
  });
}
