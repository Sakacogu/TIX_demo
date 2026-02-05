import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRouter } from "./routes/authRoutes.js";
import { eventRouter } from "./routes/eventRoutes.js";
import { venueRouter } from "./routes/venueRoutes.js";
import { categoryRouter } from "./routes/categoryRoutes.js";
import { bookingRouter } from "./routes/bookingRoutes.js";
import { userRouter } from "./routes/userRoutes.js";
import { ticketTypeRouter } from "./routes/ticketTypeRoutes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/health", (_req, res) => res.status(200).json({ ok: true }));

  app.use("/auth", authRouter);
  app.use("/events", eventRouter);
  app.use("/venues", venueRouter);
  app.use("/categories", categoryRouter);
  app.use("/ticket-types", ticketTypeRouter);
  app.use("/bookings", bookingRouter);
  app.use("/users", userRouter);

  app.use(errorHandler);

  return app;
}
