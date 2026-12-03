import express, { type Application, type Request, type Response } from "express";
import errorHandler, { notFoundHandler } from "./middleware/error.middleware.js";
import { authRoutes } from "./modules/auth/auth.route.js";
import { eventRoutes } from "./modules/event/event.route.js";
import { bookingRoutes } from "./modules/booking/booking.route.js";

const app: Application = express();

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
