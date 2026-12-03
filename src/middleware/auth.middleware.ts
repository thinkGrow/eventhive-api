/// <reference path="../types/express.d.ts" />
// ↑ makes sure every compiler sees the req.user type, even ones that only follow imports
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env.js";
import AppError from "../utils/AppError.js";

export type Role = "attendee" | "organizer";

export type JwtUser = {
  id: number;
  role: Role;
};

// auth()               → any logged-in user
// auth("organizer")    → only organizers
const auth = (...allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // 1. Read the token: accept "Bearer <token>" and plain "<token>"
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : header;

    if (!token) {
      throw new AppError(401, "Unauthorized: token missing");
    }

    // 2. Check the signature and expiry
    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, config.jwt_secret);
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    if (
      typeof payload !== "object" ||
      typeof payload.id !== "number" ||
      (payload.role !== "attendee" && payload.role !== "organizer")
    ) {
      throw new AppError(401, "Unauthorized: invalid token");
    }

    // 3. Check the role, if this route needs one
    if (allowedRoles.length > 0 && !allowedRoles.includes(payload.role)) {
      throw new AppError(403, "Forbidden: you do not have permission");
    }

    // 4. Remember who is calling, for the controllers
    req.user = { id: payload.id, role: payload.role };
    next();
  };
};

export default auth;
