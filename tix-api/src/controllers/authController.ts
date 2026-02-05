import type { Request, Response, NextFunction } from "express";
import { loginUser, registerUser } from "../services/authService.js";

export async function register(request: Request, response: Response, next: NextFunction) {
  try {
    const createdUser = await registerUser(request.body);
    return response.status(201).json({ user: createdUser });
  } catch (error) {
    return next(error);
  }
}

export async function login(request: Request, response: Response, next: NextFunction) {
  try {
    const result = await loginUser(request.body);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
