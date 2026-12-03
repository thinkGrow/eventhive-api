import type { JwtUser } from "../middleware/auth.middleware.js";

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

export {};
