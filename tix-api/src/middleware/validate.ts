import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../utils/errors.js";

export function validateBody(schema: ZodSchema) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const result = schema.safeParse(request.body);
    if (!result.success) {
      return next(
        new AppError(400, "VALIDATION_ERROR", "Request body validation failed", result.error.flatten())
      );
    }

    request.body = result.data;
    return next();
  };
}
