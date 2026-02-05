import { Router } from "express";
import { getTicketType, patchTicketType, postTicketType, removeTicketType } from "../controllers/ticketTypeController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createTicketTypeBodySchema, updateTicketTypeBodySchema } from "../schemas/ticketTypeSchemas.js";

export const ticketTypeRouter = Router();

ticketTypeRouter.get("/:ticketTypeId", getTicketType);
ticketTypeRouter.post("/", requireAuth, validateBody(createTicketTypeBodySchema), postTicketType);
ticketTypeRouter.patch("/:ticketTypeId", requireAuth, validateBody(updateTicketTypeBodySchema), patchTicketType);
ticketTypeRouter.delete("/:ticketTypeId", requireAuth, removeTicketType);
