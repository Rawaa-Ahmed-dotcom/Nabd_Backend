import { z } from "zod";
import { phoneSchema } from "../auth/auth.schemas.js";

export const MAX_EMERGENCY_CONTACTS = 5;

const contactSchema = z.object({
  contactName: z.string().trim().min(2).max(100),
  relationship: z.string().trim().min(2).max(50),
  phoneNumber: phoneSchema,
});

export const addContactsSchema = z.object({
  contacts: z.array(contactSchema).min(1).max(MAX_EMERGENCY_CONTACTS),
});

export const contactIdParamsSchema = z.object({ id: z.string().uuid() });

export type AddContactsInput = z.infer<typeof addContactsSchema>;


export const updateContactSchema = z
  .object({
    contactName: z.string().trim().min(2).max(100).optional(),
    relationship: z.string().trim().min(2).max(50).optional(),
    phoneNumber: phoneSchema.optional(),
  })
  .refine((o) => Object.keys(o).length > 0, {
    message: "Provide at least one field to update",
  });

export type UpdateContactInput = z.infer<typeof updateContactSchema>;