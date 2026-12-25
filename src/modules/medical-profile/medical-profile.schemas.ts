import { z } from "zod";
import { BloodGroup } from "../../generated/prisma/client.js";
import { phoneSchema } from "../auth/auth.schemas.js";

const optionalIdList = z
  .array(z.string().uuid())
  .max(50)
  .transform((ids) => [...new Set(ids)])
  .optional();


  export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    phoneNumber: phoneSchema.optional(),
    bloodGroup: z.nativeEnum(BloodGroup).optional(),
    allergyIds: optionalIdList,
    chronicConditionIds: optionalIdList,
    medicationIds: optionalIdList,
  })
  .refine((o) => Object.keys(o).length > 0, { message: "Provide at least one field to update" });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const idParamsSchema = z.object({ id: z.string().uuid() });

export const addAllergySchema = z.object({ allergyId: z.string().uuid() });
export const addConditionSchema = z.object({ conditionId: z.string().uuid() });
export const addMedicationSchema = z.object({ medicationId: z.string().uuid() });