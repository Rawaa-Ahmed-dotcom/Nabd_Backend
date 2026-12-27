import QRCode from "qrcode";
import { AuditAction, Role } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/AppError.js";
import { generateOpaqueToken, sha256 } from "../../common/utils/crypto.js";
import { writeAudit } from "../audit/audit.writer.js";

export async function createToken(userId: string, isStatic: boolean) {
  // The QR contains ONLY this random opaque value, never medical data (NFR-03).
  // The database keeps just its SHA-256 hash, so the raw token cannot be
  // recovered later: it is returned once, here.
  const token = generateOpaqueToken();
  const expiresAt = isStatic
    ? null
    : new Date(Date.now() + env.QR_TTL_MINUTES * 60_000);

  const record = await prisma.$transaction(async (tx) => {
    // Count only tokens that are still usable (not revoked AND not expired)
    const stillValid = await tx.emergencyToken.count({
      where: {
        userId,
        isStatic,
        isRevoked: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });

    // Only one active token of each kind per user
    await tx.emergencyToken.updateMany({
      where: { userId, isStatic, isRevoked: false },
      data: { isRevoked: true },
    });

    const created = await tx.emergencyToken.create({
      data: { userId, tokenHash: sha256(token), isStatic, expiresAt },
      select: { id: true, isStatic: true, expiresAt: true, createdAt: true },
    });

    // A still-valid token was replaced: that is a "QR regenerated" event
    if (stillValid > 0) {
      await writeAudit(tx, {
        actorId: userId,
        actorRole: Role.GENERAL_USER,
        actionType: AuditAction.TOKEN_REVOKE,
        targetEntity: "emergency_token",
        targetRecordId: created.id,
        disclosedAttributes: ["regenerated"],
      });
    }

    return created;
  });

  const qrCode = await QRCode.toDataURL(token, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 512,
  });

  return { ...record, token, qrCode };
}

export function listTokens(userId: string) {
  return prisma.emergencyToken.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      isStatic: true,
      isRevoked: true,
      expiresAt: true,
      createdAt: true,
    },
  });
}

// NFR-05: revocation takes effect immediately
export async function revokeToken(userId: string, tokenId: string) {
  const { count } = await prisma.emergencyToken.updateMany({
    where: { id: tokenId, userId, isRevoked: false },
    data: { isRevoked: true },
  });
  if (count === 0) throw new AppError(404, "Active token not found");

  await writeAudit(prisma, {
    actorId: userId,
    actorRole: Role.GENERAL_USER,
    actionType: AuditAction.TOKEN_REVOKE,
    targetEntity: "emergency_token",
    targetRecordId: tokenId,
    disclosedAttributes: ["revoked"],
  });
}