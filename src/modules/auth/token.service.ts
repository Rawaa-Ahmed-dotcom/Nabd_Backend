import jwt, { type SignOptions } from "jsonwebtoken";
import type { Role } from "../../generated/prisma/client.js";
import { env } from "../../config/env.js";

export type AccessTokenPayload = { sub: string; roles: Role[] };

type ExpiresIn = NonNullable<SignOptions["expiresIn"]>;

export function signAccessToken(userId: string, roles: Role[]): string {
  return jwt.sign({ roles }, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as ExpiresIn,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_SECRET);
  if (typeof payload === "string" || !payload.sub) throw new Error("Malformed token");
  return { sub: payload.sub, roles: (payload as jwt.JwtPayload & { roles: Role[] }).roles };
}