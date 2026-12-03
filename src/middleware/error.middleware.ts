import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError.js";

// Express knows this is an error handler because it has 4 parameters
const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // 1. Errors we threw on purpose: throw new AppError(404, "Event not found")
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
  }

  // 2. Broken JSON in the request body (thrown by express.json())
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
  }

  // 3. Anything else is a bug or a database problem: log it, hide the details
  console.error(err);
  return res.status(500).json({
    success: false,
    message: "Something went wrong",
  });
};

// For URLs that match no route
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
};

export default errorHandler;
