import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { bookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

// POST /api/v1/bookings (attendee or organizer)
router.post("/", auth(), validate(createBookingSchema), bookingController.createBooking);

// GET /api/v1/bookings (only the caller's bookings)
router.get("/", auth(), bookingController.getMyBookings);

// PATCH /api/v1/bookings/:id/cancel (the user who owns the booking)
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoutes = router;
