import { Router } from "express";
import { getVenueDetails, getVenues, patchVenue, postVenue, removeVenue } from "../controllers/venueController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createVenueBodySchema, updateVenueBodySchema } from "../schemas/venueSchemas.js";

export const venueRouter = Router();

venueRouter.get("/", getVenues);
venueRouter.get("/:venueId", getVenueDetails);
venueRouter.post("/", requireAuth, validateBody(createVenueBodySchema), postVenue);
venueRouter.patch("/:venueId", requireAuth, validateBody(updateVenueBodySchema), patchVenue);
venueRouter.delete("/:venueId", requireAuth, removeVenue);
