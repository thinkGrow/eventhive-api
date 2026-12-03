import type { JwtUser } from "../middleware/auth.middleware.js";

// Teach TypeScript that Express requests can carry req.user,
// which the auth middleware sets after checking the token
declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

export {};
