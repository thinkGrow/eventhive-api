import { z } from "zod";

// max(255) matches the VARCHAR(255) columns in the users table
export const signupSchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(1, "Name is required")
    .max(255, "Name must be at most 255 characters"),
  email: z
    .email("A valid email is required")
    .max(255, "Email must be at most 255 characters"),
  password: z.string("Password is required").min(1, "Password is required"),
  role: z
    .enum(["attendee", "organizer"], "Role must be attendee or organizer")
    .default("attendee"),
});

export const loginSchema = z.object({
  email: z.email("A valid email is required"),
  password: z.string("Password is required").min(1, "Password is required"),
});
