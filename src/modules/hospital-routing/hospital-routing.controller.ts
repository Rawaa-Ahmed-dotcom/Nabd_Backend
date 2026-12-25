import type { Request, Response } from "express";
import * as service from "./hospital-routing.service.js";

export async function listPending(req: Request, res: Response) {
  res.json(await service.listPending(req.user!.id));
}

export async function respond(req: Request, res: Response) {
  const { accept, reason } = req.body as { accept: boolean; reason?: string };
  await service.respond(req.user!.id, req.params.id as string, { accept, reason });
  res.json({ message: accept ? "Accepted" : "Rejected" });
}