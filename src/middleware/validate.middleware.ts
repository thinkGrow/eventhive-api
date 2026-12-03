import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import AppError from "../utils/AppError.js";

// Give it a schema, get back a middleware that checks req.body against it
const validate = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    // Use the checked data: defaults filled in, unknown fields removed
    req.body = result.data;
    next();
  };
};

export default validate;
