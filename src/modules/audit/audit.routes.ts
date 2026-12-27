import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { AppError } from "../../common/errors/AppError.js";
import { authenticate } from "../../common/middlewares/authenticate.js";
import {  authorize } from "../../common/middlewares/authorize.js";
import { listAuditQuerySchema } from "./audit.schemas.js";
import { listAuditLogs, listMyLogs } from "./audit.service.js";

export const auditRoutes = Router();

// Any logged-in user: my own activity
auditRoutes.get("/me", authenticate, async (req, res, next) => {
  try {
    const filter = String(req.query.filter ?? "all");
    const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
    res.json(await listMyLogs(req.user!.id, filter, page));
  } catch (err) {
    next(err);
  }
});

// System operator: full log with filters
auditRoutes.get("/", authenticate, authorize(Role.SYSTEM_OPERATOR), async (req, res, next) => {
  try {
    const parsed = listAuditQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(
        400,
        "Validation failed",
        parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
      );
    }
    res.json(await listAuditLogs(parsed.data));
  } catch (err) {
    next(err);
  }
});