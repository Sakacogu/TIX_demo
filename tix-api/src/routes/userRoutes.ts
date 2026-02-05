import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { updateProfileBodySchema } from "../schemas/userSchemas.js";
import { deleteMe, getMe, patchMe } from "../controllers/userController.js";

export const userRouter = Router();

userRouter.get("/me", requireAuth, getMe);
userRouter.patch("/me", requireAuth, validateBody(updateProfileBodySchema), patchMe);
userRouter.delete("/me", requireAuth, deleteMe);
