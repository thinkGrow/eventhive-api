import express, { type Application, type Request, type Response } from "express";
import errorHandler, { notFoundHandler } from "./middleware/error.middleware.js";
import { authRoutes } from "./modules/auth/auth.route.js";
import { eventRoutes } from "./modules/event/event.route.js";
import { bookingRoutes } from "./modules/booking/booking.route.js";

const app: Application = express();

// Parse JSON request bodies into req.body
app.use(express.json());

// Health check
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
  });
});

// Module routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

// No route matched: send a JSON 404
app.use(notFoundHandler);

// Catches every error thrown above. Must be last.
app.use(errorHandler);

export default app;
