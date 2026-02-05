import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

export type AuthenticatedUser = {
  userId: string;
};

declare global {
  namespace Express {
    interface Request {
      authenticatedUser?: AuthenticatedUser;
    }
  }
}

export function requireAuth(request: Request, _response: Response, next: NextFunction): void {
  const authorizationHeader = request.header("Authorization");
  if (!authorizationHeader?.startsWith("Bearer ")) {
    return next(new AppError(401, "UNAUTHORIZED", "Missing Bearer token"));
  }

  const token = authorizationHeader.replace("Bearer ", "").trim();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { userId?: string };
    if (!payload.userId) {
      return next(new AppError(401, "UNAUTHORIZED", "Invalid token payload"));
    }

    request.authenticatedUser = { userId: payload.userId };
    return next();
  } catch {
    return next(new AppError(401, "UNAUTHORIZED", "Invalid or expired token"));
  }
}
