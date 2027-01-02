

import express from "express";
import {
  createDraft,
  listDrafts,
  approveDraft,
  rejectDraft,
  sendDraft
} from "../controllers/draftController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);
router.post("/generate", createDraft);
router.get("/", listDrafts);
router.patch("/:id/approve", approveDraft);
router.patch("/:id/reject", rejectDraft);
router.post("/:id/send", sendDraft);

export default router;