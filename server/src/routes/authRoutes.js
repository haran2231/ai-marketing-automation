import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  sendOtp,
  register,
  login,
  getMe,
  updateProfile,
  getCustomers,
  getAdminStats,
  getCustomerTimeline,
  getAudienceCustomers,
  sendBirthdayWish
} from "../controllers/authController.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/send-otp", sendOtp);
router.put("/profile", protect, updateProfile);
router.get("/customers", protect, authorize("admin"), getCustomers);
router.get("/admin/stats", protect, authorize("admin"), getAdminStats);
router.get("/customers/audience", protect, authorize("admin"), getAudienceCustomers);
router.get("/customers/:id/timeline", protect, authorize("admin"), getCustomerTimeline);
router.post("/customers/:id/birthday-wish", protect, authorize("admin"), sendBirthdayWish);

// Quick test route to verify role guard
router.get("/admin-check", protect, authorize("admin"), (req, res) => {
  res.json({ message: "Admin access granted", user: req.user.email });
});

export default router;