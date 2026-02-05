import { Router } from "express";
import { getCategories, getCategory, patchCategory, postCategory, removeCategory } from "../controllers/categoryController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createCategoryBodySchema, updateCategoryBodySchema } from "../schemas/categorySchemas.js";

export const categoryRouter = Router();

categoryRouter.get("/", getCategories);
categoryRouter.get("/:categoryId", getCategory);
categoryRouter.post("/", requireAuth, validateBody(createCategoryBodySchema), postCategory);
categoryRouter.patch("/:categoryId", requireAuth, validateBody(updateCategoryBodySchema), patchCategory);
categoryRouter.delete("/:categoryId", requireAuth, removeCategory);
