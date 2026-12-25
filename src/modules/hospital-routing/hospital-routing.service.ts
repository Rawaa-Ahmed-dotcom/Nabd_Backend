import {
  AuditAction,
  CredentialStatus,
  ErCapacity,
  HospitalRequestStatus,
  Role,
  SessionStatus,
} from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/AppError.js";

function distanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Sends the session to the nearest hospital that has not been asked yet.
// Returns null if nothing was sent (already accepted / request pending / no hospital left).
export async function sendToNextHospital(sessionId: string) {
  const session = await prisma.emergencySession.findUnique({
    where: { id: sessionId },
    select: {
      latitude: true,
      longitude: true,
      status: true,
      receivingHospitalId: true,
      hospitalRequests: { select: { hospitalId: true, status: true } },
    },
  });
  if (
    !session ||
    session.receivingHospitalId ||
    session.status !== SessionStatus.ACTIVE
  ) {
    return null;
  }
  // one hospital at a time
  if (
    session.hospitalRequests.some(
      (r) => r.status === HospitalRequestStatus.PENDING,
    )
  ) {
    return null;
  }

  const tried = session.hospitalRequests.map((r) => r.hospitalId);
  const hospitals = await prisma.hospital.findMany({
    where: {
      credentialStatus: CredentialStatus.VERIFIED,
      erBedCapacityStatus: { not: ErCapacity.FULL },
      id: { notIn: tried },
    },
    select: { id: true, latitude: true, longitude: true },
  });
  if (hospitals.length === 0) return null;

  const nearest = hospitals
    .map((h) => ({
      id: h.id,
      km: distanceKm(
        session.latitude,
        session.longitude,
        h.latitude,
        h.longitude,
      ),
    }))
    .sort((a, b) => a.km - b.km)[0]!;

  return prisma.sessionHospitalRequest.create({
    data: {
      sessionId,
      hospitalId: nearest.id,
      attemptOrder: tried.length + 1,
      distanceKm: Math.round(nearest.km * 10) / 10,
    },
    select: { id: true, hospitalId: true, distanceKm: true },
  });
}

async function staffHospitalId(userId: string): Promise<string> {
  const staff = await prisma.hospitalStaffProfile.findUnique({
    where: { userId },
    select: { hospitalId: true },
  });
  if (!staff) throw new AppError(403, "You are not linked to a hospital");
  return staff.hospitalId;
}

export async function listPending(userId: string) {
  await expireStaleRequests();
  const hospitalId = await staffHospitalId(userId);
  return prisma.sessionHospitalRequest.findMany({
    where: { hospitalId, status: HospitalRequestStatus.PENDING },
    orderBy: { sentAt: "asc" },
    select: {
      id: true,
      distanceKm: true,
      sentAt: true,
      session: {
        select: {
          id: true,
          latitude: true,
          longitude: true,
          triggerSource: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function respond(
  userId: string,
  requestId: string,
  input: { accept: boolean; reason?: string | undefined },
) {
  const hospitalId = await staffHospitalId(userId);

  const request = await prisma.sessionHospitalRequest.findUnique({
    where: { id: requestId },
    select: { id: true, sessionId: true, hospitalId: true, status: true },
  });
  if (!request || request.hospitalId !== hospitalId)
    throw new AppError(404, "Request not found");
  if (request.status !== HospitalRequestStatus.PENDING) {
    throw new AppError(409, "Request already answered");
  }

  await prisma.$transaction(async (tx) => {
    // guard against double answer / race with the timeout job
    const { count } = await tx.sessionHospitalRequest.updateMany({
      where: { id: requestId, status: HospitalRequestStatus.PENDING },
      data: {
        status: input.accept
          ? HospitalRequestStatus.ACCEPTED
          : HospitalRequestStatus.REJECTED,
        respondedByStaffId: userId,
        respondedAt: new Date(),
        rejectionReason: input.accept ? null : (input.reason ?? null),
      },
    });
    if (count === 0) throw new AppError(409, "Request already answered");

    if (input.accept) {
      const updated = await tx.emergencySession.updateMany({
        where: {
          id: request.sessionId,
          status: SessionStatus.ACTIVE,
          receivingHospitalId: null,
        },
        data: {
          receivingHospitalId: hospitalId,
          status: SessionStatus.IN_TRANSIT,
        },
      });
      if (updated.count === 0)
        throw new AppError(409, "Session is no longer active");
    }

    await tx.auditLog.create({
      data: {
        actorId: userId,
        actorRole: Role.HOSPITAL_STAFF,
        actionType: AuditAction.HOSPITAL_ROUTING_RESPONSE,
        targetEntity: "session_hospital_request",
        targetRecordId: requestId,
        sessionId: request.sessionId,
      },
    });
  });

  // rejected -> try the next nearest hospital
  if (!input.accept) {
    try {
      await sendToNextHospital(request.sessionId);
    } catch (err) {
      console.error("Hospital routing failed", err);
    }
  }
}

// Run every ~15s: pending requests nobody answered move to the next hospital
export async function expireStaleRequests(timeoutSeconds = 60) {
  const cutoff = new Date(Date.now() - timeoutSeconds * 1000);
  const stale = await prisma.sessionHospitalRequest.findMany({
    where: { status: HospitalRequestStatus.PENDING, sentAt: { lt: cutoff } },
    select: { id: true, sessionId: true },
  });
  for (const r of stale) {
    const { count } = await prisma.sessionHospitalRequest.updateMany({
      where: { id: r.id, status: HospitalRequestStatus.PENDING },
      data: {
        status: HospitalRequestStatus.TIMED_OUT,
        respondedAt: new Date(),
      },
    });
    if (count > 0) await sendToNextHospital(r.sessionId);
  }
}
