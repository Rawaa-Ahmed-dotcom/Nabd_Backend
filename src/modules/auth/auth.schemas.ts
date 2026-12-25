import { z } from "zod";
import { BloodGroup } from "../../generated/prisma/client.js";

// E.164 format, e.g. +201012345678
export const phoneSchema = z
  .string()
  .regex(/^\+[1-9][0-9]{7,14}$/, "Phone must be in international format, e.g. +201012345678");

const idList = z
  .array(z.string().uuid())
  .max(50)
  .default([])
  .transform((ids) => [...new Set(ids)]);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  phoneNumber: phoneSchema,
  bloodGroup: z.nativeEnum(BloodGroup),
  allergyIds: idList,
  chronicConditionIds: idList,
  medicationIds: idList,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;