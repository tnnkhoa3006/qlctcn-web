import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { budgetSchema } from "@/lib/validation";
import { BudgetService } from "@/services/budget.service";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
    const year = Number(searchParams.get("year") ?? now.getFullYear());

    const budgets = await BudgetService.listWithProgress(user.id, month, year);
    return NextResponse.json({ budgets, month, year });
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const body = await request.json();
    const parsed = budgetSchema.parse(body);
    const budget = await BudgetService.upsert(user.id, parsed);
    return NextResponse.json({ budget }, { status: 201 });
  });
}
