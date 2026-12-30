import {
  AuditAction,
  DisclosureField,
  HospitalRequestStatus,
  Role,
  SessionStatus,
  TriggerSource,
  type Prisma,
} from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/AppError.js";
import { sha256 } from "../../common/utils/crypto.js";
import { getAllowedFields } from "./disclosure.service.js";
import type { ScanInput, SosInput } from "./emergency-sessions.schemas.js";
import { sendToNextHospital } from "../hospital-routing/hospital-routing.service.js";

type Viewer = { id: string; roles: Role[] };
type AuditDb = Pick<Prisma.TransactionClient, "auditLog">;

const OPEN_STATUSES: SessionStatus[] = [SessionStatus.ACTIVE, SessionStatus.IN_TRANSIT];

const ROLE_PRIORITY: Role[] = [
  Role.SYSTEM_OPERATOR,
  Role.HOSPITAL_STAFF,
  Role.VOLUNTEER_DONOR,
  Role.GENERAL_USER,
];

const pickActorRole = (roles: Role[]): Role | null =>
  ROLE_PRIORITY.find((r) => roles.includes(r)) ?? null;

// True if a hospital has already been asked (pending or accepted). Does NOT send anything.
async function hospitalAlreadyAsked(sessionId: string): Promise<boolean> {
  try {
    const count = await prisma.sessionHospitalRequest.count({
      where: {
        sessionId,
        status: { in: [HospitalRequestStatus.PENDING, HospitalRequestStatus.ACCEPTED] },
      },
    });
    return count > 0;
  } catch (err) {
    console.error("Hospital request check failed", err);
    return false;
  }
}

// Sends the session to the next hospital if needed.
// Returns true if a hospital has been asked (now or before).
async function routeSafely(sessionId: string): Promise<boolean> {
  try {
    if (await sendToNextHospital(sessionId)) return true;
    return await hospitalAlreadyAsked(sessionId);
  } catch (err) {
    // routing failure must never block the emergency itself
    console.error("Hospital routing failed", err);
    return false;
  }
}

// ---------------------------------------------------------------------------
// QR scan
// ---------------------------------------------------------------------------

export async function scan(input: ScanInput, viewer: Viewer | undefined, ip: string | undefined) {
  if (!viewer && !input.deviceId) {
    throw new AppError(400, "deviceId is required for anonymous scans");
  }

  // 1) Validate the QR token (same generic error for every failure: no info leak)
  const token = await prisma.emergencyToken.findUnique({
    where: { tokenHash: sha256(input.token) },
    select: { id: true, userId: true, isRevoked: true, expiresAt: true },
  });
  if (!token || token.isRevoked || (token.expiresAt && token.expiresAt <= new Date())) {
    throw new AppError(401, "Invalid or expired QR code");
  }

  // 2) What is this scanner allowed to see?
  const allowed = await getAllowedFields(viewer ? viewer.roles : null);
  if (allowed.size === 0) {
    throw new AppError(403, "Your role is not allowed to view patient data");
  }
  const has = (f: DisclosureField) => allowed.has(f);

  // 3) Load the patient's profile
  const profile = await prisma.medicalProfile.findUnique({
    where: { userId: token.userId },
    select: {
      id: true,
      bloodGroup: true,
      user: { select: { fullName: true } },
      allergies: { select: { allergy: { select: { id: true, name: true, category: true } } } },
      chronicConditions: {
        select: { condition: { select: { id: true, name: true, icdCode: true, category: true } } },
      },
      medications: {
        select: {
          medication: { select: { id: true, genericName: true, brandName: true } },
        },
      },
      emergencyContacts: {
        select: { id: true, contactName: true, relationship: true, phoneNumber: true },
      },
    },
  });
  if (!profile) throw new AppError(404, "Patient profile not found");

  // 4) Build the response from allowed categories only
  const patient: Record<string, unknown> = {};
  if (has(DisclosureField.BASIC_INFO)) patient.fullName = profile.user.fullName;
  if (has(DisclosureField.BLOOD_TYPE)) patient.bloodGroup = profile.bloodGroup;
  if (has(DisclosureField.ALLERGIES)) patient.allergies = profile.allergies.map((a) => a.allergy);
  if (has(DisclosureField.CHRONIC_CONDITIONS)) {
    patient.chronicConditions = profile.chronicConditions.map((c) => c.condition);
  }
  if (has(DisclosureField.MEDICATIONS)) {
    patient.medications = profile.medications.map((m) => m.medication);
  }
  if (has(DisclosureField.EMERGENCY_CONTACTS)) {
    patient.emergencyContacts = profile.emergencyContacts;
  }

  // 5) Reuse the open session or create one, and audit the scan atomically
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_MINUTES * 60_000);
  const disclosedFields = [...allowed];

  const session = await prisma.$transaction(async (tx) => {
    const existing = await tx.emergencySession.findFirst({
      where: {
        patientId: token.userId,
        status: { in: OPEN_STATUSES },
        expiresAt: { gt: new Date() },
      },
      select: { id: true, expiresAt: true },
    });

    const current =
      existing ??
      (await tx.emergencySession.create({
        data: {
          patientId: token.userId,
          tokenId: token.id,
          triggerSource: TriggerSource.QR_SCAN,
          latitude: input.latitude,
          longitude: input.longitude,
          expiresAt,
          ...(viewer
            ? { initiatedById: viewer.id }
            : {
                anonymousDeviceId: input.deviceId as string,
                ...(input.scannerPhone ? { anonymousScannerPhone: input.scannerPhone } : {}),
              }),
        },
        select: { id: true, expiresAt: true },
      }));

    // Audit stores field NAMES only, never the medical data itself
    await tx.auditLog.create({
      data: {
        actorId: viewer?.id ?? null,
        actorRole: viewer ? pickActorRole(viewer.roles) : null,
        actionType: AuditAction.QR_SCAN,
        targetEntity: "medical_profile",
        targetRecordId: profile.id,
        sessionId: current.id,
        disclosedAttributes: disclosedFields,
        ipAddress: ip ?? null,
        deviceId: input.deviceId ?? null,
      },
    });

    return current;
  });

  // Security review H2: the location of an ANONYMOUS scan is untrusted (it can be forged),
  // so an anonymous scan never contacts a hospital by itself. It only reports whether a
  // hospital was already asked (e.g. by the patient's own SOS). Logged-in scanners are
  // accountable, so they can still trigger routing.
  const hospitalRequested = viewer
    ? await routeSafely(session.id)
    : await hospitalAlreadyAsked(session.id);

  return { session, disclosedFields, patient, hospitalRequested };
}

