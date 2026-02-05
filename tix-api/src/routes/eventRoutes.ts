import { Router } from "express";
import { getEvent, getEvents, patchEvent, postEvent, removeEvent } from "../controllers/eventController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createEventBodySchema, updateEventBodySchema } from "../schemas/eventSchemas.js";

export const eventRouter = Router();

eventRouter.get("/", getEvents);
eventRouter.get("/:eventId", getEvent);
eventRouter.post("/", requireAuth, validateBody(createEventBodySchema), postEvent);
eventRouter.patch("/:eventId", requireAuth, validateBody(updateEventBodySchema), patchEvent);
eventRouter.delete("/:eventId", requireAuth, removeEvent);
