import type { Role } from "../../generated/prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; roles: Role[] };
    }
  }
}

export {};