import { Router } from "express";
import auth from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { bookingController } from "./booking.controller.js";
import { createBookingSchema } from "./booking.validation.js";

const router = Router();

// POST /api/v1/bookings (attendee or organizer)
router.post("/", auth(), validate(createBookingSchema), bookingController.createBooking);

// GET /api/v1/bookings (only the caller's bookings)
router.get("/", auth(), bookingController.getMyBookings);

// PATCH /api/v1/bookings/:id/cancel (the user who owns the booking)
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoutes = router;
