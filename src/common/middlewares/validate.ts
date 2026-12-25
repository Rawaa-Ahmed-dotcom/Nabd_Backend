import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../errors/AppError.js";

type Schemas = { body?: ZodType; params?: ZodType; query?: ZodType };


export const validate =
  (schemas: Schemas) => (req: Request, res: Response, next: NextFunction) => {
    for (const part of ["body", "params", "query"] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        const details = result.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        }));
        return next(new AppError(400, "Validation failed", details));
      }
      if (part === "body") req.body = result.data;
      if (part === "query") res.locals.query = result.data;
    }
    next();
  };