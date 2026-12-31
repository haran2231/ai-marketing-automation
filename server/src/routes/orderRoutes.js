import express from "express";
import {
  placeOrder,
  getMyOrders,
  requestReturn,
  submitReturnReceipt,
  updateOrderStatus,
  getAllOrders,
  cancelOrder,
  processRefund
} from "../controllers/orderController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

// Customer routes
router.post("/", placeOrder);
router.get("/my", getMyOrders);
router.post("/:id/return", requestReturn);
router.put("/:id/return-receipt", submitReturnReceipt);

// Admin routes
router.get("/admin/all", authorize("admin"), getAllOrders);
router.put("/:id/status", authorize("admin"), updateOrderStatus);
router.put("/:id/refund", authorize("admin"), processRefund);

// Customer routes
router.put("/:id/cancel", cancelOrder);

export default router;