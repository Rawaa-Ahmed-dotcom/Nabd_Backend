import { z } from "zod";
import { AuditAction } from "../../generated/prisma/client.js";

export const listAuditQuerySchema = z.object({
  actorId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  actionType: z.nativeEnum(AuditAction).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type ListAuditQuery = z.infer<typeof listAuditQuerySchema>;