// ---------------------------------------------------------------------------
// SOS Button
// ---------------------------------------------------------------------------

// The SOS press is ALWAYS recorded, even if it reuses an existing session
const logSos = (db: AuditDb, userId: string, sessionId: string, ip: string | undefined) =>
  db.auditLog.create({
    data: {
      actorId: userId,
      actorRole: Role.GENERAL_USER,
      actionType: AuditAction.SOS_TRIGGER,
      targetEntity: "user",
      targetRecordId: userId,
      sessionId,
      ipAddress: ip ?? null,
    },
  });

export async function triggerSos(input: SosInput, userId: string, ip: string | undefined) {
  const existing = await prisma.emergencySession.findFirst({
    where: {
      patientId: userId,
      status: { in: OPEN_STATUSES },
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, triggerSource: true, expiresAt: true },
  });

  if (existing) {
    // A hospital already accepted: do not move the session, only record the press
    if (existing.status !== SessionStatus.ACTIVE) {
      await logSos(prisma, userId, existing.id, ip);
      return {
        session: { id: existing.id, expiresAt: existing.expiresAt },
        alreadyActive: true,
        hospitalRequested: true,
      };
    }

    // ACTIVE session: the patient's own SOS takes priority. Use the patient's location.
    // If an anonymous scan opened it, its location was untrusted: take the session over
    // and discard hospital requests that were computed from that location.
    const fromScan = existing.triggerSource === TriggerSource.QR_SCAN;

    await prisma.$transaction(async (tx) => {
      await tx.emergencySession.update({
        where: { id: existing.id },
        data: {
          latitude: input.latitude,
          longitude: input.longitude,
          ...(fromScan ? { triggerSource: TriggerSource.SOS_BUTTON } : {}),
        },
      });
      if (fromScan) {
        await tx.sessionHospitalRequest.deleteMany({ where: { sessionId: existing.id } });
      }
      await logSos(tx, userId, existing.id, ip);
    });

    const hospitalRequested = await routeSafely(existing.id);
    return {
      session: { id: existing.id, expiresAt: existing.expiresAt },
      alreadyActive: true,
      hospitalRequested,
    };
  }

  // No open session: create one
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_MINUTES * 60_000);

  const session = await prisma.$transaction(async (tx) => {
    const created = await tx.emergencySession.create({
      data: {
        patientId: userId,
        initiatedById: userId,
        triggerSource: TriggerSource.SOS_BUTTON,
        latitude: input.latitude,
        longitude: input.longitude,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
    await logSos(tx, userId, created.id, ip);
    return created;
  });

  const hospitalRequested = await routeSafely(session.id);
  return { session, alreadyActive: false, hospitalRequested };
}