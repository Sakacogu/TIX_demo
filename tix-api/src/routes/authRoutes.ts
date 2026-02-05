import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { loginBodySchema, registerBodySchema } from "../schemas/authSchemas.js";
import { login, register } from "../controllers/authController.js";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerBodySchema), register);
authRouter.post("/login", validateBody(loginBodySchema), login);
