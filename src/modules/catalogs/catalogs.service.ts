import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/AppError.js";
import type { CatalogQuery } from "./catalogs.schemas.js";

const paging = (q: CatalogQuery) => ({ skip: (q.page - 1) * q.limit, take: q.limit });
const result = <T>(items: T[], total: number, q: CatalogQuery) => ({
  items,
  total,
  page: q.page,
  limit: q.limit,
});

export async function listAllergies(q: CatalogQuery) {
  const where = q.search ? { name: { contains: q.search, mode: "insensitive" as const } } : {};
  const [items, total] = await Promise.all([
    prisma.allergyCatalog.findMany({
      where,
      orderBy: { name: "asc" },
      select: { id: true, name: true, category: true },
      ...paging(q),
    }),
    prisma.allergyCatalog.count({ where }),
  ]);
  return result(items, total, q);
}

export async function listConditions(q: CatalogQuery) {
  const where = q.search
    ? {
        OR: [
          { name: { contains: q.search, mode: "insensitive" as const } },
          { icdCode: { contains: q.search, mode: "insensitive" as const } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    prisma.chronicConditionCatalog.findMany({
      where,
      orderBy: { name: "asc" },
      select: { id: true, icdCode: true, name: true, category: true },
      ...paging(q),
    }),
    prisma.chronicConditionCatalog.count({ where }),
  ]);
  return result(items, total, q);
}

export async function listMedications(q: CatalogQuery) {
  const where = q.search
    ? {
        OR: [
          { genericName: { contains: q.search, mode: "insensitive" as const } },
          { brandName: { contains: q.search, mode: "insensitive" as const } },
          { activeIngredient: { contains: q.search, mode: "insensitive" as const } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    prisma.medicationCatalog.findMany({
      where,
      orderBy: { genericName: "asc" },
      select: { id: true, genericName: true, brandName: true, activeIngredient: true },
      ...paging(q),
    }),
    prisma.medicationCatalog.count({ where }),
  ]);
  return result(items, total, q);
}

type CatalogIds = {
  allergyIds?: string[] | undefined;
  chronicConditionIds?: string[] | undefined;
  medicationIds?: string[] | undefined;
};

export async function assertCatalogIdsExist(ids: CatalogIds) {
  const { allergyIds = [], chronicConditionIds = [], medicationIds = [] } = ids;
  const [allergies, conditions, medications] = await Promise.all([
    prisma.allergyCatalog.count({ where: { id: { in: allergyIds } } }),
    prisma.chronicConditionCatalog.count({ where: { id: { in: chronicConditionIds } } }),
    prisma.medicationCatalog.count({ where: { id: { in: medicationIds } } }),
  ]);
  if (allergies !== allergyIds.length) throw new AppError(400, "Unknown allergyIds");
  if (conditions !== chronicConditionIds.length)
    throw new AppError(400, "Unknown chronicConditionIds");
  if (medications !== medicationIds.length) throw new AppError(400, "Unknown medicationIds");
}