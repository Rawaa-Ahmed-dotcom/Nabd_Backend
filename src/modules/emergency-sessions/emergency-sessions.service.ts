import {
  AuditAction,
  DisclosureField,
  Role,
  TriggerSource,
} from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/AppError.js";
import { sha256 } from "../../common/utils/crypto.js";
import { getAllowedFields } from "./disclosure.service.js";
import type { ScanInput } from "./emergency-sessions.schemas.js";
import { SessionStatus } from "../../generated/prisma/client.js";
import type { SosInput } from "./emergency-sessions.schemas.js";
import { sendToNextHospital } from "../hospital-routing/hospital-routing.service.js"; 


type Viewer = { id: string; roles: Role[] };

const ROLE_PRIORITY: Role[] = [
  Role.SYSTEM_OPERATOR,
  Role.HOSPITAL_STAFF,
  Role.VOLUNTEER_DONOR,
  Role.GENERAL_USER,
];

const pickActorRole = (roles: Role[]): Role | null =>
  ROLE_PRIORITY.find((r) => roles.includes(r)) ?? null;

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

  // 5) Create the session + audit log atomically
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_MINUTES * 60_000);
  const disclosedFields = [...allowed];

  const session = await prisma.$transaction(async (tx) => {
    const created = await tx.emergencySession.create({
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
    });

    // Audit stores field NAMES only, never the medical data itself
    await tx.auditLog.create({
      data: {
        actorId: viewer?.id ?? null,
        actorRole: viewer ? pickActorRole(viewer.roles) : null,
        actionType: AuditAction.QR_SCAN,
        targetEntity: "medical_profile",
        targetRecordId: profile.id,
        sessionId: created.id,
        disclosedAttributes: disclosedFields,
        ipAddress: ip ?? null,
        deviceId: input.deviceId ?? null,
      },
    });

    return created;
  });

  return { session, disclosedFields, patient };
}

//////////////////////////////////////
// SOS Button
/////////////////////////////////////

export async function triggerSos(input: SosInput, userId: string, ip: string | undefined) {
  const existing = await prisma.emergencySession.findFirst({
    where: {
      patientId: userId,
      triggerSource: TriggerSource.SOS_BUTTON,
      status: SessionStatus.ACTIVE,
      expiresAt: { gt: new Date() },
    },
    select: { id: true, expiresAt: true },
  });
  if (existing) return { session: existing, alreadyActive: true, hospitalRequested: false };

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

    await tx.auditLog.create({
      data: {
        actorId: userId,
        actorRole: Role.GENERAL_USER,
        actionType: AuditAction.SOS_TRIGGER,
        targetEntity: "user",
        targetRecordId: userId,
        sessionId: created.id,
        ipAddress: ip ?? null,
      },
    });

    return created;
  });

  let hospitalRequested = false;
  try {
    hospitalRequested = (await sendToNextHospital(session.id)) !== null;
  } catch (err) {
    // routing failure must never block the SOS itself
    console.error("Hospital routing failed", err);
  }
  return { session, alreadyActive: false, hospitalRequested };
}