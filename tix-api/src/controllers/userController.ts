import type { Request, Response, NextFunction } from "express";
import { deleteAccountAndCancelFutureBookings, getCurrentUser, updateCurrentUser } from "../services/userService.js";

export async function getMe(request: Request, response: Response, next: NextFunction) {
  try {
    const userId = request.authenticatedUser!.userId;
    const user = await getCurrentUser(userId);
    return response.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
}

export async function patchMe(request: Request, response: Response, next: NextFunction) {
  try {
    const userId = request.authenticatedUser!.userId;
    const updated = await updateCurrentUser(userId, request.body);
    return response.status(200).json({ user: updated });
  } catch (error) {
    return next(error);
  }
}

export async function deleteMe(request: Request, response: Response, next: NextFunction) {
  try {
    const userId = request.authenticatedUser!.userId;
    const result = await deleteAccountAndCancelFutureBookings(userId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
