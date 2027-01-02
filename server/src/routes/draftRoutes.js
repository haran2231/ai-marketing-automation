// import express from "express";
// import { createDraft, listDrafts } from "../controllers/draftController.js";
// import { protect, authorize } from "../middleware/auth.js";

// const router = express.Router();

// router.use(protect);
// router.post("/generate", createDraft);
// router.get("/", listDrafts);

// export default router;

import express from "express";
import {
  createDraft,
  listDrafts,
  approveDraft,
  rejectDraft,
} from "../controllers/draftController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);
router.post("/generate", createDraft);
router.get("/", listDrafts);
router.patch("/:id/approve", approveDraft);
router.patch("/:id/reject", rejectDraft);

export default router;