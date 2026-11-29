import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-handler";
import { registerSchema } from "@/lib/validation";
import { AuthService } from "@/services/auth.service";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const user = await AuthService.register(parsed);

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({ user }, { status: 201 });
  });
}
