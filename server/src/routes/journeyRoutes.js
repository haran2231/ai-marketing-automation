import express from "express";
import {
  getJourneys,
  getJourneyById,
  createJourney,
  updateJourney,
  toggleJourney,
  deleteJourney,
} from "../controllers/journeyController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("admin"));
router.get("/", getJourneys);
router.get("/:id", getJourneyById);
router.post("/", createJourney);
router.put("/:id", updateJourney);
router.patch("/:id/toggle", toggleJourney);
router.delete("/:id", deleteJourney);

export default router;