import { z } from "zod";

export const requestIdParamsSchema = z.object({ id: z.string().uuid() });

export const respondSchema = z.object({
  accept: z.boolean(),
  reason: z.string().trim().max(500).optional(),
});