import type { AuditAction, Prisma, PrismaClient, Role } from "../../generated/prisma/client.js";

type Db = PrismaClient | Prisma.TransactionClient;

export function writeAudit(
  db: Db,
  e: {
    actorId: string;
    actorRole: Role | null;
    actionType: AuditAction;
    targetEntity: string;
    targetRecordId: string;
    disclosedAttributes?: string[] | undefined;
    ipAddress?: string | undefined;
  },
) {
  return db.auditLog.create({
    data: {
      actorId: e.actorId,
      actorRole: e.actorRole,
      actionType: e.actionType,
      targetEntity: e.targetEntity,
      targetRecordId: e.targetRecordId,
      ...(e.disclosedAttributes ? { disclosedAttributes: e.disclosedAttributes } : {}),
      ipAddress: e.ipAddress ?? null,
    },
  });
}