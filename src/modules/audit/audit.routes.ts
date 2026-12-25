import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { listMyLogs } from "./audit.service.js";

export const auditRoutes = Router();

auditRoutes.get("/me", authenticate, async (req, res, next) => {
  try {
    const filter = String(req.query.filter ?? "all");
    const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
    res.json(await listMyLogs(req.user!.id, filter, page));
  } catch (err) {
    next(err);
  }
});