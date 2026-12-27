import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/AppError.js";
import { AuditAction, Role, type BloodGroup } from "../../generated/prisma/client.js";
import { writeAudit } from "../audit/audit.writer.js";
import { assertCatalogIdsExist } from "../catalogs/catalogs.service.js";
import type { UpdateProfileInput } from "./medical-profile.schemas.js";

export async function getMyProfile(userId: string) {
  const profile = await prisma.medicalProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      bloodGroup: true,
      updatedAt: true,
      user: { select: { fullName: true, email: true, phoneNumber: true } },
      allergies: { select: { allergy: { select: { id: true, name: true, category: true } } } },
      chronicConditions: {
        select: {
          condition: { select: { id: true, icdCode: true, name: true, category: true } },
        },
      },
      medications: {
        select: {
          medication: {
            select: { id: true, genericName: true, brandName: true, activeIngredient: true },
          },
        },
      },
      emergencyContacts: {
        select: {
          id: true,
          contactName: true,
          relationship: true,
          phoneNumber: true,
          linkedUserId: true,
        },
      },
    },
  });
  if (!profile) throw new AppError(404, "Medical profile not found");

  return {
    id: profile.id,
    bloodGroup: profile.bloodGroup,
    updatedAt: profile.updatedAt,
    user: profile.user,
    allergies: profile.allergies.map((a) => a.allergy),
    chronicConditions: profile.chronicConditions.map((c) => c.condition),
    medications: profile.medications.map((m) => m.medication),
    emergencyContacts: profile.emergencyContacts,
  };
}

export async function updateMyProfile(userId: string, input: UpdateProfileInput) {
  await assertCatalogIdsExist(input);

  const profile = await prisma.medicalProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!profile) throw new AppError(404, "Medical profile not found");
  const profileId = profile.id;

  const userData: { fullName?: string; phoneNumber?: string } = {};
  if (input.fullName !== undefined) userData.fullName = input.fullName;
  if (input.phoneNumber !== undefined) userData.phoneNumber = input.phoneNumber;

  const profileData: { bloodGroup?: BloodGroup; updatedAt: Date } = { updatedAt: new Date() };
  if (input.bloodGroup !== undefined) profileData.bloodGroup = input.bloodGroup;

  // Names of the fields the user actually changed (never the values)
  const changedFields = Object.entries(input)
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key);

  try {
    await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: userId }, data: userData });
      }
      await tx.medicalProfile.update({ where: { id: profileId }, data: profileData });

      if (input.allergyIds !== undefined) {
        await tx.profileAllergy.deleteMany({ where: { profileId } });
        await tx.profileAllergy.createMany({
          data: input.allergyIds.map((id) => ({ profileId, allergyCatalogId: id })),
        });
      }
      if (input.chronicConditionIds !== undefined) {
        await tx.profileChronicCondition.deleteMany({ where: { profileId } });
        await tx.profileChronicCondition.createMany({
          data: input.chronicConditionIds.map((id) => ({ profileId, conditionCatalogId: id })),
        });
      }
      if (input.medicationIds !== undefined) {
        await tx.profileMedication.deleteMany({ where: { profileId } });
        await tx.profileMedication.createMany({
          data: input.medicationIds.map((id) => ({ profileId, medicationCatalogId: id })),
        });
      }

      await writeAudit(tx, {
        actorId: userId,
        actorRole: Role.GENERAL_USER,
        actionType: AuditAction.UPDATE_PROFILE,
        targetEntity: "medical_profile",
        targetRecordId: profileId,
        disclosedAttributes: changedFields,
      });
    });
  } catch (e) {
    if ((e as { code?: string })?.code === "P2002") {
      throw new AppError(409, "Phone number is already registered");
    }
    throw e;
  }

  return getMyProfile(userId);
}