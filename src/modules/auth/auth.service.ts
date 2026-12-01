import bcrypt from "bcrypt";
import { DatabaseError } from "pg";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";

const SALT_ROUNDS = 10;
const UNIQUE_VIOLATION = "23505"; // Postgres error code for a duplicate value

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
};

const signup = async ({ name, email, password, role }: SignupInput) => {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    // The password is not in RETURNING, so it can never reach the response
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role],
    );

    return result.rows[0];
  } catch (error) {
    if (error instanceof DatabaseError && error.code === UNIQUE_VIOLATION) {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
};

export const authService = { signup };
