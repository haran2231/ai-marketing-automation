import express from "express";
import { logEvent, getMyEvents, getAllEvents } from "../controllers/eventController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

// Customer routes
router.post("/", logEvent);
router.get("/my", getMyEvents);

// Admin route
router.get("/", authorize("admin"), getAllEvents);

export default router;