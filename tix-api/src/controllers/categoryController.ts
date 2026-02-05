import type { Request, Response, NextFunction } from "express";
import { createCategory, deleteCategory, getCategoryById, listCategories, updateCategory } from "../services/categoryService.js";
import { AppError } from "../utils/errors.js";

export async function getCategories(_request: Request, response: Response, next: NextFunction) {
  try {
    const categories = await listCategories();
    return response.status(200).json({ categories });
  } catch (error) {
    return next(error);
  }
}

export async function getCategory(request: Request, response: Response, next: NextFunction) {
  try {
    const categoryId = Number(request.params.categoryId);
    if (Number.isNaN(categoryId)) throw new AppError(400, "VALIDATION_ERROR", "categoryId must be a number");
    const category = await getCategoryById(categoryId);
    return response.status(200).json({ category });
  } catch (error) {
    return next(error);
  }
}

export async function postCategory(request: Request, response: Response, next: NextFunction) {
  try {
    const rawName = typeof request.body?.name === "string" ? request.body.name.trim() : "";
    if (rawName.length < 2) {
      throw new AppError(400, "VALIDATION_ERROR", "Request body validation failed");
    }

    const category = await createCategory({ name: rawName });
    return response.status(201).json({ category });
  } catch (error) {
    return next(error);
  }
}

export async function patchCategory(request: Request, response: Response, next: NextFunction) {
  try {
    const categoryId = Number(request.params.categoryId);
    if (Number.isNaN(categoryId)) throw new AppError(400, "VALIDATION_ERROR", "categoryId must be a number");
    const category = await updateCategory(categoryId, request.body);
    return response.status(200).json({ category });
  } catch (error) {
    return next(error);
  }
}

export async function removeCategory(request: Request, response: Response, next: NextFunction) {
  try {
    const categoryId = Number(request.params.categoryId);
    if (Number.isNaN(categoryId)) throw new AppError(400, "VALIDATION_ERROR", "categoryId must be a number");
    const result = await deleteCategory(categoryId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
