import { NextResponse } from "next/server";
import type { TransactionType } from "@prisma/client";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { transactionSchema } from "@/lib/validation";
import { TransactionService } from "@/services/transaction.service";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");
    const type: TransactionType | undefined =
      typeParam === "INCOME" || typeParam === "EXPENSE" ? typeParam : undefined;

    const monthParam = searchParams.get("month");
    const yearParam = searchParams.get("year");

    const data = await TransactionService.list(user.id, {
      search: searchParams.get("search") ?? undefined,
      type,
      categoryId: searchParams.get("categoryId") ?? undefined,
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
      month: monthParam ? Number(monthParam) : undefined,
      year: yearParam ? Number(yearParam) : undefined,
      page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
      pageSize: searchParams.get("pageSize")
        ? Number(searchParams.get("pageSize"))
        : 20,
    });

    return NextResponse.json(data);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const body = await request.json();
    const parsed = transactionSchema.parse(body);
    const transaction = await TransactionService.create(user.id, parsed);
    return NextResponse.json({ transaction }, { status: 201 });
  });
}
