import { Router } from "express";
import validate from "../../middleware/validate.middleware";
import { authController } from "./auth.controller";
import { signupSchema } from "./auth.validation";

const router = Router();

// POST /api/v1/auth/signup
router.post("/signup", validate(signupSchema), authController.signup);

export const authRoutes = router;
