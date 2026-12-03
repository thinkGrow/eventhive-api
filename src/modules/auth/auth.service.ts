import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { DatabaseError } from "pg";
import { pool } from "../../config/db.js";
import config from "../../config/env.js";
import AppError from "../../utils/AppError.js";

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

export type LoginInput = {
  email: string;
  password: string;
};

const login = async ({ email, password }: LoginInput) => {
  const result = await pool.query(
    `SELECT id, name, email, password, role FROM users WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];

  // Same message for "no such email" and "wrong password",
  // so nobody can find out which emails are registered
  const isMatch = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const authService = { signup, login };
