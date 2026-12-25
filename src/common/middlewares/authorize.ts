import type { Role } from "../../generated/prisma/client.js";
import type { Request , Response , NextFunction } from "express";
import { AppError } from "../errors/AppError.js";

export const authorize =
  (...allowed: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, "Not authenticated"));
    if (!req.user.roles.some((r) => allowed.includes(r))) {
      return next(new AppError(403, "You do not have permission to do this"));
    }
    next();
  };