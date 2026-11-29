import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { requireUser } from "@/lib/auth";
import { changePasswordSchema, profileUpdateSchema } from "@/lib/validation";
import { AuthService } from "@/services/auth.service";

export async function GET() {
  return withApiHandler(async () => {
    const user = await requireUser();
    return NextResponse.json({ user });
  });
}

export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const body = await request.json();
    const parsed = profileUpdateSchema.parse(body);
    const updated = await AuthService.updateProfile(user.id, parsed);
    return NextResponse.json({ user: updated });
  });
}

export async function PUT(request: Request) {
  return withApiHandler(async () => {
    const user = await requireUser();
    const body = await request.json();
    const parsed = changePasswordSchema.parse(body);
    await AuthService.changePassword(user.id, parsed);
    return NextResponse.json({ ok: true });
  });
}
