const express = require("express");
const {
  registerUser,
  loginUser,
  refreshSession,
  logoutUser,
  getMe,
  updateUserProfile,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  changePassword,
} = require("../controllers/authController");
const { protect } = require("../middlewares/authMiddleware");
const { authLimiter } = require("../middlewares/rateLimiters");
const { validate } = require("../middlewares/validate");
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
} = require("../validators/schemas");

const router = express.Router();

router.post("/register", authLimiter, validate(registerSchema), registerUser);
router.post("/login", authLimiter, validate(loginSchema), loginUser);
router.post("/refresh", authLimiter, refreshSession);
router.post("/logout", logoutUser);
router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/verify-email", authLimiter, validate(verifyEmailSchema), verifyEmail);
router.post("/resend-verification", authLimiter, protect, resendVerification);
router.post("/change-password", authLimiter, protect, validate(changePasswordSchema), changePassword);
router.route("/me").get(protect, getMe).put(protect, updateUserProfile);

module.exports = router;
