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
};

// Field names stored in disclosedAttributes -> label shown to the user.
// Both the PATCH names (allergyIds...) and the single-item names (allergies...) are covered.
const FIELD_LABELS: Record<string, string> = {
  fullName: "Name",
  phoneNumber: "Phone number",
  bloodGroup: "Blood group",
  allergies: "Allergies",
  allergyIds: "Allergies",
  chronicConditions: "Chronic conditions",
  chronicConditionIds: "Chronic conditions",
  medications: "Medications",
  medicationIds: "Medications",
  emergencyContacts: "Emergency contacts",
};

// Which profile sections were touched (unique labels, in order)
function changedLabels(attrs: unknown): string[] {
  if (!Array.isArray(attrs)) return [];
  const labels = attrs
    .map((a) => (typeof a === "string" ? FIELD_LABELS[a] : undefined))
    .filter((l): l is string => l !== undefined);
  return [...new Set(labels)];
}

function titleFor(action: AuditAction, attrs: unknown): string {
  // TOKEN_REVOKE has two meanings, told apart by disclosedAttributes:
  //   ["revoked"]     -> the user revoked the QR manually
  //   ["regenerated"] -> a new QR replaced a still-valid one (also the default for old rows)
  if (action === AuditAction.TOKEN_REVOKE) {
    return Array.isArray(attrs) && attrs.includes("revoked")
      ? "You revoked your QR"
      : "You regenerated your QR";
  }

  if (action === AuditAction.UPDATE_PROFILE) {
    const labels = changedLabels(attrs);
    if (labels.length === 1) return `${labels[0]} updated`;
    if (labels.length === 2) return `${labels[0]} and ${labels[1]!.toLowerCase()} updated`;
    return "Profile updated"; // 3+ sections, or old rows without details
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
    // Sections changed, for UI chips/details. Empty for non-profile events.
    fields: l.actionType === AuditAction.UPDATE_PROFILE ? changedLabels(l.disclosedAttributes) : [],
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