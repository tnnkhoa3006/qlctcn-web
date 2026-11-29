import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Dữ liệu đầu vào không hợp lệ.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}

export async function withApiHandler<T>(
  fn: () => Promise<NextResponse<T>>
): Promise<NextResponse<T | { error: string; code: string }>> {
  try {
    return await fn();
  } catch (error) {
    return handleApiError(error);
  }
}
