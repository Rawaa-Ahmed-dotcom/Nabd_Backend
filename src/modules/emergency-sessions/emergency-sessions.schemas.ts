import { z } from "zod";
import { phoneSchema } from "../auth/auth.schemas.js";

export const scanSchema = z.object({
  token: z.string().min(20).max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  // required only when the scanner is not logged in
  deviceId: z.string().min(8).max(200).optional(),
  scannerPhone: phoneSchema.optional(),
});

export const sosSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type SosInput = z.infer<typeof sosSchema>;
export type ScanInput = z.infer<typeof scanSchema>;