import type { NextFunction, Request, Response } from "express";
import { asAppError } from "../utils/errors.js";

export function errorHandler(error: unknown, _request: Request, response: Response, _next: NextFunction): void {
  const appError = asAppError(error);

  response.status(appError.statusCode).json({
    error: {
      code: appError.code,
      message: appError.message,
      details: appError.details ?? null
    }
  });
}
