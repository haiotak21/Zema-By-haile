import type { Prisma } from '@prisma/client';
import { prisma } from './db';

/** Record a staff/security action. Never throws — auditing must not break the action itself. */
export async function audit(actorId: string, action: string, targetId?: string | null, metadata?: Record<string, unknown>) {
  try {
    await prisma.auditLog.create({
      data: { actorId, action, targetId: targetId ?? null, metadata: (metadata ?? undefined) as Prisma.InputJsonValue },
    });
  } catch (err) {
    console.error('⚠️ [AUDIT] could not record', action, (err as Error).message);
  }
}
