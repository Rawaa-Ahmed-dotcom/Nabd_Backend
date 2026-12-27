import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/AppError.js";
import { logProfileChange } from "../audit/audit.writer.js";

async function getProfileId(userId: string): Promise<string> {
  const profile = await prisma.medicalProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!profile) throw new AppError(404, "Medical profile not found");
  return profile.id;
}

// ---------------- Allergies ----------------
async function listAllergies(profileId: string) {
  const rows = await prisma.profileAllergy.findMany({
    where: { profileId },
    select: { allergy: { select: { id: true, name: true, category: true } } },
  });
  return rows.map((r) => r.allergy);
}

export async function addAllergy(userId: string, allergyId: string) {
  const profileId = await getProfileId(userId);
  const exists = await prisma.allergyCatalog.count({ where: { id: allergyId } });
  if (!exists) throw new AppError(404, "Allergy not found in catalog");

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.profileAllergy.createMany({
      data: [{ profileId, allergyCatalogId: allergyId }],
      skipDuplicates: true,
    });
    // log only if something really changed (not a duplicate add)
    if (count > 0) await logProfileChange(tx, userId, profileId, "allergies");
  });
  return listAllergies(profileId);
}

export async function removeAllergy(userId: string, allergyId: string) {
  const profileId = await getProfileId(userId);

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.profileAllergy.deleteMany({
      where: { profileId, allergyCatalogId: allergyId },
    });
    if (count === 0) throw new AppError(404, "Allergy is not in your profile");
    await logProfileChange(tx, userId, profileId, "allergies");
  });
  return listAllergies(profileId);
}

// ---------------- Chronic conditions ----------------
async function listConditions(profileId: string) {
  const rows = await prisma.profileChronicCondition.findMany({
    where: { profileId },
    select: {
      condition: { select: { id: true, icdCode: true, name: true, category: true } },
    },
  });
  return rows.map((r) => r.condition);
}

export async function addCondition(userId: string, conditionId: string) {
  const profileId = await getProfileId(userId);
  const exists = await prisma.chronicConditionCatalog.count({ where: { id: conditionId } });
  if (!exists) throw new AppError(404, "Condition not found in catalog");

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.profileChronicCondition.createMany({
      data: [{ profileId, conditionCatalogId: conditionId }],
      skipDuplicates: true,
    });
    if (count > 0) await logProfileChange(tx, userId, profileId, "chronicConditions");
  });
  return listConditions(profileId);
}

export async function removeCondition(userId: string, conditionId: string) {
  const profileId = await getProfileId(userId);

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.profileChronicCondition.deleteMany({
      where: { profileId, conditionCatalogId: conditionId },
    });
    if (count === 0) throw new AppError(404, "Condition is not in your profile");
    await logProfileChange(tx, userId, profileId, "chronicConditions");
  });
  return listConditions(profileId);
}

// ---------------- Medications ----------------
async function listMedications(profileId: string) {
  const rows = await prisma.profileMedication.findMany({
    where: { profileId },
    select: {
      medication: {
        select: { id: true, genericName: true, brandName: true, activeIngredient: true },
      },
    },
  });
  return rows.map((r) => r.medication);
}

export async function addMedication(userId: string, medicationId: string) {
  const profileId = await getProfileId(userId);
  const exists = await prisma.medicationCatalog.count({ where: { id: medicationId } });
  if (!exists) throw new AppError(404, "Medication not found in catalog");

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.profileMedication.createMany({
      data: [{ profileId, medicationCatalogId: medicationId }],
      skipDuplicates: true,
    });
    if (count > 0) await logProfileChange(tx, userId, profileId, "medications");
  });
  return listMedications(profileId);
}

export async function removeMedication(userId: string, medicationId: string) {
  const profileId = await getProfileId(userId);

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.profileMedication.deleteMany({
      where: { profileId, medicationCatalogId: medicationId },
    });
    if (count === 0) throw new AppError(404, "Medication is not in your profile");
    await logProfileChange(tx, userId, profileId, "medications");
  });
  return listMedications(profileId);
}