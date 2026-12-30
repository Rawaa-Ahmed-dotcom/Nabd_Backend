import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.js";

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "Route not found"));
}

type ErrorLike = { type?: unknown; code?: unknown; name?: unknown; stack?: unknown };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message, details: err.details });
  }

  const e = (typeof err === "object" && err !== null ? err : {}) as ErrorLike;

  // body-parser errors: the error object carries the raw request body
  // (it can contain passwords), so we answer without logging it.
  if (e.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON" });
  }
  if (e.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body too large" });
  }

  // Log only safe fields, never the whole error object
  console.error("Unhandled error", {
    name: e.name,
    code: e.code,
    stack: e.stack,
  });
  return res.status(500).json({ message: "Internal server error" });
}