const express = require("express");
const authController = require("../controllers/auth.controller");
const { validateResetToken } = require("../middleware/validateResetToken");

const router = express.Router();

router.post("/forgot-password/send-otp", authController.sendOtp);
router.post("/forgot-password/resend-otp", authController.resendOtp);
router.post("/forgot-password/verify-otp", authController.verifyOtp);
router.post(
  "/forgot-password/reset-password",
  validateResetToken,
  authController.resetPassword
);
router.post("/profile-notification", authController.sendProfileNotification);
router.post("/order-notification", authController.sendOrderNotification);

module.exports = router;
