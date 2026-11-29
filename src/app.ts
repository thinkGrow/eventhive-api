import express, { type Application, type Request, type Response } from "express";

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

// Module routes go here later:
// app.use("/api/v1/auth", authRoutes);
// app.use("/api/v1/events", eventRoutes);
// app.use("/api/v1/bookings", bookingRoutes);

export default app;
