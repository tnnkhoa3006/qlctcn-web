import { NextResponse } from "next/server";
import type { TransactionType } from "@prisma/client";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import { CategoryService } from "@/services/category.service";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");
    const type: TransactionType | undefined =
      typeParam === "INCOME" || typeParam === "EXPENSE" ? typeParam : undefined;

    const categories = await CategoryService.listAccessible(user.id, type);
    return NextResponse.json({ categories });
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const body = await request.json();
    const parsed = categorySchema.parse(body);
    const category = await CategoryService.createForUser(user.id, parsed);
    return NextResponse.json({ category }, { status: 201 });
  });
}
