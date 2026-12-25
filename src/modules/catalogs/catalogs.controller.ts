import type { Request, Response } from "express";
import * as service from "./catalogs.service.js";
import type { CatalogQuery } from "./catalogs.schemas.js";

const query = (res: Response) => res.locals.query as CatalogQuery;
const cache = (res: Response) => res.set("Cache-Control", "public, max-age=3600");

export async function listAllergies(_req: Request, res: Response) {
  cache(res);
  res.json(await service.listAllergies(query(res)));
}

export async function listConditions(_req: Request, res: Response) {
  cache(res);
  res.json(await service.listConditions(query(res)));
}

export async function listMedications(_req: Request, res: Response) {
  cache(res);
  res.json(await service.listMedications(query(res)));
}