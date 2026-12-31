import express from "express";
import { register, login, getMe } from "../controllers/authController.js";
import { protect, authorize } from "../middleware/auth.js";
import { sendOtp, updateProfile } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/send-otp", sendOtp);
router.put("/profile", protect, updateProfile);

// Quick test route to verify role guard
router.get("/admin-check", protect, authorize("admin"), (req, res) => {
  res.json({ message: "Admin access granted", user: req.user.email });
});

export default router;