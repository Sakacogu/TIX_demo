import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createBookingBodySchema } from "../schemas/bookingSchemas.js";
import { getBookings, postBooking, postCancelBooking } from "../controllers/bookingController.js";

export const bookingRouter = Router();

bookingRouter.get("/", requireAuth, getBookings);
bookingRouter.post("/", requireAuth, validateBody(createBookingBodySchema), postBooking);
bookingRouter.post("/:bookingId/cancel", requireAuth, postCancelBooking);
