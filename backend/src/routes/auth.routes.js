import { Router } from "express";
import authController from "../controllers/auth.controller.js";
import { auth } from "../middleware/auth.js";
import loginRateLimitMiddleware from "../middleware/loginRateLimit.js";

const router = Router();

// Public routes
router.post("/register", authController.register);
router.post("/login", loginRateLimitMiddleware, authController.login);
router.post("/refresh", authController.refresh); // No rate limit - automatic token refresh
router.post("/forgot-password", authController.requestPasswordReset);
router.post("/reset-password", authController.resetPassword);

// Protected routes
router.get("/me", auth, authController.getMe);
router.post("/logout", auth, authController.logout);
router.post("/change-password", auth, authController.changePassword);
router.post("/force-change-password", auth, authController.forceChangePassword);

export default router;
