import type { NextFunction, Request, Response } from "express";

import { AppError } from "../errors/AppError.js";
import { verifyAccessToken } from "../../modules/auth/token.service.js";

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new AppError(401, "Missing access token"));
  }
  try {
    const payload = verifyAccessToken(header.slice(7));
    req.user = { id: payload.sub, roles: payload.roles };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired access token"));
  }
}



// Scan is public: if a valid token is sent we know who scanned, otherwise anonymous.
// An invalid token is rejected instead of silently treated as anonymous.
export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();
  try {
    const payload = verifyAccessToken(header.slice(7));
    req.user = { id: payload.sub, roles: payload.roles };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired access token"));
  }
}