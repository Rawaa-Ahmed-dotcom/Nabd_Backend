import type { Request, Response } from "express";
import * as service from "./emergency-sessions.service.js";
import type { ScanInput } from "./emergency-sessions.schemas.js";
import type { SosInput } from "./emergency-sessions.schemas.js";

export async function scan(req: Request, res: Response) {
  const result = await service.scan(req.body as ScanInput, req.user, req.ip);
  res.status(201).json(result);
}


export async function sos(req: Request, res: Response) {
  const result = await service.triggerSos(req.body as SosInput, req.user!.id, req.ip);
  res.status(result.alreadyActive ? 200 : 201).json(result);
}