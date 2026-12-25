import { AuditAction } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";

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
  SESSION_STATUS_CHANGE: "Session status changed",
  TRIAGE_NOTE_ADD: "Triage note added",
  HOSPITAL_ROUTING_RESPONSE: "Hospital responded",
  UPDATE_PROFILE: "Profile updated",
  TOKEN_REVOKE: "You regenerated your QR",
};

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
    skip: (page - 1) * 20,
    take: 20,
    select: {
      id: true,
      actionType: true,
      actorId: true,
      actorRole: true,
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

  return logs.map((l) => ({
    id: l.id,
    action: l.actionType,
    title: TITLES[l.actionType] ?? l.actionType,
    isMe: l.actorId === userId,
    actorName: l.actor?.fullName ?? "Anonymous",
    actorRole: l.actorRole,
    hospitalName: l.actor?.staffProfile?.hospital.name ?? null,
    sessionMinutes: l.session?.closedAt
      ? Math.round((l.session.closedAt.getTime() - l.session.createdAt.getTime()) / 60_000)
      : null,
    createdAt: l.createdAt,
  }));
}