import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { transactionSchema } from "@/lib/validation";
import { TransactionService } from "@/services/transaction.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = transactionSchema.parse(body);
    const transaction = await TransactionService.update(user.id, id, parsed);
    return NextResponse.json({ transaction });
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { id } = await context.params;
    await TransactionService.delete(user.id, id);
    return NextResponse.json({ ok: true });
  });
}
