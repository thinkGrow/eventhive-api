import type { PoolClient } from "pg";
import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import withTransaction from "../../utils/transaction.js";
import type { CreateEventInput, UpdateEventInput } from "./event.validation.js";

const createEvent = async (input: CreateEventInput, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } = input;

  // available_seats starts equal to total_seats
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );
  return result.rows[0];
};

const getAllEvents = async (search?: string) => {
  if (search) {
    // Escape LIKE wildcards so "%" or "_" in the search are matched literally
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query(`SELECT * FROM events ORDER BY created_at DESC, id DESC`);
  return result.rows;
};

const getEventById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  // Shape it like the spec: organizer as a nested object
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

// Locks the event row until the transaction ends, so a booking can't
// change its seats at the same moment. 404 if missing, 403 if not the owner.
const lockOwnedEvent = async (client: PoolClient, eventId: number, userId: number) => {
  const result = await client.query(`SELECT * FROM events WHERE id = $1 FOR UPDATE`, [eventId]);
  const event = result.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you are not the organizer of this event");
  }
  return event;
};

const updateEvent = async (eventId: number, userId: number, input: UpdateEventInput) => {
  return withTransaction(async (client) => {
    await lockOwnedEvent(client, eventId, userId);

    // Build "column = $n" only for the fields that were sent.
    // Column names come from the validated schema keys, never from raw user input.
    const sets: string[] = [];
    const values: unknown[] = [];
    for (const [column, value] of Object.entries(input)) {
      values.push(value);
      sets.push(`${column} = $${values.length}`);
    }

    if (input.total_seats !== undefined) {
      const sold = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId],
      );
      const available = input.total_seats - sold.rows[0].sold;
      if (available < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than tickets already sold (${sold.rows[0].sold})`,
        );
      }
      values.push(available);
      sets.push(`available_seats = $${values.length}`);
    }

    values.push(eventId);
    const result = await client.query(
      `UPDATE events
       SET ${sets.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values,
    );
    return result.rows[0];
  });
};

const deleteEvent = async (eventId: number, userId: number) => {
  await withTransaction(async (client) => {
    await lockOwnedEvent(client, eventId, userId);

    const confirmed = await client.query(
      `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
      [eventId],
    );
    if (confirmed.rows.length > 0) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }

    // Cancelled bookings are removed by ON DELETE CASCADE
    await client.query(`DELETE FROM events WHERE id = $1`, [eventId]);
  });
};

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
