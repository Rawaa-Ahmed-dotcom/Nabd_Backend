import type { Request, Response } from "express";
import * as tokenService from "./emergency-tokens.service.js";
import type { CreateTokenInput } from "./emergency-tokens.schemas.js";

export async function createToken(req: Request, res: Response) {
  const { isStatic } = req.body as CreateTokenInput;
  res.status(201).json(await tokenService.createToken(req.user!.id, isStatic));
}

export async function listTokens(req: Request, res: Response) {
  res.json(await tokenService.listTokens(req.user!.id));
}

export async function revokeToken(req: Request, res: Response) {
  await tokenService.revokeToken(req.user!.id, req.params.id as string);
  res.status(204).send();
}