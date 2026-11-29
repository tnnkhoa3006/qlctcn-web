import { prisma } from "@/lib/prisma";

export class AuditService {
  static async log(params: {
    actorId?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    detail?: string | null;
  }) {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        detail: params.detail ?? null,
      },
    });
  }
}
