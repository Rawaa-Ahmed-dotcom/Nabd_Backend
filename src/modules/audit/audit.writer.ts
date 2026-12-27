import {
  AuditAction,
  Role,
  type Prisma,
  type PrismaClient,
} from "../../generated/prisma/client.js";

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

// Shortcut: the patient changed part of their own medical profile.
// Only the FIELD NAME is stored, never the values.
export function logProfileChange(db: Db, userId: string, profileId: string, field: string) {
  return writeAudit(db, {
    actorId: userId,
    actorRole: Role.GENERAL_USER,
    actionType: AuditAction.UPDATE_PROFILE,
    targetEntity: "medical_profile",
    targetRecordId: profileId,
    disclosedAttributes: [field],
  });
}