import { z } from "zod";

export const createTokenSchema = z.object({
  // true  = printed card / bracelet (no expiry, revoke to disable)
  // false = ephemeral in-app QR (expires after QR_TTL_MINUTES)
  isStatic: z.boolean().default(false),
});

export const tokenIdParamsSchema = z.object({ id: z.string().uuid() });

export type CreateTokenInput = z.infer<typeof createTokenSchema>;