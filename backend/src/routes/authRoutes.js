import { Router } from "express";
import * as authController from "../controllers/authController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect } from "../middleware/auth.js";
import { checkMaintenance } from "../middleware/maintenance.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import {
  googleAuthSchema,
  loginSchema,
  registerSchema
} from "../validators/authValidators.js";

const router = Router();

router.post(
  "/register",
  authLimiter,
  checkMaintenance,
  validate({ body: registerSchema }),
  asyncHandler(authController.register)
);

router.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  asyncHandler(authController.login)
);

router.post(
  "/google",
  authLimiter,
  validate({ body: googleAuthSchema }),
  asyncHandler(authController.googleAuth)
);

router.get("/me", protect, asyncHandler(authController.me));

router.post("/refresh", protect, asyncHandler(authController.refresh));

router.post("/logout", asyncHandler(authController.logout));

export default router;
