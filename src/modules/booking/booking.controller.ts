import type { Request, Response } from "express";
import parseId from "../../utils/parseId.js";
import { bookingService } from "./booking.service.js";

const createBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.body, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

const getMyBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getMyBookings(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancelBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.cancelBooking(
    parseId(req.params.id as string),
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const bookingController = { createBooking, getMyBookings, cancelBooking };
