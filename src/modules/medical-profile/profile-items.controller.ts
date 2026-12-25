import type { Request, Response } from "express";
import * as items from "./profile-items.service.js";

const userId = (req: Request) => req.user!.id;
const id = (req: Request) => req.params.id as string;

export async function addAllergy(req: Request, res: Response) {
  const { allergyId } = req.body as { allergyId: string };
  res.status(201).json(await items.addAllergy(userId(req), allergyId));
}

export async function removeAllergy(req: Request, res: Response) {
  res.json(await items.removeAllergy(userId(req), id(req)));
}

export async function addCondition(req: Request, res: Response) {
  const { conditionId } = req.body as { conditionId: string };
  res.status(201).json(await items.addCondition(userId(req), conditionId));
}

export async function removeCondition(req: Request, res: Response) {
  res.json(await items.removeCondition(userId(req), id(req)));
}

export async function addMedication(req: Request, res: Response) {
  const { medicationId } = req.body as { medicationId: string };
  res.status(201).json(await items.addMedication(userId(req), medicationId));
}

export async function removeMedication(req: Request, res: Response) {
  res.json(await items.removeMedication(userId(req), id(req)));
}