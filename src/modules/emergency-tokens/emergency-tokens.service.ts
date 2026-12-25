import QRCode from "qrcode";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/AppError.js";
import { generateOpaqueToken, sha256 } from "../../common/utils/crypto.js";

export async function createToken(userId: string, isStatic: boolean) {
  // The QR holds only this random value (NFR-03); the DB keeps just its hash
  const token = generateOpaqueToken();
  const expiresAt = isStatic ? null : new Date(Date.now() + env.QR_TTL_MINUTES * 60_000);

  const record = await prisma.$transaction(async (tx) => {
    // Only one active token of each kind per user
    await tx.emergencyToken.updateMany({
      where: { userId, isStatic, isRevoked: false },
      data: { isRevoked: true },
    });
    return tx.emergencyToken.create({
      data: { userId, tokenHash: sha256(token), isStatic, expiresAt },
      select: { id: true, isStatic: true, expiresAt: true, createdAt: true },
    });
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
    select: { id: true, isStatic: true, isRevoked: true, expiresAt: true, createdAt: true },
  });
}

// NFR-05: revocation takes effect immediately
export async function revokeToken(userId: string, tokenId: string) {
  const { count } = await prisma.emergencyToken.updateMany({
    where: { id: tokenId, userId, isRevoked: false },
    data: { isRevoked: true },
  });
  if (count === 0) throw new AppError(404, "Active token not found");
}