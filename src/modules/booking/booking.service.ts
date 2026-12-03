import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import withTransaction from "../../utils/transaction.js";
import type { CreateBookingInput } from "./booking.validation.js";

const createBooking = async ({ event_id, tickets_booked }: CreateBookingInput, userId: number) => {
  return withTransaction(async (client) => {
    // FOR UPDATE locks the event row: two people can't grab the last seat at once
    const eventResult = await client.query(`SELECT * FROM events WHERE id = $1 FOR UPDATE`, [
      event_id,
    ]);
    const event = eventResult.rows[0];

    // Rule 1: the event must exist
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    // Rule 2: organizers can't book their own event
    if (event.organizer_id === userId) {
      throw new AppError(403, "Forbidden: organizers cannot book their own events");
    }
    // Rule 3: the event must not have passed
    if (new Date(event.date) <= new Date()) {
      throw new AppError(400, "Cannot book an event that has already passed");
    }
    // Rule 4: there must be enough seats
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // Rule 6: take the seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    // Rule 5: total_price = price * tickets, calculated by Postgres
    // with exact decimals (JavaScript numbers can be off by fractions of a cent)
    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3::int, $4::numeric * $3::int, 'confirmed')
       RETURNING *`,
      [event_id, userId, tickets_booked, event.price],
    );
    return bookingResult.rows[0];
  });
};

const getMyBookings = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title, e.date, e.location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  // Shape each row like the spec: event as a nested object
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (bookingId: number, userId: number) => {
  return withTransaction(async (client) => {
    const bookingResult = await client.query(`SELECT * FROM bookings WHERE id = $1 FOR UPDATE`, [
      bookingId,
    ]);
    const booking = bookingResult.rows[0];

    // Rule 1: must exist (404), then must be yours (403)
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "Forbidden: this booking belongs to another user");
    }
    // Rule 2: can't cancel twice
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query(`SELECT date FROM events WHERE id = $1 FOR UPDATE`, [
      booking.event_id,
    ]);
    // Rule 3: can't cancel after the event has started
    if (new Date(eventResult.rows[0].date) <= new Date()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    // Rule 4: cancel it and give the seats back
    const updated = await client.query(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [bookingId],
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );
    return updated.rows[0];
  });
};

export const bookingService = { createBooking, getMyBookings, cancelBooking };
