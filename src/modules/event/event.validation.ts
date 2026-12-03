import { z } from "zod";

const text = (field: string, max: number) =>
  z
    .string(`${field} is required`)
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} must be at most ${max} characters`);

const eventFields = {
  title: text("Title", 255),
  description: text("Description", 10000),
  category: text("Category", 100),
  date: z.iso.datetime({
    offset: true,
    message: "Date must be a valid ISO date-time, e.g. 2026-12-10T10:00:00.000Z",
  }),
  location: text("Location", 255),
  total_seats: z
    .number("Total seats must be a number")
    .int("Total seats must be a whole number")
    .min(1, "Total seats must be greater than 0")
    .max(2147483647, "Total seats is too large"),
  price: z
    .number("Price must be a number")
    .min(0, "Price must be 0 or greater")
    .max(99999999.99, "Price is too large")
    .multipleOf(0.01, "Price can have at most 2 decimal places"),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
