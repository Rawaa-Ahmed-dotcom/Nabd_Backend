import { AuditAction, type Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import type { ListAuditQuery } from "./audit.schemas.js";

const PAGE_SIZE = 20;

const FILTERS = {
  emergency: [
    AuditAction.QR_SCAN,
    AuditAction.VIEW_PROFILE,
    AuditAction.SOS_TRIGGER,
    AuditAction.SESSION_CREATE,
    AuditAction.SESSION_STATUS_CHANGE,
    AuditAction.TRIAGE_NOTE_ADD,
    AuditAction.HOSPITAL_ROUTING_RESPONSE,
  ],
  changes: [AuditAction.UPDATE_PROFILE, AuditAction.TOKEN_REVOKE],
};

const TITLES: Partial<Record<AuditAction, string>> = {
  QR_SCAN: "Emergency card opened",
  VIEW_PROFILE: "Profile viewed",
  SOS_TRIGGER: "SOS triggered",
  SESSION_CREATE: "Emergency session started",
  SESSION_STATUS_CHANGE: "Session status changed",
  TRIAGE_NOTE_ADD: "Triage note added",
  HOSPITAL_ROUTING_RESPONSE: "Hospital responded",
  UPDATE_PROFILE: "Profile updated",
};

// TOKEN_REVOKE has two meanings, told apart by disclosedAttributes:
//   ["revoked"]     -> the user revoked the QR manually
//   ["regenerated"] -> a new QR replaced a still-valid one (also the default for old rows)
function titleFor(action: AuditAction, attrs: unknown): string {
  if (action === AuditAction.TOKEN_REVOKE) {
    return Array.isArray(attrs) && attrs.includes("revoked")
      ? "You revoked your QR"
      : "You regenerated your QR";
  }
  return TITLES[action] ?? action;
}

// The logged-in user's own activity timeline
export async function listMyLogs(userId: string, filter: string, page: number) {
  const profile = await prisma.medicalProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  const actions =
    filter === "emergency" || filter === "changes" ? FILTERS[filter] : undefined;

  const logs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { actorId: userId },
        { session: { is: { patientId: userId } } },
        { targetRecordId: { in: profile ? [userId, profile.id] : [userId] } },
      ],
      ...(actions ? { actionType: { in: actions } } : {}),
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE + 1, // one extra row tells us if there is a next page
    select: {
      id: true,
      actionType: true,
      actorId: true,
      actorRole: true,
      disclosedAttributes: true,
      createdAt: true,
      actor: {
        select: {
          fullName: true,
          staffProfile: { select: { hospital: { select: { name: true } } } },
        },
      },
      session: { select: { createdAt: true, closedAt: true } },
    },
  });

  const hasMore = logs.length > PAGE_SIZE;

  const items = logs.slice(0, PAGE_SIZE).map((l) => ({
    id: l.id,
    action: l.actionType,
    title: titleFor(l.actionType, l.disclosedAttributes),
    isMe: l.actorId === userId,
    actorName: l.actor?.fullName ?? "Anonymous",
    actorRole: l.actorRole,
    hospitalName: l.actor?.staffProfile?.hospital.name ?? null,
    sessionMinutes: l.session?.closedAt
      ? Math.round((l.session.closedAt.getTime() - l.session.createdAt.getTime()) / 60_000)
      : null,
    createdAt: l.createdAt,
  }));

  return { items, page, hasMore };
}

// SYSTEM_OPERATOR: full log with filters
export async function listAuditLogs(q: ListAuditQuery) {
  const where: Prisma.AuditLogWhereInput = {
    ...(q.actorId ? { actorId: q.actorId } : {}),
    ...(q.sessionId ? { sessionId: q.sessionId } : {}),
    ...(q.actionType ? { actionType: q.actionType } : {}),
    ...(q.from || q.to
      ? {
          createdAt: {
            ...(q.from ? { gte: q.from } : {}),
            ...(q.to ? { lte: q.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: {
        id: true,
        actorId: true,
        actorRole: true,
        actionType: true,
        targetEntity: true,
        targetRecordId: true,
        sessionId: true,
        disclosedAttributes: true,
        ipAddress: true,
        deviceId: true,
        createdAt: true,
        actor: { select: { fullName: true, email: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, total, page: q.page, limit: q.limit };
}